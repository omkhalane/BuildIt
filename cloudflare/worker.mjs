// OpenNext generates this module at build time. Do not import it into the Node application.
import handler from "../.open-next/worker.js";
import {runCloudflareScope} from "../lib/cloudflare-context.ts";
import {cronPath,canonicalOrigin} from "./policy.mjs";
const unavailable=()=>new Response("Service temporarily unavailable",{status:503,headers:{"Cache-Control":"no-store"}});
async function serve(request,env,ctx){
 const url=new URL(request.url);if(url.origin!==canonicalOrigin){if(env.BUILDIT_CF_LOCAL_TEST==="1"&&url.origin==="http://127.0.0.1:8789")request=new Request(canonicalOrigin+url.pathname+url.search,request);else return new Response("Not found",{status:404})}
 // CI-only check exercises the actual Workers Request constructor without network access.
 if(env.BUILDIT_CF_LOCAL_TEST==="1"&&new URL(request.url).pathname==="/__ci/provider-fetch-mode"){try{const r=new Request("https://api.github.com/",{redirect:"error",cache:"no-store"});return Response.json({redirect:r.redirect})}catch{return new Response("Provider fetch mode unsupported",{status:500})}}
 if(!env.HYPERDRIVE?.connectionString)return unavailable();
 const scope={connectionString:env.HYPERDRIVE.connectionString,ai:env.AI};
 let closed=false;
 const close=()=>{if(!closed){closed=true;if(scope.client)ctx.waitUntil(scope.client.end({timeout:2}).catch(()=>{}))}};
 try{return await runCloudflareScope(scope,async()=>{
  const response=await handler.fetch(request,env,ctx);
  if(!response.body){close();return response}
  const reader=response.body.getReader();
  const stream=new ReadableStream({
   async pull(controller){try{const result=await runCloudflareScope(scope,()=>reader.read());if(result.done){close();controller.close()}else controller.enqueue(result.value)}catch(error){close();controller.error(error)}},
   async cancel(reason){try{await reader.cancel(reason)}finally{close()}}
  });
  return new Response(stream,{status:response.status,statusText:response.statusText,headers:response.headers})
 })}catch(error){close();const type=error&&typeof error.name==="string"&&/^[A-Za-z][A-Za-z0-9_]{0,50}$/.test(error.name)?error.name:"Error";const code=error&&typeof error.code==="string"&&/^[A-Z0-9_]{1,35}$/.test(error.code)?error.code:"";console.error("[buildit-worker]",type,code);return unavailable()}
}
export default {
 fetch:serve,
 async scheduled(event,env,ctx){
  if(env.BUILDIT_SCHEDULED_REFRESH!=="true"||typeof env.CRON_SECRET!=="string"||env.CRON_SECRET.length<32)return;
  const path=cronPath(event.scheduledTime);const request=new Request(canonicalOrigin+path,{headers:{Authorization:"Bearer "+env.CRON_SECRET}});
  const result=await serve(request,env,ctx);
  await result.arrayBuffer();
  if(!result.ok)console.error("Scheduled import failed",path,result.status)
 }
};
