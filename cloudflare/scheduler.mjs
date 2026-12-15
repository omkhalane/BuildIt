import {canonicalOrigin,cronPath,shouldSampleStatus,fallbackCronPath} from "./policy.mjs";
export default {async scheduled(event,env){
 if(!env.BUILDIT_API||typeof env.CRON_SECRET!=="string"||env.CRON_SECRET.length<32)return;
 const call=async path=>{const response=await env.BUILDIT_API.fetch(new Request(canonicalOrigin+path,{headers:{Authorization:"Bearer "+env.CRON_SECRET}}));if(!response.ok){await response.arrayBuffer();console.error("Scheduled refresh failed",path,response.status);return null}try{return await response.json()}catch{return null}};
 const result=await call(cronPath(event.scheduledTime));
 // No retry storm on errors; only one extra route after an explicitly empty batch.
 if(result?.attempted===0)await call(fallbackCronPath(event.scheduledTime));
 if(shouldSampleStatus(event.scheduledTime))await call("/api/cron/status");
}};
