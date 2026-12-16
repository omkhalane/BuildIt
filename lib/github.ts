import {fetchWithoutRedirect} from "./provider-http";
import {boundedText} from "./bounded-body";
import {demoEnabled} from "./demo-mode";
import {z} from "zod";import {type Project,type Portfolio} from "./portfolio";
import {GithubImportError,normalizeRepository,repositoryEntries} from "./github-import-data";
const profileSchema=z.object({id:z.number(),login:z.string().regex(/^[a-zA-Z0-9-]{1,39}$/),name:z.string().nullable().optional(),bio:z.string().nullable().optional(),location:z.string().nullable().optional()});
export type GithubProfile=z.infer<typeof profileSchema>;
export function fillGithubProfile(p:Portfolio,profile:GithubProfile):Portfolio{if(p.githubLogin.toLowerCase()!==profile.login.toLowerCase())return p;return {...p,name:p.name===p.githubLogin?(profile.name?.trim().slice(0,100)||p.name):p.name,bio:p.bio||(profile.bio??"").trim().slice(0,3000),location:p.location||(profile.location??"").trim().slice(0,160)}}
export async function publicGithubProfile(accountId:string,token?:string,loginHint?:string):Promise<GithubProfile>{
 if(!/^\d{1,20}$/.test(accountId))throw new GithubFetchError("Invalid GitHub identity","GITHUB_IDENTITY");
 let raw:unknown;
 try{raw=await githubPublicJson("https://api.github.com/user/"+accountId,token)}catch(error){
  if(!(error instanceof GithubFetchError)||error.code!=="GITHUB_NOT_FOUND"||!loginHint||!/^[a-zA-Z0-9-]{1,39}$/.test(loginHint))throw error;
  raw=await githubPublicJson("https://api.github.com/users/"+encodeURIComponent(loginHint),token);
 }
 const user=parseGithub(profileSchema,raw,"GITHUB_PROFILE_SCHEMA");
 if(String(user.id)!==accountId)throw new GithubFetchError("Identity mismatch","GITHUB_IDENTITY");
 return user;
}
export class GithubFetchError extends GithubImportError{constructor(message:string,code="GITHUB_REQUEST"){super(code,message);this.name="GithubFetchError"}}
export async function githubJson(url:string,token=process.env.GITHUB_PUBLIC_API_TOKEN){if(demoEnabled())throw new Error("Live GitHub requests are disabled in local demo mode");const target=new URL(url);if(target.origin!=="https://api.github.com"||target.username||target.password||target.hash)throw new Error("Invalid GitHub API URL");let response:Response;try{response=await fetchWithoutRedirect(target.toString(),{headers:{Accept:"application/vnd.github+json","User-Agent":"BuildIt","X-GitHub-Api-Version":"2022-11-28",...(token?{Authorization:"Bearer "+token}:{})},cache:"no-store",signal:AbortSignal.timeout(8000)});}catch{throw new GithubFetchError("Could not reach the GitHub API. Retry shortly; the operator should check GitHub request connectivity.","GITHUB_NETWORK")}if(response.status===401)throw new GithubFetchError("GitHub API authorization is invalid or expired. Sign out and sign in again, or contact the operator if the problem persists.","GITHUB_AUTH");if(response.status===403||response.status===429){const reset=Number(response.headers.get("x-ratelimit-reset"));const limited=response.status===429||response.headers.get("x-ratelimit-remaining")==="0";const retry=limited&&Number.isFinite(reset)&&reset>Date.now()/1000&&reset<Date.now()/1000+86400?" Retry after "+new Date(reset*1000).toISOString()+".":" Try again later.";throw new GithubFetchError(limited?"GitHub API rate limit reached."+retry:"GitHub denied the request. Check the public API configuration or retry later.",limited?"GITHUB_RATE_LIMIT":"GITHUB_DENIED")}if(response.status===404)throw new GithubFetchError("GitHub public account or resource not found.","GITHUB_NOT_FOUND");if(!response.ok)throw new GithubFetchError("GitHub is temporarily unavailable ("+response.status+").","GITHUB_HTTP_"+response.status);try{return JSON.parse(await boundedText(response,4*1024*1024)) as unknown}catch(error){if(error instanceof Error&&error.message==="Body too large")throw new GithubFetchError("GitHub response Body too large. Browse individual repository pages instead.","GITHUB_BODY_LIMIT");throw new GithubFetchError("GitHub returned an unreadable response. Existing projects are unchanged.","GITHUB_RESPONSE")}}
// These callers access explicitly public endpoints only. An expired session credential must not prevent public imports.
export async function githubPublicJson(url:string,sessionToken?:string){const target=new URL(url);if(target.origin!=="https://api.github.com"||!/^\/(user\/\d+|users\/[a-zA-Z0-9-]+(?:\/repos)?)$/.test(target.pathname))throw new Error("Expected public GitHub endpoint");const operator=process.env.GITHUB_PUBLIC_API_TOKEN;const candidates=[...new Set([sessionToken,operator,""].filter((v):v is string=>typeof v==="string"))];for(let i=0;i<candidates.length;i++){try{return await githubJson(url,candidates[i])}catch(error){if(i===candidates.length-1||!(error instanceof GithubFetchError)||!["GITHUB_AUTH","GITHUB_DENIED"].includes(error.code))throw error}}throw new GithubFetchError("GitHub authorization unavailable.","GITHUB_AUTH")}
function parseGithub<T>(schema:z.ZodType<T>,value:unknown,code:string):T{const parsed=schema.safeParse(value);if(!parsed.success)throw new GithubFetchError("GitHub returned unexpected public data. Existing projects are unchanged; the operator should check the import logs.",code);return parsed.data}
// Public and GitHub App imports share exactly the same eligibility and normalization rules.
function normalizePage(raw:unknown,accountId:string,seen:Set<number>){
 const entries=repositoryEntries(raw),projects:Project[]=[];
 for(const item of entries){const project=normalizeRepository(item,accountId,seen);if(project)projects.push(project)}
 return {projects,count:entries.length};
}
export async function publicRepositories(accountId:string,token?:string,loginHint?:string):Promise<{login:string;projects:Project[];profile:GithubProfile}>{
 const user=await publicGithubProfile(accountId,token,loginHint);
 const projects:Project[]=[];const seen=new Set<number>();
 for(let page=1;page<=6;page++){
  const raw=await githubPublicJson("https://api.github.com/users/"+encodeURIComponent(user.login)+"/repos?per_page=100&type=owner&sort=full_name&direction=asc&page="+page,token);
  if(page===6){if(repositoryEntries(raw).length)throw new GithubFetchError("This account exceeds the current 500-repository import window. Use Browse and import individual repositories. Existing projects are unchanged.","GITHUB_CAPACITY");break}
  const normalized=normalizePage(raw,accountId,seen);projects.push(...normalized.projects);
  if(normalized.count<100)break;
 }
 return {login:user.login,projects,profile:user};
}
export async function publicRepositoryPage(accountId:string,page:number,token?:string,loginHint?:string){
 if(!Number.isSafeInteger(page)||page<1||page>10000)throw new GithubFetchError("Choose a valid repository page.","GITHUB_PAGE");
 const profile=await publicGithubProfile(accountId,token,loginHint);
 const raw=await githubPublicJson("https://api.github.com/users/"+encodeURIComponent(profile.login)+"/repos?per_page=100&type=owner&sort=full_name&direction=asc&page="+page,token);
 const result=normalizePage(raw,accountId,new Set<number>());
 return {projects:result.projects,profile,hasNext:result.count===100};
}
