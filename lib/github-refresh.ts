import {db} from "./db";
import {publicRepositories,GithubFetchError} from "./github";
import {applyGithubSync} from "./sync";
import {importErrorCode} from "./github-import-data";
import {enrichAfterImport} from "./github-rich-refresh";
import {safeServiceLog} from "./service-log";
export async function reserveGithubRefresh(owner:string){const [r]=await db()`UPDATE portfolios SET github_attempt_id=gen_random_uuid(),github_attempted_at=now(),github_sync_status='running',github_sync_error_code=NULL WHERE github_id=${owner} AND suspended_at IS NULL AND (github_attempted_at IS NULL OR github_attempted_at<now()-interval '2 minutes') RETURNING github_attempt_id::text AS attempt`;return r?String(r.attempt):null}
export async function runGithubRefresh(owner:string,attempt:string,scheduled=false,fill=false,token?:string,loginHint?:string){
 try{
  const result=await publicRepositories(owner,token,loginHint);
  let applied:boolean;try{applied=await applyGithubSync(owner,result.login,result.projects,scheduled,fill?result.profile:undefined,attempt)}catch(error){safeServiceLog("github-save",error);throw new GithubFetchError("GitHub data was retrieved but could not be saved. Your previous projects are unchanged.","GITHUB_SAVE")}
  if(!applied)throw new GithubFetchError("This refresh is no longer current. Retry after the cooldown.","GITHUB_STALE");
  await enrichAfterImport(owner);
  return result;
 }catch(error){
  safeServiceLog("github-refresh",error);
  await db()`UPDATE portfolios SET github_attempt_id=NULL,github_sync_status='failed',github_sync_error_code=${importErrorCode(error,"GITHUB_UNEXPECTED")},github_sync_failures=LEAST(github_sync_failures+1,8),github_next_retry_at=now()+LEAST(360,15*power(2,github_sync_failures)) * interval '1 minute' WHERE github_id=${owner} AND github_attempt_id::text=${attempt}`;
  throw error;
 }
}
