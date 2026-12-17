import {fetchWithoutRedirect} from "./provider-http";
import {createHash} from "node:crypto";
import {z} from "zod";
import {boundedText} from "./bounded-body";
import {demoEnabled} from "./demo-mode";
import {githubJson} from "./github";
import {type Project} from "./portfolio";
import {GithubImportError,normalizeRepository,repositoryEntries} from "./github-import-data";

export function githubAppConfig(){
 if(demoEnabled()||process.env.GITHUB_APP_ENABLED!=="true")return null;
 const appId=process.env.GITHUB_APP_ID,clientId=process.env.GITHUB_APP_CLIENT_ID,secret=process.env.GITHUB_APP_CLIENT_SECRET,slug=process.env.GITHUB_APP_SLUG;
 try{const u=new URL(process.env.APP_URL??"");if(!appId||!/^\d{1,20}$/.test(appId)||!clientId||!secret||!slug||!/^[a-z0-9-]{1,100}$/.test(slug)||u.protocol!=="https:"||u.origin!==process.env.APP_URL)return null;
 return {appId,clientId,secret,slug,origin:u.origin,callback:u.origin+"/api/github-app/callback"}}catch{return null}
}
type Config=NonNullable<ReturnType<typeof githubAppConfig>>;
export function githubAppInstall(c:Config){return "https://github.com/apps/"+c.slug+"/installations/new"}
export function githubAppAuthorize(c:Config,state:string,verifier:string){const u=new URL("https://github.com/login/oauth/authorize");u.search=new URLSearchParams({client_id:c.clientId,redirect_uri:c.callback,state,code_challenge:createHash("sha256").update(verifier).digest("base64url"),code_challenge_method:"S256"}).toString();return u.toString()}
const identity=z.object({id:z.number().int().positive(),login:z.string().regex(/^[a-zA-Z0-9-]{1,39}$/)});
const installations=z.object({total_count:z.number().int().nonnegative(),installations:z.array(z.object({id:z.number().int().positive(),app_id:z.number().int().positive(),account:z.object({id:z.number().int().positive(),type:z.string()}).nullable(),suspended_at:z.string().nullable().optional()}))});
const repositories=z.object({total_count:z.number().int().nonnegative(),repositories:z.array(z.unknown())});
export class GithubAppError extends GithubImportError {constructor(code:string){super(code,code);this.name="GithubAppError"}}
export async function githubAppImport(c:Config,owner:string,code:string,verifier:string):Promise<{projects:Project[];login:string}>{
 if(!/^\d{1,20}$/.test(owner))throw new GithubAppError("APP_IDENTITY");
 const response=await fetchWithoutRedirect("https://github.com/login/oauth/access_token",{method:"POST",headers:{Accept:"application/json","Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:c.clientId,client_secret:c.secret,code,redirect_uri:c.callback,code_verifier:verifier}),cache:"no-store",signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new GithubAppError("APP_TOKEN_EXCHANGE");
 const raw=JSON.parse(await boundedText(response,64000));
 const providerError=z.object({error:z.string()}).safeParse(raw);
 if(providerError.success){const known:Record<string,string>={incorrect_client_credentials:"APP_CLIENT_CREDENTIALS",redirect_uri_mismatch:"APP_REDIRECT_URI",bad_verification_code:"APP_AUTH_CODE",unverified_user_email:"APP_EMAIL",incorrect_code_verifier:"APP_PKCE"};throw new GithubAppError(known[providerError.data.error]??"APP_TOKEN_EXCHANGE")}
 const parsed=z.object({access_token:z.string().min(1).max(8000)}).safeParse(raw);
 if(!parsed.success)throw new GithubAppError("APP_TOKEN_EXCHANGE");
 const token=parsed.data.access_token;
 const get=(path:string)=>githubJson("https://api.github.com/"+path,token);
 // Never persist OAuth access/refresh tokens. This flow imports a one-time public snapshot.
 const checkedIdentity=identity.safeParse(await get("user"));if(!checkedIdentity.success)throw new GithubAppError("APP_IDENTITY_SCHEMA");const user=checkedIdentity.data;
 if(String(user.id)!==owner)throw new GithubAppError("APP_IDENTITY");
 const checkedInstallations=installations.safeParse(await get("user/installations?per_page=100"));if(!checkedInstallations.success)throw new GithubAppError("APP_INSTALLATION_SCHEMA");const list=checkedInstallations.data;
 if(list.total_count>100||list.installations.length!==list.total_count)throw new GithubAppError("APP_INSTALLATION_LIMIT");
 const own=list.installations.filter(i=>String(i.app_id)===c.appId&&i.account!==null&&String(i.account.id)===owner&&i.account.type==="User"&&!i.suspended_at);
 if(own.length!==1)throw new GithubAppError("APP_INSTALL_REQUIRED");
 const projects:Project[]=[];const seen=new Set<number>();
 for(let page=1;page<=5;page++){
  const checked=repositories.safeParse(await get("user/installations/"+own[0].id+"/repositories?per_page=100&page="+page));if(!checked.success)throw new GithubAppError("APP_REPOSITORIES_SCHEMA");const result=checked.data;
  if(result.total_count>500)throw new GithubAppError("APP_REPOSITORY_LIMIT");
  for(const r of repositoryEntries(result.repositories)){const p=normalizeRepository(r,owner,seen);if(p)projects.push(p)}
  if(seen.size===result.total_count)return {projects,login:user.login};
  if(result.repositories.length<100)throw new GithubAppError("APP_REPOSITORY_CHANGED");
 }
 throw new GithubAppError("APP_REPOSITORY_LIMIT");
}
