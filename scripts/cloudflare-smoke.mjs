import assert from "node:assert/strict";import {readFileSync,writeFileSync,rmSync} from "node:fs";import {spawn} from "node:child_process";import {encode} from "next-auth/jwt";import postgres from "postgres";import {makeDemo,demoMedia} from "./demo-fixture.mjs";import {workspaceRoutes,verifyRouteInventory} from "./route-matrix.mjs";import {githubFixtureAccounts} from "./cloudflare-github-fixture.mjs";
if(process.env.DATABASE_URL!=="postgresql://buildit:buildit_test@127.0.0.1:5432/buildit_test")throw Error("Isolated CI database required");
const config=JSON.parse(readFileSync("wrangler.jsonc","utf8"));delete config.ai;delete config.kv_namespaces;delete config.account_id;delete config.services;
config.vars={...config.vars,BUILDIT_CF_LOCAL_TEST:"1",AUTH_SECRET:"ci-only-auth-secret-abcdef1234567890",AUTH_GITHUB_ID:"fixture",AUTH_GITHUB_SECRET:"fixture",CRON_SECRET:"ci-only-cron-secret-abcdef1234567890"};
config.hyperdrive[0].localConnectionString=process.env.DATABASE_URL;
// Use the real Worker and database with a deterministic GitHub HTTP fixture.
// An opt-in live probe remains available for operators; it is not a release gate.
const liveGithub=process.env.BUILDIT_CF_LIVE_GITHUB==="1";
if(!liveGithub)config.main="scripts/cloudflare-smoke-worker.mjs";
writeFileSync("wrangler.ci.jsonc",JSON.stringify(config),{mode:0o600});
const wrangler=spawn("./node_modules/.bin/wrangler",["dev","--config","wrangler.ci.jsonc","--local","--ip","127.0.0.1","--port","8789"],{stdio:"inherit",env:{...process.env,CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:"false",CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE:process.env.DATABASE_URL,WRANGLER_SEND_METRICS:"false"}});
const base="http://127.0.0.1:8789";const sql=postgres(process.env.DATABASE_URL,{max:1});
try{
 let ready=false;for(let i=0;i<90;i++){if(wrangler.exitCode!==null)throw Error("Worker exited");try{const r=await fetch(base+"/api/health",{signal:AbortSignal.timeout(3000)});if(r.ok&&(await r.json()).status==="ok"){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,1000))}
 assert.ok(ready,"Worker health/database connection failed");
 for(const name of ["google4c8d5f6513525d5c.html","BingSiteAuth.xml"]){const proof=await fetch(base+"/"+name,{redirect:"manual"});assert.equal(proof.status,200,name);assert.equal(await proof.text(),readFileSync("verification/"+name,"utf8"),name);assert.ok(proof.headers.get("x-robots-tag")?.includes("noindex"))}
 const manifest=await fetch(base+"/manifest.webmanifest",{redirect:"manual"});assert.equal(manifest.status,200);assert.equal((await manifest.json()).name,"BuildIt");
 for(const [path,marker] of [["/",'id="buildit-v4"'],["/login","Continue with GitHub"],["/showcase/demo","Fictional example"]]){const r=await fetch(base+path,{redirect:"manual",signal:AbortSignal.timeout(30000)});assert.equal(r.status,200,path);assert.ok((await r.text()).includes(marker),path)}
 const providers=await fetch(base+"/api/auth/providers",{redirect:"manual"});assert.equal(providers.status,200);const github=(await providers.json()).github;assert.equal(github.signinUrl,"https://getbuildit.pages.dev/api/auth/signin/github");assert.equal(github.callbackUrl,"https://getbuildit.pages.dev/api/auth/callback/github");
 const csrf=await fetch(base+"/api/auth/csrf",{redirect:"manual"});assert.equal(csrf.status,200);const {csrfToken}=await csrf.json();assert.ok(csrfToken);
 const cookies=csrf.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");assert.ok(cookies.includes("csrf-token"));
 const start=await fetch(base+"/api/auth/signin/github",{method:"POST",redirect:"manual",headers:{"Content-Type":"application/x-www-form-urlencoded",Cookie:cookies,Origin:"https://getbuildit.pages.dev"},body:new URLSearchParams({csrfToken,callbackUrl:"https://getbuildit.pages.dev/dashboard"})});
 const location=start.headers.get("location");assert.ok([302,303,307,308].includes(start.status),"OAuth POST "+start.status);assert.ok(location,"OAuth redirect missing");const destination=new URL(location);assert.equal(destination.origin,"https://github.com");assert.equal(destination.pathname,"/login/oauth/authorize");assert.equal(destination.searchParams.get("client_id"),"fixture");assert.equal(destination.searchParams.get("redirect_uri"),"https://getbuildit.pages.dev/api/auth/callback/github");assert.ok(destination.searchParams.get("state"));assert.equal(destination.searchParams.get("code_challenge_method"),"S256");assert.ok(destination.searchParams.get("code_challenge"));assert.ok(start.headers.getSetCookie().some(x=>x.includes("state=")),"OAuth state cookie not forwarded");
 const generation="00000000-0000-4000-8000-000000000101";await sql`INSERT INTO account_sessions(github_id,generation) VALUES('123456789012345678',${generation}), ('123456789012345679',${generation})`;const salt="__Secure-authjs.session-token";const token=await encode({secret:config.vars.AUTH_SECRET,salt,token:{sub:"cf-fixture-new",githubId:"123456789012345678",githubLogin:"cf-fixture-new",sessionGeneration:generation,name:"Cloudflare fixture"},maxAge:300});
 const authenticated=await fetch(base+"/dashboard",{headers:{Cookie:salt+"="+token},redirect:"manual"});assert.equal(authenticated.status,200);assert.ok((await authenticated.text()).includes("Claim your personal URL"),"Authenticated onboarding must render");
 // Existing-account profile, all ordinary workspace routes, publication and SEO (isolated DB only).
 const owner="123456789012345678",username="cf-fixture-new";const fixture=makeDemo().profile;
 fixture.githubLogin=username;fixture.name="Cloudflare fixture";fixture.searchIndexEnabled=true;fixture.discoverable=true;fixture.avatar=demoMedia.avatar;fixture.projects[0].showcase.screenshots=[demoMedia.screenshot];fixture.projects[0].showcase.screenshotAlt=["Fixture dashboard"];fixture.projects[1].visible=false;fixture.projects[1].showcase.screenshots=[demoMedia.screenshot];
 await sql`INSERT INTO portfolios(github_id,username,draft,published) VALUES(${owner},${username},${JSON.stringify(fixture)}::text::jsonb,${JSON.stringify(fixture)}::text::jsonb)`;
 await sql`INSERT INTO portfolio_versions(github_id,snapshot) VALUES(${owner},${JSON.stringify(fixture)}::text::jsonb)`;
 const privateOwner="123456789012345679";await sql`INSERT INTO portfolios(github_id,username,draft) VALUES(${privateOwner},'cf-fixture-private',${JSON.stringify(fixture)}::text::jsonb)`;
 const cookie={Cookie:salt+"="+token};const get=(path,headers={})=>fetch(base+path,{headers,redirect:"manual",signal:AbortSignal.timeout(30000)});
 const setupToken=await encode({secret:config.vars.AUTH_SECRET,salt,token:{sub:"cf-fixture-private",githubId:privateOwner,githubLogin:"cf-fixture-private",sessionGeneration:generation,name:"Private fixture"},maxAge:300});const setupCookie={Cookie:salt+"="+setupToken};
 const peerResume="00000000-0000-4000-8000-000000000102";await sql`INSERT INTO resume_variants(id,github_id,label,config) VALUES(${peerResume},${privateOwner},'Peer private resume','{}'::jsonb)`;
 const peerRead=await get("/dashboard/resumes/"+peerResume,cookie);assert.equal(peerRead.status,404,"Cross-account private resume access must fail");
 const ownResume="00000000-0000-4000-8000-000000000103";await sql`INSERT INTO resume_variants(id,github_id,label,config) VALUES(${ownResume},${owner},'Own private resume','{}'::jsonb)`;
 const ownRead=await get("/dashboard/resumes/"+ownResume,cookie);assert.equal(ownRead.status,200);assert.match(await ownRead.text(),/data-feature-status="coming-soon"/);
 const pausedPaths=["/dashboard/resumes","/dashboard/jobs","/dashboard/ai","/dashboard/credentials","/dashboard/testimonials","/dashboard/inbox","/dashboard/leaderboard","/dashboard/compare","/dashboard/goals","/dashboard/campus","/dashboard/campus/leaderboard","/dashboard/campus/placements","/dashboard/talent","/dashboard/domains","/dashboard/billing"];
 for(const path of pausedPaths){const response=await get(path,cookie);assert.equal(response.status,200,path);const html=await response.text();assert.match(html,/data-feature-status="coming-soon"/,path);assert.ok(html.includes("https://github.com/omkhalane/BuildIt/blob/main/CONTRIBUTING.md"),path+" missing contribution guide")}
 const exportSelf=await get("/dashboard/export",cookie);assert.equal(exportSelf.status,200);assert.equal((await exportSelf.json()).profile.username,username);
 const exportPeer=await get("/dashboard/export",setupCookie);assert.equal(exportPeer.status,200);assert.equal((await exportPeer.json()).profile.username,"cf-fixture-private");
 for(const [step,request,expected] of [[2,"&step=4",2],[3,"",3],[4,"",4]]){await sql`UPDATE portfolios SET onboarding_step=${step} WHERE github_id=${privateOwner}`;const setup=await get("/dashboard?view=onboarding"+request,setupCookie);assert.equal(setup.status,200);assert.ok((await setup.text()).includes("Step "+expected+" of 4"),"Onboarding must resume or guard saved step "+expected)}

 await verifyRouteInventory();
 for(const path of [...workspaceRoutes.filter(p=>p!=="/dashboard/admin"&&!p.includes("[id]")),...["profile","projects","integrations","settings","onboarding&step=2","onboarding&step=3","onboarding&step=4"].map(v=>"/dashboard?view="+v)]){
  const r=await get(path,cookie);const text=await r.text();
  // Role-gated pages may redirect to the ordinary dashboard.
  assert.ok(r.status===200||([302,303,307,308].includes(r.status)&&r.headers.get("location")?.includes("/dashboard")),path+" status "+r.status);
  assert.doesNotMatch(text,/This (workspace page|service) is temporarily unavailable|Your saved draft needs attention/,path+" rendered an error");
  if(path==="/dashboard?view=profile")assert.match(text,/Display name/);
 }
 for(const [name,status,available] of [[username,200,false],["CF-NEW-AVAILABLE",200,true],["admin",400,false],["ab",400,false],["_abc",400,false],["a%20b",400,false]]){const r=await get("/api/username?name="+name,cookie);assert.equal(r.status,status,name);assert.equal((await r.json()).available,available)}
 for(const [path,status,type] of [["/"+username,200,"text/html"],["/"+username+"/card",200,"image/svg+xml"],["/"+username+"/projects/demo-project-0",200,"text/html"],["/"+username+"/projects/demo-project-1",404,null],["/cf-fixture-private/projects/demo-project-0",404,null],["/"+username+"/media/avatar",200,"image/jpeg"],["/"+username+"/media/project-demo-project-0-0",200,"image/jpeg"],["/"+username+"/media/project-demo-project-1-0",404,null],["/cf-fixture-private/card",404,null],["/cf-fixture-private/media/avatar",404,null],["/robots.txt",200,"text/plain"],["/sitemap.xml",200,"application/xml"],["/rss.xml",200,"application/rss+xml"],["/llms.txt",200,"text/plain"],["/privacy",200,"text/html"],["/cookies",200,"text/html"],["/terms",200,"text/html"],["/brand.svg",200,"image/svg+xml"],["/social-card.png",200,"image/png"]]){
  const r=await get(path);assert.equal(r.status,status,path);if(type)assert.ok(r.headers.get("content-type")?.startsWith(type),path+" MIME");
  if(path==="/sitemap.xml"||path==="/rss.xml"){const xml=await r.text();assert.ok(xml.includes("https://getbuildit.pages.dev/"+username));assert.ok(!xml.includes("cf-fixture-private"));if(path==="/sitemap.xml"){assert.ok(xml.includes("/media/project-demo-project-0-0"));assert.ok(!xml.includes("/media/project-demo-project-1-0"))}}
  else await r.arrayBuffer();
 }
 await sql`UPDATE portfolios SET published=NULL WHERE github_id=${owner}`;assert.equal((await get("/"+username+"/card")).status,404);assert.equal((await get("/"+username+"/projects/demo-project-0")).status,404);assert.equal((await get("/"+username+"/media/avatar")).status,404);assert.ok(!(await (await get("/sitemap.xml")).text()).includes("/"+username));await sql`DELETE FROM portfolios WHERE github_id IN (${owner},${privateOwner})`;
 await sql`DELETE FROM account_sessions WHERE github_id IN (${owner},${privateOwner})`;const revoked=await get("/dashboard",cookie);assert.ok([302,303,307,308].includes(revoked.status));assert.ok(revoked.headers.get("location")?.includes("/login"));const dash=await fetch(base+"/dashboard",{redirect:"manual"});assert.ok([302,303,307,308].includes(dash.status));assert.ok(dash.headers.get("location")?.includes("/login"));
 assert.equal((await fetch(base+"/api/cron/github",{redirect:"manual"})).status,401);assert.equal((await fetch(base+"/api/cron/plan",{redirect:"manual"})).status,401);const plan=await fetch(base+"/api/cron/plan",{headers:{Authorization:"Bearer ci-only-cron-secret-abcdef1234567890"}});assert.equal(plan.status,200);assert.ok(Array.isArray((await plan.json()).adapters));
 assert.equal((await fetch(base+"/api/github/webhook",{method:"POST",body:"{}"})).status,404);
 // HTTP transport, real Worker import, normalization and isolated PostgreSQL persistence.
 const githubAccount=liveGithub?{id:583231,login:"octocat"}:githubFixtureAccounts.success;
 const githubOwner=String(githubAccount.id);
 const githubFixture=makeDemo().profile;githubFixture.githubLogin=githubAccount.login;githubFixture.name="GitHub pipeline fixture";githubFixture.projects=[];
 try{
  await sql`INSERT INTO portfolios(github_id,username,draft,auto_sync) VALUES(${githubOwner},'ci-worker-github',${JSON.stringify(githubFixture)}::text::jsonb,true)`;
  const imported=await get("/api/cron/github",{Authorization:"Bearer "+config.vars.CRON_SECRET});
  assert.equal(imported.status,200,"GitHub import HTTP status");const outcome=await imported.json();
  const [saved]=await sql`SELECT draft,published,github_sync_status,github_sync_error_code FROM portfolios WHERE github_id=${githubOwner}`;
  assert.equal(outcome.attempted,1);assert.equal(outcome.completed,1,"Worker GitHub import failed: "+String(saved.github_sync_error_code??saved.github_sync_status));
  assert.equal(saved.github_sync_status,"success");assert.ok(saved.draft.projects.length>0,"GitHub import returned an empty draft");
  assert.ok(saved.draft.projects.every(p=>p.visible===false&&p.source==="github"));assert.equal(saved.published,null);
  if(!liveGithub)assert.deepEqual(saved.draft.projects.map(p=>p.id),["987654330"],"Only the owned public non-fork repository may be imported");
  console.log((liveGithub?"Live GitHub public API":"Deterministic GitHub HTTP fixture")+" → Worker → private PostgreSQL draft passed");
 }finally{await sql`DELETE FROM portfolios WHERE github_id=${githubOwner}`}

 if(!liveGithub){
  // Rate limit after a valid profile lookup: preserve an existing draft and published data,
  // record the failure and defer retry. Never turn an empty/failed import into success.
  const limited=githubFixtureAccounts.limited,limitedOwner=String(limited.id);
  const previous=makeDemo().profile;previous.githubLogin=limited.login;previous.name="Rate-limit fixture";
  try{
   await sql`INSERT INTO portfolios(github_id,username,draft,published,auto_sync) VALUES(${limitedOwner},'ci-worker-rate-limit',${JSON.stringify(previous)}::text::jsonb,${JSON.stringify(previous)}::text::jsonb,true)`;
   const [before]=await sql`SELECT draft,published FROM portfolios WHERE github_id=${limitedOwner}`;
   const failed=await get("/api/cron/github",{Authorization:"Bearer "+config.vars.CRON_SECRET});
   assert.equal(failed.status,200);assert.deepEqual(await failed.json(),{attempted:1,completed:0});
   const [after]=await sql`SELECT draft,published,github_sync_status,github_sync_error_code,github_sync_failures,github_next_retry_at>now() AS deferred FROM portfolios WHERE github_id=${limitedOwner}`;
   assert.equal(after.github_sync_status,"failed");assert.equal(after.github_sync_error_code,"GITHUB_RATE_LIMIT");
   assert.equal(after.github_sync_failures,1);assert.equal(after.deferred,true);
   assert.deepEqual(after.draft,before.draft);assert.deepEqual(after.published,before.published);
   const cooldown=await get("/api/cron/github",{Authorization:"Bearer "+config.vars.CRON_SECRET});
   assert.equal(cooldown.status,200);assert.deepEqual(await cooldown.json(),{attempted:0,completed:0});
   console.log("GitHub rate-limit handling preserves draft, publication and retry cooldown");
  }finally{await sql`DELETE FROM portfolios WHERE github_id=${limitedOwner}`}
 }
 const started=Date.now();const health=await Promise.all(Array.from({length:8},()=>fetch(base+"/api/health",{signal:AbortSignal.timeout(30000)})));assert.ok(health.every(r=>r.ok),"Concurrent request-scoped database connections");console.log("8-request isolated health concurrency batch (ms)",Date.now()-started);
 console.log("Cloudflare local runtime health, public pages, auth gate, cron authorization and concurrent database checks passed");
}finally{await sql.end({timeout:1});wrangler.kill("SIGTERM");rmSync("wrangler.ci.jsonc",{force:true})}

