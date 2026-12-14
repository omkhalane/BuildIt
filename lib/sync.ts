import {fillGithubProfile,publicRepositories,GithubFetchError,type GithubProfile} from "./github";
import {db} from "./db";
import {mergeProjects,portfolioSchema,type Project} from "./portfolio";
import {safeServiceLog} from "./service-log";
export type GithubImportResult={ok:boolean;message:string;count?:number};
export async function reserveGithubImport(id:string){const [row]=await db()`UPDATE portfolios SET last_synced_at=date_trunc('milliseconds',now()),github_import_status='running' WHERE github_id=${id} AND suspended_at IS NULL AND (last_synced_at IS NULL OR last_synced_at<now()-interval '2 minutes') RETURNING last_synced_at`;return row?.last_synced_at?new Date(row.last_synced_at).toISOString():null}
export async function applyGithubSync(id:string,login:string,projects:Project[],scheduled=false,profile?:GithubProfile,attempt?:string){return db().begin(async tx=>{
 const [row]=await tx`SELECT draft,published,auto_sync,suspended_at,last_synced_at FROM portfolios WHERE github_id=${id} FOR UPDATE`;
 if(!row||row.suspended_at||(scheduled&&!row.auto_sync)||(attempt&&new Date(row.last_synced_at).toISOString()!==attempt))return false;
 const draft=portfolioSchema.parse(row.draft);
 const manual=draft.projects.filter(x=>x.source==="manual").length;
 if(manual+projects.length>500)throw new GithubFetchError("Your combined project collection exceeds 500. Remove some manual projects before importing; no saved work has been changed.");
 const next=portfolioSchema.parse({...profile&&!scheduled?fillGithubProfile({...draft,githubLogin:login},profile):draft,githubLogin:login,projects:mergeProjects(draft.projects,projects)});
 const prior=portfolioSchema.safeParse(row.published),allowed=new Set(projects.map(p=>p.id));
 // Remove no-longer-public repositories from a valid publication; never overwrite an unreadable publication.
 if(row.published!==null&&!prior.success)throw new Error("Invalid published snapshot");
 const published=prior.success?{...prior.data,githubLogin:login,projects:prior.data.projects.filter(p=>p.source!=="github"||allowed.has(p.id))}:null;
 await tx`UPDATE portfolios SET draft=${JSON.stringify(next)}::text::jsonb,published=${published===null?null:JSON.stringify(published)}::text::jsonb,updated_at=now(),github_imported_at=now(),github_import_status='success' WHERE github_id=${id}`;
 return true;
})}
export async function runGithubImport(id:string,attempt:string,scheduled=false,fill=false):Promise<GithubImportResult>{
 try{const result=await publicRepositories(id);const applied=await applyGithubSync(id,result.login,result.projects,scheduled,fill?result.profile:undefined,attempt);
 if(!applied){await db()`UPDATE portfolios SET github_import_status='error' WHERE github_id=${id} AND last_synced_at=${attempt}::timestamptz`;return {ok:false,message:"Import canceled because the account or refresh settings changed. Your draft is unchanged."}}
 return {ok:true,count:result.projects.length,message:result.projects.length===0?"GitHub returned no eligible public, owned, non-fork repositories. You can add projects manually or continue.":result.projects.length+" public repositories imported. Select the work you want to publish."};
 }catch(error){safeServiceLog("github-import",error);try{await db()`UPDATE portfolios SET github_import_status='error' WHERE github_id=${id} AND last_synced_at=${attempt}::timestamptz`}catch(e){safeServiceLog("github-import-status",e)}
 return {ok:false,message:error instanceof GithubFetchError?error.message:"GitHub import could not complete. Your previous draft is preserved. Try again later."}}
}
