import assert from "node:assert/strict";import {readFileSync,writeFileSync,rmSync} from "node:fs";import {spawn} from "node:child_process";import {encode} from "next-auth/jwt";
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
 const providers=await fetch(base+"/api/auth/providers",{redirect:"manual"});assert.equal(providers.status,200);const github=(await providers.json()).github;assert.equal(github.signinUrl,"https://getbuildit.pages.dev/api/auth/signin/github");assert.equal(github.callbackUrl,"https://getbuildit.pages.dev/api/auth/callback/github");
 const csrf=await fetch(base+"/api/auth/csrf",{redirect:"manual"});assert.equal(csrf.status,200);const {csrfToken}=await csrf.json();assert.ok(csrfToken);
 const cookies=csrf.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");assert.ok(cookies.includes("csrf-token"));
 const start=await fetch(base+"/api/auth/signin/github",{method:"POST",redirect:"manual",headers:{"Content-Type":"application/x-www-form-urlencoded",Cookie:cookies,Origin:"https://getbuildit.pages.dev"},body:new URLSearchParams({csrfToken,callbackUrl:"https://getbuildit.pages.dev/dashboard"})});
 const location=start.headers.get("location");assert.ok([302,303,307,308].includes(start.status),"OAuth POST "+start.status);assert.ok(location,"OAuth redirect missing");const destination=new URL(location);assert.equal(destination.origin,"https://github.com");assert.equal(destination.pathname,"/login/oauth/authorize");assert.equal(destination.searchParams.get("client_id"),"fixture");assert.equal(destination.searchParams.get("redirect_uri"),"https://getbuildit.pages.dev/api/auth/callback/github");assert.ok(destination.searchParams.get("state"));assert.equal(destination.searchParams.get("code_challenge_method"),"S256");assert.ok(destination.searchParams.get("code_challenge"));assert.ok(start.headers.getSetCookie().some(x=>x.includes("state=")),"OAuth state cookie not forwarded");
 const salt="__Secure-authjs.session-token";const token=await encode({secret:config.vars.AUTH_SECRET,salt,token:{sub:"cf-fixture-new",githubId:"123456789012345678",githubLogin:"cf-fixture-new",name:"Cloudflare fixture"},maxAge:300});
 const authenticated=await fetch(base+"/dashboard",{headers:{Cookie:salt+"="+token},redirect:"manual"});assert.equal(authenticated.status,200);assert.ok((await authenticated.text()).includes("Claim your personal URL"),"Authenticated onboarding must render");
 const dash=await fetch(base+"/dashboard",{redirect:"manual"});assert.ok([302,303,307,308].includes(dash.status));assert.ok(dash.headers.get("location")?.includes("/login"));
 assert.equal((await fetch(base+"/api/cron/github",{redirect:"manual"})).status,401);
 const health=await Promise.all(Array.from({length:4},()=>fetch(base+"/api/health")));assert.ok(health.every(r=>r.ok),"Concurrent request-scoped database connections");
 console.log("Cloudflare local runtime health, public pages, auth gate, cron authorization and concurrent database checks passed");
}finally{wrangler.kill("SIGTERM");rmSync("wrangler.ci.jsonc",{force:true})}
