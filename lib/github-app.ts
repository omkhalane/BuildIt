import {createHash} from "node:crypto";
import {z} from "zod";
import {boundedText} from "./bounded-body";
import {demoEnabled} from "./demo-mode";
import {githubJson} from "./github";
import {projectSchema,type Project} from "./portfolio";

export function githubAppConfig(){
 if(demoEnabled()||process.env.GITHUB_APP_ENABLED!=="true")return null;
 const appId=process.env.GITHUB_APP_ID,clientId=process.env.GITHUB_APP_CLIENT_ID,secret=process.env.GITHUB_APP_CLIENT_SECRET,slug=process.env.GITHUB_APP_SLUG;
 try{const u=new URL(process.env.APP_URL??"");if(!appId||!/^\d{1,20}$/.test(appId)||!clientId||!secret||!slug||!/^[a-z0-9-]{1,100}$/.test(slug)||u.protocol!=="https:"||u.origin!==process.env.APP_URL)return null;
 return {appId,clientId,secret,slug,origin:u.origin,callback:u.origin+"/api/github-app/callback"}}catch{return null}
}
type Config=NonNullable<ReturnType<typeof githubAppConfig>>;
export function githubAppInstall(c:Config){return "https://github.com/apps/"+c.slug+"/installations/new"}
export function githubAppAuthorize(c:Config,state:string,verifier:string){const u=new URL("https://github.com/login/oauth/authorize");u.search=new URLSearchParams({client_id:c.clientId,redirect_uri:c.callback,state,code_challenge:createHash("sha256").update(verifier).digest("base64url"),code_challenge_method:"S256",scope:"offline_access"}).toString();return u.toString()}
const identity=z.object({id:z.number().int().positive(),login:z.string().regex(/^[a-zA-Z0-9-]{1,39}$/)});
const installations=z.object({total_count:z.number().int().nonnegative(),installations:z.array(z.object({id:z.number().int().positive(),app_id:z.number().int().positive(),account:z.object({id:z.number().int().positive(),type:z.string()}),suspended_at:z.string().nullable().optional()}))});
const repository=z.object({id:z.number().int().positive(),name:z.string(),description:z.string().nullable(),html_url:z.string().url(),language:z.string().nullable(),stargazers_count:z.number().int().nonnegative(),private:z.boolean(),fork:z.boolean(),owner:z.object({id:z.number().int().positive()})});
const repositories=z.object({total_count:z.number().int().nonnegative(),repositories:z.array(repository)});
export class GithubAppError extends Error {constructor(public readonly code:string){super(code);this.name="GithubAppError"}}
export async function githubAppImport(c:Config,owner:string,code:string,verifier:string):Promise<{projects:Project[];login:string}>{
 if(!/^\d{1,20}$/.test(owner))throw new GithubAppError("APP_IDENTITY");
 const response=await fetch("https://github.com/login/oauth/access_token",{method:"POST",headers:{Accept:"application/json","Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:c.clientId,client_secret:c.secret,code,redirect_uri:c.callback,code_verifier:verifier}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new GithubAppError("APP_TOKEN_EXCHANGE");
 const parsed=z.object({access_token:z.string().min(1).max(8000)}).safeParse(JSON.parse(await boundedText(response,64000)));
 if(!parsed.success)throw new GithubAppError("APP_TOKEN_EXCHANGE");
 const token=parsed.data.access_token;
 const get=(path:string)=>githubJson("https://api.github.com/"+path,token);
 // Never persist OAuth access/refresh tokens. This flow imports a one-time public snapshot.
 const user=identity.parse(await get("user"));
 if(String(user.id)!==owner)throw new GithubAppError("APP_IDENTITY");
 const list=installations.parse(await get("user/installations?per_page=100"));
 if(list.total_count>100||list.installations.length!==list.total_count)throw new GithubAppError("APP_INSTALLATION_LIMIT");
 const own=list.installations.filter(i=>String(i.app_id)===c.appId&&String(i.account.id)===owner&&i.account.type==="User"&&!i.suspended_at);
 if(own.length!==1)throw new GithubAppError("APP_INSTALL_REQUIRED");
 const projects:Project[]=[];const seen=new Set<number>();
 for(let page=1;page<=5;page++){
  const result=repositories.parse(await get("user/installations/"+own[0].id+"/repositories?per_page=100&page="+page));
  if(result.total_count>500)throw new GithubAppError("APP_REPOSITORY_LIMIT");
  for(const r of result.repositories){if(seen.has(r.id))continue;seen.add(r.id);if(r.private||r.fork||String(r.owner.id)!==owner)continue;
   projects.push(projectSchema.parse({id:String(r.id),name:r.name,description:(r.description??"").slice(0,2000),url:r.html_url,language:r.language??"",stars:r.stargazers_count,source:"github",visible:false}));
  }
  if(seen.size===result.total_count)return {projects,login:user.login};
  if(result.repositories.length<100)throw new GithubAppError("APP_REPOSITORY_CHANGED");
 }
 throw new GithubAppError("APP_REPOSITORY_LIMIT");
}
