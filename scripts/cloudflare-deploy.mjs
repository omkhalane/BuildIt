import {parseEnv} from "node:util";
import {readFileSync,writeFileSync,existsSync,mkdirSync,rmSync,cpSync,mkdtempSync,readdirSync,statSync} from "node:fs";
import {homedir,tmpdir} from "node:os";
import {resolve,join} from "node:path";
import {spawnSync} from "node:child_process";
import {deploymentConfig} from "../cloudflare/config.mjs";
import {canonicalOrigin} from "../cloudflare/policy.mjs";
import {productionChecks} from "./production-smoke.mjs";
const root=resolve(import.meta.dirname,"..");
process.chdir(root);
const mode=process.argv[2]??"--prepare";
if(mode==="--doctor"){await productionChecks({full:true});process.exit(0)}
if(!["--prepare","--production","--resume"].includes(mode))throw new Error("Use bash deploy.sh --prepare, --production, --resume ENV_FILE DEPLOYED_SHA, or --doctor");
if(Number(process.versions.node.split(".")[0])<22)throw new Error("Node 22+ is required");
const envFile=resolve(process.argv[3]??join(homedir(),".config/getbuildit/production.env"));
if(!existsSync(envFile))throw new Error("Saved production.env not found");
if((statSync(envFile).mode&0o077)!==0)throw new Error("Run chmod 600 on production.env first");
const raw=parseEnv(readFileSync(envFile,"utf8"));
// Keep production data out of npm, Next build, adapter and CI child environments.
const safeEnv={...process.env,NEXT_TELEMETRY_DISABLED:"1",WRANGLER_SEND_METRICS:"false",CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:"false"};
for(const key of Object.keys(raw))delete safeEnv[key];
for(const key of Object.keys(safeEnv))if(/^(AUTH_|NEXTAUTH_|DATABASE_URL$|CRON_SECRET$|STRIPE_|OPENAI_|WAKATIME_|LINKEDIN_|LEETCODE_|CODING_|GITHUB_PUBLIC_API_TOKEN$|GITHUB_WEBHOOK_SECRET$|GITHUB_APP_|CODEFORCES_API_|DEV_API_KEY$|GITLAB_CLIENT_|STACKEXCHANGE_API_KEY$|BUILDIT_DEMO_)/.test(key))delete safeEnv[key];
delete safeEnv.NODE_ENV;
if(raw.CLOUDFLARE_ACCOUNT_ID)safeEnv.CLOUDFLARE_ACCOUNT_ID=raw.CLOUDFLARE_ACCOUNT_ID;
if(raw.CLOUDFLARE_API_TOKEN)safeEnv.CLOUDFLARE_API_TOKEN=raw.CLOUDFLARE_API_TOKEN;
function run(command,args,options={}){const r=spawnSync(command,args,{cwd:root,env:safeEnv,stdio:"inherit",...options});if(r.error||r.status!==0)throw new Error(command+" "+args[0]+" failed; no automatic paid-plan fallback");return r.stdout?.toString()??""}
function capture(command,args,options={}){return run(command,args,{stdio:["ignore","pipe","inherit"],...options})}
const origin=capture("git",["remote","get-url","origin"]).trim();
if(!/(?:github\.com[:/])omkhalane\/BuildIt(?:\.git)?$/i.test(origin))throw new Error("Use the omkhalane/BuildIt repository, not ScrapeHQ/portfolio");
if(capture("git",["status","--porcelain"]).trim())throw new Error("Use a clean checkout (your old working directory is not changed)");
for(const file of readdirSync(root))if((file.startsWith(".env")&&![".env.example",".env.local.example"].includes(file))||file.startsWith(".dev.vars"))throw new Error("Remove local dotenv files from this deployment checkout; production.env must stay outside Git");
const sha=capture("git",["rev-parse","HEAD"]).trim();
const cfg=deploymentConfig(raw,sha);
const wrangler=join(root,"node_modules/.bin/wrangler"),adapter=join(root,"node_modules/.bin/opennextjs-cloudflare");
// Resume only the final verification/OAuth/scheduler sequence after Pages promotion.
if(mode==="--resume"){
 const deployed=process.argv[4];
 if(!deployed||!/^[0-9a-f]{40}$/.test(deployed))throw new Error("Supply the full already-deployed commit SHA");
 run("git",["merge-base","--is-ancestor",deployed,sha]);
 if(!existsSync(wrangler))throw new Error("Use the existing deployment checkout with Wrangler installed");
 const version=JSON.parse(readFileSync(join(root,"node_modules/wrangler/package.json"),"utf8")).version;
 if(version!=="4.173.1")throw new Error("Expected the pinned Wrangler 4.173.1");
 const deployedConfig=deploymentConfig(raw,deployed);
 const secretDir=mkdtempSync(join(tmpdir(),"getbuildit-secrets-"));
 try{await finishProduction(deployed,deployedConfig,secretDir);await productionChecks({expectedRelease:deployed,full:true});run(process.execPath,["scripts/media-mode.mjs","--enable-production"],{env:{...safeEnv,DATABASE_URL:deployedConfig.env.DATABASE_URL,BUILDIT_RELEASE:deployed}});}finally{rmSync(secretDir,{recursive:true,force:true})}
 process.exit(0);
}
async function finishProduction(sha,cfg,secretDir){
 const json=(path,value)=>writeFileSync(path,JSON.stringify(value,null,2)+"\n",{mode:0o600});
 await productionChecks({expectedRelease:sha});
 // Exercise the OAuth initiation without following the external redirect or exposing secrets.
 const authProviders=await fetch(canonicalOrigin+"/api/auth/providers",{redirect:"manual",signal:AbortSignal.timeout(15000)});
 if(!authProviders.ok||(await authProviders.json()).github?.callbackUrl!==canonicalOrigin+"/api/auth/callback/github")throw new Error("GitHub provider or callback configuration is not ready");
 const csrfResponse=await fetch(canonicalOrigin+"/api/auth/csrf",{redirect:"manual",signal:AbortSignal.timeout(15000)});
 if(!csrfResponse.ok)throw new Error("GitHub sign-in CSRF endpoint failed");
 const {csrfToken}=await csrfResponse.json();const cookies=csrfResponse.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");
 if(typeof csrfToken!=="string"||!cookies.includes("csrf-token"))throw new Error("GitHub sign-in CSRF cookie missing");
 const oauth=await fetch(canonicalOrigin+"/api/auth/signin/github",{method:"POST",redirect:"manual",headers:{"Content-Type":"application/x-www-form-urlencoded",Cookie:cookies,Origin:canonicalOrigin},body:new URLSearchParams({csrfToken,callbackUrl:canonicalOrigin+"/dashboard"}),signal:AbortSignal.timeout(15000)});
 const redirect=oauth.headers.get("location");if(!redirect)throw new Error("GitHub OAuth redirect missing");
 const url=new URL(redirect,canonicalOrigin);if(![302,303,307,308].includes(oauth.status)||url.origin!=="https://github.com"||url.pathname!=="/login/oauth/authorize"||url.searchParams.get("redirect_uri")!==canonicalOrigin+"/api/auth/callback/github"||url.searchParams.get("client_id")!==cfg.secrets.AUTH_GITHUB_ID||!url.searchParams.get("state")||url.searchParams.get("code_challenge_method")!=="S256"||!url.searchParams.get("code_challenge")||!oauth.headers.getSetCookie().some(x=>x.includes("state=")))throw new Error("GitHub authorization initiation failed; inspect private Worker logs");
 console.log("GitHub OAuth initiation and state cookie verified (real consent/callback still requires a user).");
 const schedulerConfig=join(root,"wrangler.scheduler.jsonc");json(schedulerConfig,cfg.scheduler);
 const cronSecrets=join(secretDir,"scheduler.json");json(cronSecrets,{CRON_SECRET:cfg.secrets.CRON_SECRET});
 run(wrangler,["deploy","--config","wrangler.scheduler.jsonc","--secrets-file",cronSecrets,"--no-x-provision"]);
 console.log("Production health checks passed:",canonicalOrigin,". Test real OAuth and editing with your own account before inviting users.");
}
const state=join(root,".cloudflare-local"),pagesDir=join(state,"pages"),dist=join(pagesDir,"dist");
mkdirSync(state,{recursive:true,mode:0o700});
rmSync(pagesDir,{recursive:true,force:true});mkdirSync(dist,{recursive:true});
const json=(path,value)=>writeFileSync(path,JSON.stringify(value,null,2)+"\n",{mode:0o600});
console.log("Preflight passed; building",sha.slice(0,10),"for",canonicalOrigin);
run("npm",["ci","--no-audit","--no-fund"]);
for(const name of ["open-next.config.ts","wrangler.jsonc","wrangler.scheduler.jsonc"])rmSync(join(root,name),{force:true});rmSync(join(root,".open-next"),{recursive:true,force:true});
run("npm",["run","typecheck"]);
run(process.execPath,["--test","cloudflare/policy.test.mjs","cloudflare/config.test.mjs","scripts/production-smoke.test.mjs"]);
run("npm",["install","--no-save","--package-lock=false","--no-audit","--no-fund","@opennextjs/cloudflare@1.21.0","wrangler@4.173.1"]);
const installed=JSON.parse(readFileSync(join(root,"node_modules/next/package.json"),"utf8")).version;
const expected=JSON.parse(readFileSync(join(root,"package.json"),"utf8")).dependencies.next;
if(installed!==expected)throw new Error("Adapter installation changed the pinned Next.js version");
run("npm",["audit","--omit=dev","--audit-level=high"]);
json(join(root,"wrangler.jsonc"),cfg.worker);
writeFileSync(join(root,"open-next.config.ts"),'import {defineCloudflareConfig} from "@opennextjs/cloudflare";\nexport default defineCloudflareConfig();\n',{mode:0o600});
run(adapter,["build"],{env:{...safeEnv,BUILDIT_CF_BUILD:"1"}});
run(wrangler,["deploy","--dry-run","--config","wrangler.jsonc","--no-x-provision"]);
const assets=join(root,".open-next/assets/_next/static");
if(!existsSync(assets))throw new Error("Expected OpenNext static asset output missing");
mkdirSync(join(dist,"_next"),{recursive:true});cpSync(assets,join(dist,"_next/static"),{recursive:true});
// Copy only known public files; exact route exclusions do not hide user portfolio routes.
const publicFiles=[];
function copyPublic(dir,relative=""){for(const item of readdirSync(dir,{withFileTypes:true})){const path=relative?relative+"/"+item.name:item.name;if(item.isDirectory())copyPublic(join(dir,item.name),path);else if(item.isFile()&&/\.(svg|png|jpg|jpeg|webp|avif|woff2)$/i.test(item.name)){mkdirSync(resolve(dist,path,".."),{recursive:true});cpSync(join(dir,item.name),join(dist,path));publicFiles.push("/"+path)}}}
copyPublic(join(root,"public"));
if(publicFiles.length>98)throw Error("Pages static asset route budget exceeded");
json(join(dist,"_routes.json"),{version:1,include:["/*"],exclude:["/_next/static/*",...publicFiles]});
writeFileSync(join(dist,"_headers"),"/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n");
const policy=readFileSync(join(root,"cloudflare/policy.mjs"),"utf8");
const router=readFileSync(join(root,"cloudflare/pages/_worker.js"),"utf8").replace(/^import[^\n]*\n/,"");
writeFileSync(join(dist,"_worker.js"),policy.replace(/^export /gm,"")+"\n"+router);
json(join(pagesDir,"wrangler.jsonc"),cfg.pages);
if(capture("git",["status","--porcelain"]).trim())throw new Error("Build unexpectedly changed tracked or unignored source files; inspect git status before deploying");
console.log("Cloudflare build and dry run passed; no production secrets used during build.");
if(mode==="--prepare")process.exit(0);
const projects=JSON.parse(capture(wrangler,["pages","project","list","--json"]));
const project=projects.find(p=>(p.name??p.project_name??p["Project Name"])==="getbuildit");
if(!project)throw new Error("Existing getbuildit Pages project not found in the selected account");
const productionBranch=project.production_branch??cfg.env.CLOUDFLARE_PAGES_PRODUCTION_BRANCH??"main";
if(typeof productionBranch!=="string"||!/^[\w./-]{1,100}$/.test(productionBranch))throw new Error("Invalid Pages production branch");
const previewBranch="buildit-check-"+sha.slice(0,10);
if(previewBranch===productionBranch)throw new Error("Preview branch cannot match production");
const secretDir=mkdtempSync(join(tmpdir(),"getbuildit-secrets-"));
try{
 const secretPath=join(secretDir,"worker.json");json(secretPath,cfg.secrets);
 // Apply checked migrations only after the entire bundle is built and validated.
 run(process.execPath,["scripts/migrate.mjs"],{env:{...safeEnv,DATABASE_URL:cfg.env.DATABASE_URL}});
 run(wrangler,["deploy","--config","wrangler.jsonc","--secrets-file",secretPath,"--no-x-provision"]);
 const pagesArgs=["pages","deploy","dist","--project-name","getbuildit","--commit-hash",sha,"--no-x-provision"];
 run(wrangler,[...pagesArgs,"--branch",previewBranch],{cwd:pagesDir});
 async function verify(base,preview){
  for(let i=0;i<12;i++){try{const r=await fetch(base+"/api/health?release="+sha,{cache:"no-store",signal:AbortSignal.timeout(10000)});if(r.ok&&(await r.json()).status==="ok"&&r.headers.get("x-buildit-release")===sha){for(const [path,expected] of [["/",'id="buildit-v4"'],["/login","Continue with GitHub"],["/showcase/demo","Fictional example"]]){const page=await fetch(base+path,{signal:AbortSignal.timeout(20000),redirect:"error"});if(!page.ok||!(await page.text()).includes(expected))throw Error("Page smoke failed "+path)}if(preview&&(await fetch(base+"/dashboard",{redirect:"manual"})).status!==404)throw Error("Preview isolation failed");return}}catch{}await new Promise(r=>setTimeout(r,2500))}throw Error("Health or page smoke checks failed at "+base);
 }
 await verify("https://"+previewBranch+".getbuildit.pages.dev",true);
 console.log("Read-only live preview passed; deploying existing Pages production project.");
 run(wrangler,[...pagesArgs,"--branch",productionBranch],{cwd:pagesDir});
 await verify(canonicalOrigin,false);
 await finishProduction(sha,cfg,secretDir);
 // Only the verified new reader may activate compact storage.
 run(process.execPath,["scripts/media-mode.mjs","--enable-production"],{env:{...safeEnv,DATABASE_URL:cfg.env.DATABASE_URL,BUILDIT_RELEASE:sha}});
 await productionChecks({expectedRelease:sha,full:true});
}finally{rmSync(secretDir,{recursive:true,force:true})}
