import {db} from "./db";
import {portfolioSchema} from "./portfolio";
import {enrichGithubProjects,sourceRepoName} from "./github-rich";
import {fetchWebsitePreview} from "./github-preview";
import {safeServiceLog} from "./service-log";
import {GithubImportError} from "./github-import-data";
/** Bounded enrichment, separate from core import; failed metadata never removes projects. */
export async function refreshGithubDetails(owner:string,generation?:string,projectId?:string){
 const [row]=await db()`UPDATE portfolios SET github_details_attempt_at=now() WHERE github_id=${owner} AND suspended_at IS NULL AND (github_details_attempt_at IS NULL OR github_details_attempt_at<now()-interval '30 seconds') RETURNING buildit_read_draft(portfolios) AS draft`;
 if(!row)throw new GithubImportError("GITHUB_DETAILS_WAIT","Wait 30 seconds before refreshing details.");
 const draft=portfolioSchema.parse(row.draft);
 const candidates=draft.projects.filter(p=>sourceRepoName(p,draft.githubLogin)&&(!projectId||p.id===projectId)).sort((a,b)=>(a.github?.detailedAt??"").localeCompare(b.github?.detailedAt??"")).slice(0,10);
 if(!candidates.length)return {updated:0,remaining:0};
 const data=await enrichGithubProjects(owner,draft.githubLogin,candidates);
 if(!data.length)throw new GithubImportError("GITHUB_DETAILS_EMPTY","No eligible repository metadata was returned.");
 // Fetch at most two managed-host previews per batch. No custom-domain SSRF or credentials.
 for(const r of data.filter(x=>x.github.homepage&&!x.github.websiteImage).slice(0,2)){
  try{const preview=await fetchWebsitePreview(r.github.homepage!);if(preview)r.github.websiteImage=preview}catch(error){safeServiceLog("github-website-preview",error)}
 }
 const original=new Map(candidates.map(p=>[p.id,sourceRepoName(p,draft.githubLogin)]));
 const updated=await db().begin(async tx=>{
  if(generation){const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${generation} FOR UPDATE`;if(!session)return 0}
  const [current]=await tx`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${owner} AND suspended_at IS NULL FOR UPDATE`;if(!current)return 0;
  const p=portfolioSchema.parse(current.draft);if(p.githubLogin.toLowerCase()!==draft.githubLogin.toLowerCase())return 0;
  const map=new Map(data.map(x=>[x.id,x]));let count=0;
  const projects=p.projects.map(project=>{const item=map.get(project.id);if(!item||sourceRepoName(project,p.githubLogin)!==original.get(project.id))return project;count++;return {...project,stars:item.stars,github:item.github}});
  if(count)await tx`UPDATE portfolios SET draft=${JSON.stringify(portfolioSchema.parse({...p,projects}))}::text::jsonb,updated_at=now() WHERE github_id=${owner}`;
  return count;
 });
 return {updated,remaining:Math.max(0,draft.projects.filter(p=>p.source==="github"&&!p.github?.detailedAt).length-candidates.filter(p=>!p.github?.detailedAt&&data.some(d=>d.id===p.id)).length)};
}
export async function enrichAfterImport(owner:string,generation?:string){
 // Core import is already committed; enrichment cannot change its success outcome.
 if(process.env.BUILDIT_CLOUDFLARE!=="1"||!process.env.GITHUB_PUBLIC_API_TOKEN)return;
 try{await refreshGithubDetails(owner,generation)}catch(error){safeServiceLog("github-details",error)}
}
