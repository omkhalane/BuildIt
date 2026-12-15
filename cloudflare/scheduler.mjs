import {canonicalOrigin,cronBatch,shouldSampleStatus} from "./policy.mjs";
export default {async scheduled(event,env){
 if(!env.BUILDIT_API||typeof env.CRON_SECRET!=="string"||env.CRON_SECRET.length<32)return;
 const call=async path=>{try{const response=await env.BUILDIT_API.fetch(new Request(canonicalOrigin+path,{headers:{Authorization:"Bearer "+env.CRON_SECRET}}));if(!response.ok){await response.arrayBuffer();console.error("Scheduled refresh failed",path,response.status);return null}return await response.json()}catch{console.error("Scheduled refresh unavailable",path);return null}};
 const plan=await call("/api/cron/plan");
 if(Array.isArray(plan?.adapters))for(const path of cronBatch(event.scheduledTime)){if(plan.adapters.includes(path.split("/").at(-1)))await call(path)}
 if(shouldSampleStatus(event.scheduledTime))await call("/api/cron/status");
}};
