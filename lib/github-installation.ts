import {createPrivateKey,sign} from "node:crypto";
import {z} from "zod";
import {fetchWithoutRedirect} from "./provider-http";
import {boundedText} from "./bounded-body";
import {demoEnabled} from "./demo-mode";
import {projectSchema,mergeProjects,type Project} from "./portfolio";
const numeric=/^\d{1,20}$/;
export function githubInstallationConfig(){
 if(process.env.GITHUB_APP_INSTALLATION_IMPORT_ENABLED!=="true")return null;
 const id=process.env.GITHUB_APP_ID??"",slug=process.env.GITHUB_APP_SLUG??"",key=process.env.GITHUB_APP_PRIVATE_KEY_BASE64??"";
 return numeric.test(id)&&/^[a-z0-9-]{1,80}$/.test(slug)&&key.length>100&&key.length<24000?{id,slug,key}:null;
}
type Config=NonNullable<ReturnType<typeof githubInstallationConfig>>;
export function appJwt(config:Config,now=Math.floor(Date.now()/1000)){
 const key=createPrivateKey(Buffer.from(config.key,"base64").toString("utf8"));
 if(key.asymmetricKeyType!=="rsa")throw Error("Expected RSA app key");
 const enc=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString("base64url");
 const body=enc({alg:"RS256",typ:"JWT"})+"."+enc({iat:now-60,exp:now+540,iss:config.id});
 return body+"."+sign("RSA-SHA256",Buffer.from(body),key).toString("base64url");
}
async function call(path:string,token:string,body?:unknown){
 const r=await fetchWithoutRedirect("https://api.github.com"+path,{method:body?"POST":"GET",headers:{Accept:"application/vnd.github+json","User-Agent":"BuildIt","X-GitHub-Api-Version":"2022-11-28",Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:"no-store",signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error("GitHub App request unsuccessful");
 return JSON.parse(await boundedText(r,4*1024*1024)) as unknown;
}
const safeId=z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const installation=z.object({id:safeId,app_id:safeId,account:z.object({id:safeId,type:z.literal("User")}),suspended_at:z.string().nullable()});
const access=z.object({token:z.string().min(1).max(4096),expires_at:z.string(),permissions:z.record(z.string(),z.string())});
const repo=z.object({id:safeId,name:z.string(),description:z.string().nullable(),html_url:z.string().url(),language:z.string().nullable(),stargazers_count:z.number().int().nonnegative(),private:z.boolean(),fork:z.boolean(),owner:z.object({id:safeId})});
export async function installedPublicProjects(owner:string,login:string,config=githubInstallationConfig()):Promise<Project[]>{
 if(demoEnabled()||!config||!numeric.test(owner)||! /^[A-Za-z0-9-]{1,39}$/.test(login))throw Error("GitHub App unavailable");
 const jwt=appJwt(config);
 const i=installation.parse(await call("/users/"+encodeURIComponent(login)+"/installation",jwt));
 if(String(i.account.id)!==owner||String(i.app_id)!==config.id||i.suspended_at!==null)throw Error("Installation identity mismatch");
 const credential=access.parse(await call("/app/installations/"+i.id+"/access_tokens",jwt,{permissions:{metadata:"read"}}));
 if(credential.permissions.metadata!=="read"||Object.entries(credential.permissions).some(([k,v])=>k!=="metadata"||v!=="read")||!(Date.parse(credential.expires_at)>Date.now()))throw Error("Unexpected installation permission");
 const out:Project[]=[],seen=new Set<number>();
 for(let page=1;page<=5;page++){
  const data=z.object({total_count:z.number().int().nonnegative(),repositories:z.array(repo).max(100)}).parse(await call("/installation/repositories?per_page=100&page="+page,credential.token));
  if(data.total_count>500)throw Error("Installation exceeds bounded import window");
  for(const r of data.repositories){
   if(r.private||r.fork||String(r.owner.id)!==owner||seen.has(r.id))continue;
   const url=new URL(r.html_url);if(url.origin!=="https://github.com"||url.username||url.password)continue;
   seen.add(r.id);out.push(projectSchema.parse({id:String(r.id),name:r.name,description:(r.description??"").slice(0,2000),url:r.html_url,language:r.language??"",stars:r.stargazers_count,source:"github",visible:false}));
  }
  if(data.repositories.length<100||page*100>=data.total_count)break;
 }
 return out;
}
// Installation scope may be incomplete: never remove unselected repos or overwrite manual ones.
export function mergeInstalledProjects(old:Project[],incoming:Project[]){
 const existing=new Map(old.map(p=>[p.id,p]));
 const allowed=incoming.filter(p=>!existing.has(p.id)||existing.get(p.id)?.source==="github");
 const fresh=allowed.filter(p=>!existing.has(p.id));
 if(old.length+fresh.length>500)throw Error("Project capacity exceeded");
 const merged=new Map(mergeProjects(old,allowed).filter(p=>p.source==="github").map(p=>[p.id,p]));
 const incomingIds=new Set(allowed.map(p=>p.id));
 return [...old.map(p=>incomingIds.has(p.id)?merged.get(p.id)??p:p),...fresh.map(p=>merged.get(p.id)??p)];
}

