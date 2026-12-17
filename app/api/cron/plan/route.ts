import {cronAuthorized} from "../../../../lib/scheduled-refresh";
import {refreshPlan} from "../../../../lib/refresh-plan";
import {demoEnabled} from "../../../../lib/demo-mode";
import {safeServiceLog} from "../../../../lib/service-log";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(request:Request){
 const headers={"Cache-Control":"no-store"};
 if(!cronAuthorized(request.headers.get("authorization")))return new Response("Unauthorized",{status:401,headers});
 try{return Response.json({attempted:0,completed:0,adapters:demoEnabled()?[]:await refreshPlan()},{headers})}
 catch(error){safeServiceLog("refresh-plan",error);return Response.json({error:"Refresh plan unavailable"},{status:503,headers})}
}
