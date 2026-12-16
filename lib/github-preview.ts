import {fetchWithoutRedirect} from "./provider-http";
import {boundedText} from "./bounded-body";
import {managedPreviewHost,websitePreviewUrl,githubAchievementSchema} from "./github-rich-schema";
import {demoEnabled} from "./demo-mode";

function attrs(tag:string){const out:Record<string,string>=Object.create(null);for(const m of tag.matchAll(/\b([a-z][a-z0-9:_-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)){out[m[1].toLowerCase()]=m[2]??m[3]??m[4]}return out}
function decode(s:string){return s.replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">")}
export function extractWebsitePreview(html:string,homepage:string){
 const base=new URL(homepage);if(!managedPreviewHost(base))return null;
 const candidates:Record<string,string>=Object.create(null);
 const head=html.split(/<\/head\s*>/i)[0];
 for(const tag of head.matchAll(/<meta\b[^>]{0,4096}>/gi)){
  const a=attrs(tag[0]);const key=(a.property??a.name??"").toLowerCase();
  if(["og:image:secure_url","og:image","twitter:image"].includes(key)&&a.content&&!candidates[key])candidates[key]=decode(a.content);
 }
 for(const key of ["og:image:secure_url","og:image","twitter:image"]){
  if(!candidates[key])continue;
  try{const image=new URL(candidates[key],base);if(image.origin===base.origin&&websitePreviewUrl.safeParse(image.href).success)return image.href}catch{}
 }
 return null;
}
export async function fetchWebsitePreview(homepage:string){
 if(demoEnabled())return null;
 const u=new URL(homepage);if(!managedPreviewHost(u))return null;
 const r=await fetchWithoutRedirect(u,{headers:{Accept:"text/html","User-Agent":"BuildIt public preview importer"},cache:"no-store",signal:AbortSignal.timeout(5000)});
 if(!r.ok||!r.headers.get("content-type")?.toLowerCase().includes("text/html"))return null;
 return extractWebsitePreview(await boundedText(r,512*1024),homepage);
}
const achievementNames=githubAchievementSchema.shape.name.options;
/** Best effort public page extraction; no token or private profile access. */
export function extractPublicAchievements(html:string){
 const found=new Map<string,ReturnType<typeof githubAchievementSchema.parse>>();
 // Restrict to achievement-marked image elements, not README text or arbitrary images.
 for(const m of html.matchAll(/<img\b[^>]{0,4096}>/gi)){
  const a=attrs(m[0]);if(!a.src||!a.alt)continue;
  let url:URL;try{url=new URL(decode(a.src),"https://github.com")}catch{continue}
  if(url.protocol!=="https:"||url.hostname!=="github.githubassets.com"||!url.pathname.startsWith("/assets/"))continue;
  const label=decode(a.alt);if(!/^Achievement:\s*/i.test(label))continue;const alt=label.replace(/^Achievement:\s*/i,"").trim();
  const name=achievementNames.find(n=>n.toLowerCase()===alt.toLowerCase());
  if(name){const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,"-");if(!url.pathname.toLowerCase().includes(slug))continue;const tier=/(?:^|[-_/])(bronze|silver|gold)(?:[-_.\/]|$)/i.exec(url.pathname)?.[1];const parsed=githubAchievementSchema.safeParse({name,tier,source:"public-profile",image:url.href});if(parsed.success)found.set(name,parsed.data)}
 }
 return [...found.values()];
}
export async function fetchPublicAchievements(login:string){
 if(demoEnabled()||!/^[A-Za-z0-9-]{1,39}$/.test(login))throw new Error("Invalid public profile");
 const r=await fetchWithoutRedirect("https://github.com/"+login+"?tab=achievements",{headers:{Accept:"text/html","User-Agent":"BuildIt public achievements importer"},cache:"no-store",signal:AbortSignal.timeout(8000)});
 if(!r.ok||!r.headers.get("content-type")?.toLowerCase().includes("text/html"))throw new Error("Public achievements unavailable");
 const entries=extractPublicAchievements(await boundedText(r,2*1024*1024));
 if(!entries.length)throw new Error("No recognized public achievements; existing data preserved");
 return entries;
}
