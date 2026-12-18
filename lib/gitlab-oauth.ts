import {publicGitlabRepositories} from "./gitlab-projects";
import {fetchWithoutRedirect} from "./provider-http";
import {createHash} from "node:crypto";import {z} from "zod";import {boundedText} from "./bounded-body";import {demoEnabled} from "./demo-mode";import {externalSchema} from "./portfolio";
export function gitlabConfig(){if(demoEnabled())return null;try{const id=process.env.GITLAB_CLIENT_ID,secret=process.env.GITLAB_CLIENT_SECRET,u=new URL(process.env.APP_URL??"");if(!id||u.username||u.password||u.pathname!=="/"||u.search||u.hash||!(u.protocol==="https:"||(u.protocol==="http:"&&u.hostname==="localhost")))return null;return {id,secret,origin:u.origin,callback:u.origin+"/api/gitlab/callback"}}catch{return null}}
type Config=NonNullable<ReturnType<typeof gitlabConfig>>;
export function gitlabAuthorize(c:Config,state:string,verifier:string){const u=new URL("https://gitlab.com/oauth/authorize");u.search=new URLSearchParams({response_type:"code",client_id:c.id,redirect_uri:c.callback,state,scope:"read_api",code_challenge:createHash("sha256").update(verifier).digest("base64url"),code_challenge_method:"S256"}).toString();return u.toString()}
async function json(r:Response){if(!r.ok)throw Error("GitLab request failed");return JSON.parse(await boundedText(r,2*1024*1024)) as unknown}
export async function gitlabOAuthImport(c:Config,code:string,verifier:string){
 if(demoEnabled())throw Error("OAuth disabled in demo");
 const token=z.object({access_token:z.string().min(1).max(8000)}).parse(await json(await fetchWithoutRedirect("https://gitlab.com/oauth/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json"},body:new URLSearchParams({grant_type:"authorization_code",code,client_id:c.id,...(c.secret?{client_secret:c.secret}:{}),redirect_uri:c.callback,code_verifier:verifier}),cache:"no-store",signal:AbortSignal.timeout(10000)}))).access_token;
 const get=(path:string)=>fetchWithoutRedirect("https://gitlab.com/api/v4/"+path,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(10000)});
 try{const user=z.object({id:z.number().int().positive(),username:z.string().regex(/^[A-Za-z0-9_.-]{1,60}$/)}).parse(await json(await get("user")));
 const projects=[];let projectsComplete=false;
 for(let page=1;page<=5;page++){const raw=await json(await get("users/"+user.id+"/projects?visibility=public&per_page=100&page="+page));if(!Array.isArray(raw))throw Error("Invalid GitLab project response");projects.push(...publicGitlabRepositories(raw));if(raw.length<100){projectsComplete=true;break;}}
 const snapshot=externalSchema.shape.gitlab.parse({handle:user.username,accountKey:"id:"+user.id,syncedAt:new Date().toISOString(),projects:projects.slice(0,500),projectsComplete});if(!snapshot)throw Error("No GitLab data");return snapshot;
 }finally{try{await fetchWithoutRedirect("https://gitlab.com/oauth/revoke",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:c.id,...(c.secret?{client_secret:c.secret}:{}),token}),cache:"no-store",signal:AbortSignal.timeout(5000)})}catch{/* token never persisted; user can revoke in GitLab */}}
}

