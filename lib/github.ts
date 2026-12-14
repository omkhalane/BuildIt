import {boundedText} from "./bounded-body";
import {demoEnabled} from "./demo-mode";
import {z} from "zod";import {projectSchema,type Project,type Portfolio} from "./portfolio";
const profileSchema=z.object({id:z.number(),login:z.string().regex(/^[a-zA-Z0-9-]{1,39}$/),name:z.string().nullable().optional(),bio:z.string().nullable().optional(),location:z.string().nullable().optional()});
export type GithubProfile=z.infer<typeof profileSchema>;
export function fillGithubProfile(p:Portfolio,profile:GithubProfile):Portfolio{if(p.githubLogin.toLowerCase()!==profile.login.toLowerCase())return p;return {...p,name:p.name===p.githubLogin?(profile.name?.trim().slice(0,100)||p.name):p.name,bio:p.bio||(profile.bio??"").trim().slice(0,3000),location:p.location||(profile.location??"").trim().slice(0,160)}}
export async function publicGithubProfile(accountId:string,signal?:AbortSignal):Promise<GithubProfile>{if(!/^\d{1,20}$/.test(accountId))throw new Error("Invalid GitHub identity");const user=profileSchema.parse(await githubJson("https://api.github.com/user/"+accountId,signal));if(String(user.id)!==accountId)throw new Error("Identity mismatch");return user}
const repoSchema=z.object({id:z.number(),name:z.string(),description:z.string().nullable(),html_url:z.string().url(),language:z.string().nullable(),stargazers_count:z.number(),private:z.boolean(),fork:z.boolean(),owner:z.object({id:z.number()})});
export class GithubFetchError extends Error{}
export async function githubJson(url:string,signal?:AbortSignal){if(demoEnabled())throw new Error("Live GitHub requests are disabled in local demo mode");const target=new URL(url);if(target.origin!=="https://api.github.com"||target.username||target.password||target.hash)throw new Error("Invalid GitHub API URL");let response:Response;try{response=await fetch(target.toString(),{headers:{Accept:"application/vnd.github+json","User-Agent":"Buildit",...(process.env.GITHUB_PUBLIC_API_TOKEN?{Authorization:"Bearer "+process.env.GITHUB_PUBLIC_API_TOKEN}:{})},cache:"no-store",redirect:"error",signal:signal?AbortSignal.any([signal,AbortSignal.timeout(8000)]):AbortSignal.timeout(8000)});}catch{throw new GithubFetchError("GitHub did not respond in time or the connection failed. Your saved projects are unchanged. Retry later.")}if(response.status===401)throw new GithubFetchError("The configured GitHub API token is invalid or expired. Contact the operator.");if(response.status===403||response.status===429)throw new GithubFetchError("GitHub denied the request or its API limit was reached. Try again later.");if(response.status===404)throw new GithubFetchError("GitHub public account or resource not found.");if(!response.ok)throw new GithubFetchError("GitHub is temporarily unavailable ("+response.status+").");return JSON.parse(await boundedText(response,4*1024*1024)) as unknown}
export async function publicRepositories(accountId:string):Promise<{login:string;projects:Project[];profile:GithubProfile}>{
 const signal=AbortSignal.timeout(25000),user=await publicGithubProfile(accountId,signal),projects:Project[]=[],seen=new Set<number>();
 const endpoint="https://api.github.com/users/"+encodeURIComponent(user.login)+"/repos?per_page=100&type=owner&sort=full_name&direction=asc&page=";
 for(let page=1;page<=6;page++){
  const repos=z.array(repoSchema).max(100).parse(await githubJson(endpoint+page,signal));
  if(page===6){if(repos.length)throw new GithubFetchError("This account exceeds the current 500-repository import window. Existing projects are unchanged.");break}
  for(const r of repos){
   if(seen.has(r.id))throw new GithubFetchError("GitHub repository results changed during pagination. Retry to avoid replacing saved work with incomplete data.");
   seen.add(r.id);
   if(r.private||r.fork||String(r.owner.id)!==accountId)continue;
   const url=new URL(r.html_url);if(url.origin!=="https://github.com"||url.username||url.password||url.search||url.hash||url.pathname.toLowerCase()!==("/"+user.login+"/"+r.name).toLowerCase())throw new GithubFetchError("GitHub returned an unexpected repository URL. Your existing projects are unchanged.");
   projects.push(projectSchema.parse({id:String(r.id),name:r.name,description:(r.description??"").slice(0,2000),url:r.html_url,language:r.language??"",stars:r.stargazers_count,source:"github",visible:false}));
  }
  if(repos.length<100)break;
 }
 return {login:user.login,projects,profile:user};
}
