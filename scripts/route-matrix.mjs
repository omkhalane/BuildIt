import assert from "node:assert/strict";
import {readdir,writeFile,mkdir} from "node:fs/promises";
import {join} from "node:path";import {auditAssets} from "./asset-audit.mjs";
export const workspaceRoutes=["/dashboard","/dashboard/activity","/dashboard/admin","/dashboard/ai","/dashboard/analytics","/dashboard/appearance","/dashboard/billing","/dashboard/campus","/dashboard/campus/leaderboard","/dashboard/campus/placements","/dashboard/compare","/dashboard/contests","/dashboard/credentials","/dashboard/domains","/dashboard/goals","/dashboard/history","/dashboard/inbox","/dashboard/jobs","/dashboard/leaderboard","/dashboard/notifications","/dashboard/preview","/dashboard/resumes","/dashboard/resumes/[id]","/dashboard/sources","/dashboard/sync","/dashboard/talent","/dashboard/testimonials"];
export const publicRoutes=["/","/login","/explore","/features","/showcase","/showcase/demo","/privacy","/cookies","/terms","/status","/[username]","/[username]/resume","/[username]/report","/domain-view"];
export const cronRoutes=["activity","coding","github","leetcode","providers","tech","waka","status","plan"].map(x=>"/api/cron/"+x);
export const apiRoutes=["/[username]/card","/[username]/media/[media]","/robots.txt","/sitemap.xml","/marketing-sitemap.xml","/rss.xml","/llms.txt","/google4c8d5f6513525d5c.html","/BingSiteAuth.xml","/api/auth/[...nextauth]","/api/contests/calendar","/api/health","/api/status","/api/linkedin/callback","/api/gitlab/callback","/api/github-app/callback","/api/github/webhook","/api/metrics","/api/stripe/webhook","/api/username","/api/wakatime/callback","/dashboard/export",...cronRoutes];
async function discover(dir="app"){const found=[];for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())found.push(...await discover(path));else if(/^(page|route)\.tsx?$/.test(entry.name))found.push("/"+path.replaceAll("\\","/").replace(/^app\/?/,"").replace(/\/?(page|route)\.tsx?$/,""))}return found}
export async function verifyRouteInventory(){const actual=(await discover()).sort(),declared=[...workspaceRoutes,...publicRoutes,...apiRoutes].sort();assert.deepEqual(actual,declared,"New or removed app entry point: update route test matrix.");return actual.length}
export async function guestMatrix(origin){await auditAssets();const count=await verifyRouteInventory(),results=[];const get=(path,init={})=>fetch(origin+path,{redirect:"manual",...init});async function check(path,status,init){const r=await get(path,init);results.push({path,method:init?.method??"GET",status:r.status,expected:status});assert.ok((Array.isArray(status)?status:[status]).includes(r.status),path+" expected "+status+" got "+r.status);return r}
 try{
  for(const route of workspaceRoutes){const path=route.replace("[id]","00000000-0000-4000-8000-000000000000");const r=await check(path,[302,303,307,308]);assert.ok(/\/login|\/dashboard/.test(r.headers.get("location")??""),path+" did not redirect to login or protected workspace")}
  for(const path of ["/","/login","/status","/explore","/features","/showcase","/showcase/demo","/buildit-smoke-user","/buildit-smoke-user/resume","/buildit-smoke-user/report","/buildit-smoke-user/card","/api/health","/api/status","/privacy","/cookies","/terms","/robots.txt","/sitemap.xml","/marketing-sitemap.xml","/rss.xml","/llms.txt","/brand.svg","/social-card.png","/media/buildit-walkthrough.mp4","/media/buildit-walkthrough-poster.webp","/google4c8d5f6513525d5c.html","/BingSiteAuth.xml","/manifest.webmanifest","/favicon.ico","/apple-touch-icon.png"])await check(path,200);
  for(const path of ["/domain-view","/buildit-smoke-private","/buildit-smoke-private/resume","/buildit-smoke-private/report","/buildit-smoke-private/card","/buildit-smoke-private/media/avatar","/buildit-smoke-user/media/nonexistent"])await check(path,404);
  for(const path of [...cronRoutes,"/api/contests/calendar","/api/username?name=smoke","/dashboard/export"])await check(path,401);
  for(const path of cronRoutes)await check(path,401,{headers:{Authorization:"Bearer invalid"}});for(const path of cronRoutes){const r=await check(path,200,{headers:{Authorization:"Bearer ci-only-scheduler-test-secret-1234567890"}});const data=await r.json();assert.equal(data.attempted,0,path+" unexpectedly attempted external refresh");assert.equal(data.completed,0,path+" unexpected completion")}
  for(const path of ["/api/linkedin/callback","/api/wakatime/callback","/api/gitlab/callback","/api/github-app/callback"])await check(path,503);
  await check("/api/stripe/webhook",503,{method:"POST",body:"{}"});
  await check("/api/github/webhook",404,{method:"POST",body:"{}"});
  const providers=await (await check("/api/auth/providers",200)).json();assert.ok(!("local-demo" in providers),"Demo authentication exposed by production build");
  await check("/api/auth/session",200);await check("/api/auth/csrf",200);
  const metrics={method:"POST",headers:{"Content-Type":"application/json","Sec-Fetch-Site":"same-origin"}};
  await check("/api/metrics",415,{method:"POST",headers:{"Content-Type":"application/json-invalid","Sec-Fetch-Site":"same-origin"},body:"{}"});
  await check("/api/metrics",403,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
  for(const body of ["{",JSON.stringify({username:"admin",kind:"profile_view"}),JSON.stringify({username:"buildit-smoke-user",kind:"fake"}),JSON.stringify({username:"buildit-smoke-user",kind:"profile_view",extra:true})])await check("/api/metrics",400,{...metrics,body});
  await check("/api/metrics",413,{...metrics,body:"x".repeat(257)});
  await check("/api/metrics",204,{...metrics,body:JSON.stringify({username:"buildit-smoke-user",kind:"profile_view"})});
  for(const path of ["/api/metrics","/api/stripe/webhook","/api/github/webhook"])await check(path,405);
 }finally{await mkdir("demo-browser-artifacts",{recursive:true});await writeFile("demo-browser-artifacts/http-route-matrix.json",JSON.stringify({declaredRoutes:count,results},null,2))}
}

