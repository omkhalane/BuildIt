import {timingSafeEqual,randomUUID} from "node:crypto";
import {db} from "./db";
import {admitDailyBudget,pruneDailyBudgets} from "./resource-budget";
import {demoEnabled} from "./demo-mode";
import {safeServiceLog} from "./service-log";
export type RefreshProvider="github"|"providers"|"coding"|"activity"|"waka"|"tech"|"leetcode"|"status";
export type RefreshResult={attempted:number;completed:number};
export function cronAuthorized(header:string|null,secret=process.env.CRON_SECRET??""){
 if(secret.length<32||!header)return false;
 const a=Buffer.from(header),b=Buffer.from("Bearer "+secret);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export async function claimScheduledRefresh(provider:RefreshProvider){
 const token=randomUUID();
 const [row]=await db()`INSERT INTO scheduled_refresh_runs(provider,lease_id,lease_until,started_at)
 VALUES(${provider},${token}::uuid,clock_timestamp()+interval '5 minutes',clock_timestamp())
 ON CONFLICT(provider) DO UPDATE SET lease_id=excluded.lease_id,lease_until=excluded.lease_until,started_at=excluded.started_at,finished_at=NULL,attempted=NULL,completed=NULL,failed=false
 WHERE scheduled_refresh_runs.lease_until<=clock_timestamp() RETURNING lease_id`;
 return row?token:null;
}
export async function finishScheduledRefresh(provider:RefreshProvider,token:string,result:RefreshResult|null){
 await db()`UPDATE scheduled_refresh_runs SET lease_until=clock_timestamp(),finished_at=clock_timestamp(),attempted=${result?.attempted??null},completed=${result?.completed??null},failed=${result===null} WHERE provider=${provider} AND lease_id=${token}::uuid`;
}
export async function scheduledRefresh(request:Request,provider:RefreshProvider,run:()=>Promise<RefreshResult>){
 const headers={"Cache-Control":"no-store"};
 if(!cronAuthorized(request.headers.get("authorization")))return new Response("Unauthorized",{status:401,headers});
 if(demoEnabled())return Response.json({attempted:0,completed:0},{headers});
 let token:string|null=null;
 try{
  token=await claimScheduledRefresh(provider);
  if(!token)return Response.json({attempted:0,completed:0,busy:true},{status:409,headers});
  if(!await admitDailyBudget(provider==="status"?"status":"refresh")){
   await finishScheduledRefresh(provider,token,{attempted:0,completed:0});return Response.json({attempted:0,completed:0,budgetExhausted:true},{status:429,headers});
  }
  if(provider==="status")await pruneDailyBudgets();
  const result=await run();
  if(!Number.isSafeInteger(result.attempted)||!Number.isSafeInteger(result.completed)||result.attempted<0||result.completed<0||result.completed>result.attempted)throw Error("Invalid refresh counters");
  await finishScheduledRefresh(provider,token,result);
  return Response.json(result,{headers});
 }catch(error){
  safeServiceLog("scheduled-"+provider,error);
  if(token)try{await finishScheduledRefresh(provider,token,null)}catch(e){safeServiceLog("scheduled-release",e)}
  return Response.json({error:"Refresh unavailable"},{status:503,headers});
 }
}
