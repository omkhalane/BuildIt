import {db} from "./db";
import {mergeProjects,portfolioSchema,type Portfolio,type Project} from "./portfolio";
import {GithubImportError} from "./github-import-data";

/** An additive import never removes an unrelated project or modifies published data. */
export function selectedGithubDraft(draft:Portfolio,login:string,incoming:Project[]):Portfolio{
 const ids=new Set(draft.projects.map(p=>p.id));
 const unique=new Map<string,Project>();
 for(const p of incoming){
  if(p.source!=="github")throw new GithubImportError("GITHUB_PROJECT_SCHEMA","Expected a GitHub repository.");
  unique.set(p.id,{...p,visible:false});
 }
 const manualIds=new Set(draft.projects.filter(p=>p.source!=="github").map(p=>p.id));
 if([...unique.keys()].some(id=>manualIds.has(id)))throw new GithubImportError("GITHUB_PROJECT_CONFLICT","A repository conflicts with an existing manual project.");
 if(draft.projects.length+[...unique.keys()].filter(id=>!ids.has(id)).length>500)throw new GithubImportError("GITHUB_CAPACITY","Your draft has reached its 500-project capacity.");
 const updated=new Map(mergeProjects(draft.projects,[...unique.values()]).filter(p=>p.source==="github"&&unique.has(p.id)).map(p=>[p.id,p]));
 const projects=[...draft.projects.map(p=>p.source==="github"?(updated.get(p.id)??p):p),...[...unique.values()].filter(p=>!ids.has(p.id)).map(p=>updated.get(p.id)??p)];
 return portfolioSchema.parse({...draft,githubLogin:login,projects});
}
export async function saveSelectedGithubProjects(owner:string,generation:string,login:string,incoming:Project[],appStateHash?:string){
 return db().begin(async tx=>{
  const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${generation} FOR UPDATE`;
  if(!session)return false;
  const [row]=await tx`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${owner} AND suspended_at IS NULL FOR UPDATE`;
  if(!row)return false;
  if(appStateHash){
   const [state]=await tx`DELETE FROM github_app_oauth_states WHERE github_id=${owner} AND state_hash=${appStateHash} AND session_generation::text=${generation} AND consumed_at IS NOT NULL AND expires_at>now() RETURNING github_id`;
   if(!state)return false;
  }
  const next=selectedGithubDraft(portfolioSchema.parse(row.draft),login,incoming);
  if(appStateHash)await tx`UPDATE portfolios SET draft=${JSON.stringify(next)}::text::jsonb,updated_at=now(),github_app_import_status='success',github_app_error_code=NULL,github_app_imported_count=${new Set(incoming.map(p=>p.id)).size} WHERE github_id=${owner}`;
  else await tx`UPDATE portfolios SET draft=${JSON.stringify(next)}::text::jsonb,updated_at=now() WHERE github_id=${owner}`;
  return true;
 });
}

