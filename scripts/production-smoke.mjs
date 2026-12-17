import {canonicalOrigin} from "../cloudflare/policy.mjs";
import {workspaceRoutes,cronRoutes} from "./route-matrix.mjs";
import {pathToFileURL} from "node:url";
import {readFileSync} from "node:fs";
const verificationFiles=["google4c8d5f6513525d5c.html","BingSiteAuth.xml"];

const publicChecks=[
 ["/",200,"text/html",'id="buildit-v4"'],["/login",200,"text/html","Continue with GitHub"],["/explore",200,"text/html","Explore developers"],
 ["/features",200,"text/html","A personal website for the work you do."],["/showcase",200,"text/html","Walkthrough transcript"],["/marketing-sitemap.xml",200,"application/xml","<video:video>"],["/media/buildit-walkthrough.mp4",200,"video/mp4"],["/media/buildit-walkthrough-poster.webp",200,"image/webp"],["/showcase/demo",200,"text/html","Fictional example"],["/privacy",200,"text/html"],["/cookies",200,"text/html"],["/terms",200,"text/html"],
 ["/robots.txt",200,"text/plain","Sitemap: "+canonicalOrigin+"/sitemap.xml"],["/sitemap.xml",200,"application/xml","<urlset"],["/rss.xml",200,"application/rss+xml","<rss"],["/llms.txt",200,"text/plain"],
 ["/brand.svg",200,"image/svg+xml"],["/brand.webp",200,"image/webp"],["/social-card.png",200,"image/png"],["/api/health",200,"application/json"]
];
// Next.js streams RSC payloads and fallback component strings in script elements.
 // Inspect server-rendered markup, not serialized script data or comments.
function renderedMarkup(html){return html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,"").replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,"").replace(/<!--[\s\S]*?-->/g,"")}
export async function productionChecks({expectedRelease,fetcher=fetch,log=console.log,full=false}={}){
 const results=[];
 const checks=[...publicChecks,...(expectedRelease?verificationFiles.map(name=>["/"+name,200,name.endsWith(".html")?"text/html":"application/xml",readFileSync(new URL("../verification/"+name,import.meta.url),"utf8")]):[]),...(expectedRelease?[["/manifest.webmanifest",200],["/favicon.ico",200],["/apple-touch-icon.png",200,"image/png"]]:[]),...(full?[...workspaceRoutes.map(route=>[route.replace("[id]","00000000-0000-4000-8000-000000000000"),[302,303,307,308]]),...cronRoutes.map(path=>[path,401]),["/api/username?name=diagnostic",401],["/dashboard/export",401],["/api/contests/calendar",401],["/api/auth/providers",200,"application/json"],["/api/auth/session",200,"application/json"],["/api/auth/csrf",200,"application/json"]]:[])];
 for(const [path,status,mime,marker] of checks){
  let actual=0,ok=false,detail="unreachable";const start=performance.now();
  try{const response=await fetcher(canonicalOrigin+path,{redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(20000)});actual=response.status;
   ok=(Array.isArray(status)?status:[status]).includes(actual)&&(!mime||response.headers.get("content-type")?.startsWith(mime));
   detail=ok?"ok":"unexpected response";
   if(Array.isArray(status)&&ok){const target=new URL(response.headers.get("location")??"/",canonicalOrigin);ok=target.origin===canonicalOrigin&&["/login","/dashboard"].includes(target.pathname);if(!ok)detail="unexpected redirect"}
   if(path==="/api/health"&&ok){const body=await response.json();ok=body.status==="ok"&&(!expectedRelease||response.headers.get("x-buildit-release")===expectedRelease);if(!ok)detail="health or release mismatch"}
   else if(marker&&ok){const raw=await response.text();const body=mime==="text/html"?renderedMarkup(raw):raw;const hasMarker=(verificationFiles.includes(path.slice(1))?raw===marker:path==="/sitemap.xml"?(body.includes("<urlset")||body.includes("<sitemapindex")):body.includes(marker))||(path==="/"&&!expectedRelease&&body.includes("Your work."));const errorRendered=mime==="text/html"&&/This (workspace page|service) is temporarily unavailable/.test(body.replace(/<[^>]*>/g," "));ok=hasMarker&&!errorRendered;if(!ok)detail=errorRendered?"visible service error rendered":"page marker missing"}
   else await response.body?.cancel();
  }catch{ok=false;detail="request or response failed"}
  const ms=Math.round(performance.now()-start);results.push({path,status:actual,ok,ms,detail});log((ok?"PASS":"FAIL")+" "+actual+" "+path+" ("+ms+"ms)"+(ok?"":" — "+detail));
 }
 log(results.filter(r=>r.ok).length+"/"+results.length+" read-only production checks passed.");
 if(results.some(r=>!r.ok))throw new Error("Production diagnostics failed. No credentials or response bodies were printed.");
 return results;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)try{await productionChecks({full:true})}catch(error){console.error(error.message);process.exitCode=1}

