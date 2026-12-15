import {createHash,randomInt} from "node:crypto";import {db} from "./db";
export function signedCodeforcesUrl(input:URL,key:string,secret:string,time=Math.floor(Date.now()/1000),nonce=String(randomInt(100000,1000000))){
 const url=new URL(input);if(url.origin!=="https://codeforces.com"||!/^\/api\/[a-zA-Z.]+$/.test(url.pathname)||url.username||url.password||url.hash)throw Error("Invalid Codeforces API URL");
 url.searchParams.delete("apiSig");url.searchParams.set("apiKey",key);url.searchParams.set("time",String(time));const sorted=[...url.searchParams].sort(([a,b],[c,d])=>a<c?-1:a>c?1:b<d?-1:b>d?1:0).map(([k,v])=>k+"="+v).join("&");
 url.searchParams.set("apiSig",nonce+createHash("sha512").update(nonce+"/"+url.pathname.slice(5)+"?"+sorted+"#"+secret).digest("hex"));return url
}
// Public methods remain public. Serialize within a Node process. Workers cannot
// safely await promises created by a different request, so use provider backoff
// there; shared database admission coordinates Workers across isolates.
let tail:Promise<unknown>=Promise.resolve(),last=0;
export async function codeforcesRequest(input:URL,request:(url:URL)=>Promise<Response>){
 const key=process.env.CODEFORCES_API_KEY,secret=process.env.CODEFORCES_API_SECRET;
 const run=async()=>{if(process.env.NODE_ENV!=="test"&&process.env.BUILDIT_CLOUDFLARE!=="1"){const delay=Math.max(0,2100-(Date.now()-last));if(delay)await new Promise(resolve=>setTimeout(resolve,delay));last=Date.now()}return request(key&&secret?signedCodeforcesUrl(input,key,secret):input)};
 if(process.env.BUILDIT_CLOUDFLARE==="1"){for(let i=0;i<4;i++){const rows=await db()`INSERT INTO coding_provider_budget(platform,last_attempt) VALUES ('codeforces',now()) ON CONFLICT(platform) DO UPDATE SET last_attempt=now() WHERE coding_provider_budget.last_attempt<=now()-interval '2100 milliseconds' RETURNING platform`;if(rows.length)return run();if(i<3)await new Promise(resolve=>setTimeout(resolve,2100))}throw Error("Codeforces request budget busy; retry later")}
 const pending=tail.then(run,run);tail=pending.catch(()=>{});return pending
}
