import assert from "node:assert/strict";import {readFileSync,writeFileSync,rmSync} from "node:fs";import {spawn} from "node:child_process";
if(process.env.DATABASE_URL!=="postgresql://buildit:buildit_test@127.0.0.1:5432/buildit_test")throw Error("Isolated CI database required");
const config=JSON.parse(readFileSync("wrangler.jsonc","utf8"));delete config.ai;delete config.kv_namespaces;delete config.account_id;delete config.services;
config.vars={...config.vars,BUILDIT_CF_LOCAL_TEST:"1",AUTH_SECRET:"ci-only-auth-secret-abcdef1234567890",AUTH_GITHUB_ID:"fixture",AUTH_GITHUB_SECRET:"fixture",CRON_SECRET:"ci-only-cron-secret-abcdef1234567890"};
config.hyperdrive[0].localConnectionString=process.env.DATABASE_URL;
writeFileSync("wrangler.ci.jsonc",JSON.stringify(config),{mode:0o600});
const wrangler=spawn("./node_modules/.bin/wrangler",["dev","--config","wrangler.ci.jsonc","--local","--ip","127.0.0.1","--port","8789"],{stdio:"inherit",env:{...process.env,CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:"false",CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE:process.env.DATABASE_URL,WRANGLER_SEND_METRICS:"false"}});
const base="http://127.0.0.1:8789";
try{
 let ready=false;for(let i=0;i<90;i++){if(wrangler.exitCode!==null)throw Error("Worker exited");try{const r=await fetch(base+"/api/health",{signal:AbortSignal.timeout(3000)});if(r.ok&&(await r.json()).status==="ok"){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,1000))}
 assert.ok(ready,"Worker health/database connection failed");
 for(const [path,marker] of [["/","Your work."],["/login","Continue with GitHub"],["/showcase/demo","Fictional example"]]){const r=await fetch(base+path,{redirect:"manual",signal:AbortSignal.timeout(30000)});assert.equal(r.status,200,path);assert.ok((await r.text()).includes(marker),path)}
 const dash=await fetch(base+"/dashboard",{redirect:"manual"});assert.ok([302,303,307,308].includes(dash.status));assert.ok(dash.headers.get("location")?.includes("/login"));
 assert.equal((await fetch(base+"/api/cron/github",{redirect:"manual"})).status,401);
 const health=await Promise.all(Array.from({length:4},()=>fetch(base+"/api/health")));assert.ok(health.every(r=>r.ok),"Concurrent request-scoped database connections");
 console.log("Cloudflare local runtime health, public pages, auth gate, cron authorization and concurrent database checks passed");
}finally{wrangler.kill("SIGTERM");rmSync("wrangler.ci.jsonc",{force:true})}
