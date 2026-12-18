// Only wrangler.ci.jsonc points here. The deployment config always points to cloudflare/worker.mjs.
import "./cloudflare-smoke-install.mjs";
import productionWorker from "../cloudflare/worker.mjs";

export default {
 fetch(request,env,ctx){
  if(env.BUILDIT_CF_LOCAL_TEST!=="1")return new Response("Not found",{status:404});
  return productionWorker.fetch(request,env,ctx);
 }
};
