"use server";
import {auth} from "../../auth";
import {db} from "../../lib/db";
import {portfolioSchema} from "../../lib/portfolio";
import {fetchGithubInsights} from "../../lib/github-rich";
import {refreshGithubDetails} from "../../lib/github-rich-refresh";
import {fetchPublicAchievements} from "../../lib/github-preview";
import {GithubImportError} from "../../lib/github-import-data";
import {safeServiceLog} from "../../lib/service-log";
import {revalidatePath} from "next/cache";
type State={ok:boolean;message:string};
function failure(error:unknown,fallback:string):State{safeServiceLog("github-rich",error);return {ok:false,message:error instanceof GithubImportError?error.message+" ("+error.code+")":fallback}}
export async function refreshGithubDetailsAction(_previous:State,f:FormData):Promise<State>{
 const s=await auth();if(!s?.user.githubId)return {ok:false,message:"Sign in first."};
 const id=String(f.get("projectId")??"");if(id&&!/^\d{1,20}$/.test(id))return {ok:false,message:"Invalid repository."};
 try{const r=await refreshGithubDetails(s.user.githubId,s.user.sessionGeneration,id||undefined);revalidatePath("/dashboard");return {ok:true,message:r.updated+" repositories enriched. "+r.remaining+" repositories still need details. Publish to share."}}catch(error){return failure(error,"GitHub details could not be refreshed. Existing projects are unchanged.")}
}
export async function refreshGithubInsights(_previous:State,f:FormData):Promise<State>{
 const s=await auth();if(!s?.user.githubId||!s.user.githubLogin)return {ok:false,message:"Sign in first."};
 const owner=s.user.githubId,intent=f.get("intent");
 if(intent==="remove"){
  await db()`UPDATE portfolios SET github_insights_attempt_at=NULL,draft=jsonb_set(draft,'{githubInsights}','null'::jsonb),published=CASE WHEN published IS NULL THEN NULL ELSE jsonb_set(published,'{githubInsights}','null'::jsonb) END WHERE github_id=${owner}`;revalidatePath("/dashboard/activity");return {ok:true,message:"PR insights removed from draft and public portfolio."}
 }
 if(intent==="visibility"){
  const visible=f.get("visible")==="yes";
  await db()`UPDATE portfolios SET draft=jsonb_set(draft,'{githubInsights,visible}',to_jsonb(${visible}::boolean)),published=CASE WHEN published IS NULL OR ${visible}::boolean THEN published ELSE jsonb_set(published,'{githubInsights}','null'::jsonb) END WHERE github_id=${owner} AND jsonb_typeof(draft->'githubInsights')='object'`;
  revalidatePath("/dashboard/activity");return {ok:true,message:visible?"Visibility saved. Publish to share.":"PR insights hidden from public portfolio."}
 }
 if(f.get("consent")!=="yes")return {ok:false,message:"Confirm public PR history import."};
 const [allowed]=await db()`UPDATE portfolios SET github_insights_attempt_at=date_trunc('milliseconds',now()) WHERE github_id=${owner} AND suspended_at IS NULL AND (github_insights_attempt_at IS NULL OR github_insights_attempt_at<now()-interval '2 minutes') RETURNING github_insights_attempt_at`;
 if(!allowed)return {ok:false,message:"Wait two minutes between requests."};
 try{const data=await fetchGithubInsights(owner,s.user.githubLogin);
  const changed=await db().begin(async tx=>{
   const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${s.user.sessionGeneration} FOR UPDATE`;if(!session)return false;
   const [r]=await tx`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${owner} AND github_insights_attempt_at=${allowed.github_insights_attempt_at} AND suspended_at IS NULL FOR UPDATE`;if(!r)return false;
   const p=portfolioSchema.parse(r.draft);
   await tx`UPDATE portfolios SET draft=${JSON.stringify(portfolioSchema.parse({...p,githubInsights:{...data,visible:p.githubInsights?.visible??false}}))}::text::jsonb,updated_at=now() WHERE github_id=${owner}`;return true
  });revalidatePath("/dashboard/activity");return {ok:changed,message:changed?"Public PR history imported. Choose visibility and publish.":"Import expired. Retry."}
 }catch(error){return failure(error,"GitHub PR history is unavailable. Existing data is unchanged.")}
}
export async function refreshGithubAchievements(_previous:State,f:FormData):Promise<State>{
 const s=await auth();if(!s?.user.githubId||!s.user.githubLogin)return {ok:false,message:"Sign in first."};
 const owner=s.user.githubId,intent=f.get("intent");
 if(intent==="remove"){
  await db()`UPDATE portfolios SET github_achievements_attempt_at=NULL,draft=jsonb_set(jsonb_set(draft,'{githubAchievements}','[]'::jsonb),'{githubAchievementsVisible}','false'::jsonb),published=CASE WHEN published IS NULL THEN NULL ELSE jsonb_set(jsonb_set(published,'{githubAchievements}','[]'::jsonb),'{githubAchievementsVisible}','false'::jsonb) END WHERE github_id=${owner}`;revalidatePath("/dashboard/activity");return {ok:true,message:"Achievements removed."}
 }
 if(intent==="visibility"){
  const visible=f.get("visible")==="yes";
  await db()`UPDATE portfolios SET draft=jsonb_set(draft,'{githubAchievementsVisible}',to_jsonb(${visible}::boolean)),published=CASE WHEN published IS NULL OR ${visible}::boolean THEN published ELSE jsonb_set(jsonb_set(published,'{githubAchievements}','[]'::jsonb),'{githubAchievementsVisible}','false'::jsonb) END WHERE github_id=${owner}`;revalidatePath("/dashboard/activity");return {ok:true,message:visible?"Visibility saved. Publish to share.":"Achievements hidden."}
 }
 if(f.get("consent")!=="yes")return {ok:false,message:"Confirm public achievements import."};
 const [allowed]=await db()`UPDATE portfolios SET github_achievements_attempt_at=date_trunc('milliseconds',now()) WHERE github_id=${owner} AND suspended_at IS NULL AND (github_achievements_attempt_at IS NULL OR github_achievements_attempt_at<now()-interval '5 minutes') RETURNING github_achievements_attempt_at`;
 if(!allowed)return {ok:false,message:"Wait five minutes between requests."};
 try{const data=await fetchPublicAchievements(s.user.githubLogin);
  const changed=await db().begin(async tx=>{
   const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${s.user.sessionGeneration} FOR UPDATE`;if(!session)return false;
   const [r]=await tx`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${owner} AND github_achievements_attempt_at=${allowed.github_achievements_attempt_at} AND suspended_at IS NULL FOR UPDATE`;if(!r)return false;
   const p=portfolioSchema.parse(r.draft);await tx`UPDATE portfolios SET draft=${JSON.stringify(portfolioSchema.parse({...p,githubAchievements:data,githubAchievementsVisible:p.githubAchievementsVisible??false}))}::text::jsonb,updated_at=now() WHERE github_id=${owner}`;return true
  });revalidatePath("/dashboard/activity");return {ok:changed,message:changed?"Recognized public achievements imported. Publish to share.":"Import expired. Retry."}
 }catch(error){return failure(error,"Public achievement markup is unavailable or unrecognized. Existing badges are unchanged; see the GitHub profile link.")}
}
