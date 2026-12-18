"use server";
import {prototypesEnabled,requirePrototype} from "../../lib/workspace-release-server";
import {enrichAfterImport} from "../../lib/github-rich-refresh";
import {saveSelectedGithubProjects} from "../../lib/github-selected";
import {GithubImportError,importErrorCode} from "../../lib/github-import-data";
import {githubSessionToken} from "../../lib/github-session";
import {mergeGitlabProjects} from "../../lib/gitlab-projects";
import {additionalKeys,type AdditionalSection} from "../../lib/profile-details";
import {profileRevision} from "../../lib/profile-revision";
import type {ProfileSaveResult} from "../../lib/profile-save-result";
import {profileHref} from "../../lib/profile-navigation";
import {validateProfileEntries} from "../../lib/profile-validation";
import {validAvatarJpeg} from "../../lib/avatar";
import {auth,signOut} from "../../auth";
import {db} from "../../lib/db";
import {normalizeUsername} from "../../lib/username";
import {safeServiceLog} from "../../lib/service-log";
import {initialPortfolio,portfolioSchema,externalSchema,projectSchema,avatarSchema,mergeProjects,publicSnapshot,projectSourceKeys,restoreProjectSource,acknowledgeProjectSource,resolveProjectBatch,restorePublishedVersion,type ProjectSourceKey,type Portfolio} from "../../lib/portfolio";
import {GithubFetchError,publicRepositoryPage} from "../../lib/github";
import {reserveGithubRefresh,runGithubRefresh} from "../../lib/github-refresh";
import {cookies} from "next/headers";
import {makeDeletionReceipt,deletionReceiptCookie} from "../../lib/deletion-receipt";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {isProvider,importers,parseHandle,ProviderFetchError} from "../../lib/integrations";
import {randomUUID} from "node:crypto";
async function identity(){const s=await auth();if(!s?.user.githubId||!s.user.githubLogin)redirect("/login");return s.user;}
function str(f:FormData,k:string){const value=f.get(k);return typeof value==="string"?value:""}
function refresh(){revalidatePath("/dashboard");revalidatePath("/dashboard/preview")}
type RevisionGuard={section:string;revision:string};
async function mutateDraft(u:Awaited<ReturnType<typeof identity>>,fn:(p:Portfolio)=>unknown,onboardingStep?:number,enforceMedia=false,guard?:RevisionGuard){
 return await db().begin(async tx=>{const [row]=await tx`SELECT buildit_read_draft(portfolios) AS draft,onboarding_step FROM portfolios WHERE github_id=${u.githubId} FOR UPDATE`;if(!row||(onboardingStep===4&&row.onboarding_step!==null&&Number(row.onboarding_step)<3))return false;const current=portfolioSchema.safeParse(row.draft);if(!current.success){safeServiceLog("draft-validation",current.error);return false}if(guard&&profileRevision(current.data,guard.section)!==guard.revision)return "conflict";const parsed=portfolioSchema.safeParse(fn(current.data));if(!parsed.success)return false;if(enforceMedia&&!mediaChangeAllowed(current.data,parsed.data))return "media";await tx`UPDATE portfolios SET draft=${JSON.stringify(parsed.data)}::text::jsonb,updated_at=now(),onboarding_step=CASE WHEN published IS NULL AND ${onboardingStep??null}::smallint IS NOT NULL THEN GREATEST(onboarding_step,${onboardingStep??null}::smallint) ELSE onboarding_step END WHERE github_id=${u.githubId}`;await tx`DELETE FROM account_verifications v USING portfolios p WHERE p.github_id=${u.githubId} AND v.github_id=p.github_id AND (p.draft->'external'->v.provider->>'accountKey' IS DISTINCT FROM v.account_key OR lower(p.draft->'external'->v.provider->>'handle') IS DISTINCT FROM lower(v.handle))`;await tx`UPDATE provider_refresh r SET enabled=false,attempted_at=NULL,status='changed' FROM portfolios p WHERE p.github_id=${u.githubId} AND r.github_id=p.github_id AND (p.draft->'external'->r.provider->>'accountKey' IS DISTINCT FROM r.account_key OR lower(p.draft->'external'->r.provider->>'handle') IS DISTINCT FROM lower(r.handle))`;await tx`DELETE FROM account_challenges v USING portfolios p WHERE p.github_id=${u.githubId} AND v.github_id=p.github_id AND (p.draft->'external'->v.provider->>'accountKey' IS DISTINCT FROM v.account_key OR lower(p.draft->'external'->v.provider->>'handle') IS DISTINCT FROM lower(v.handle))`;return guard?profileRevision(parsed.data,guard.section):true});
}
async function edit(fn:(p:Portfolio)=>unknown,errorPath="/dashboard?error=invalid",onboardingStep?:number,enforceMedia=false){
 const u=await identity(); const result=await mutateDraft(u,fn,onboardingStep,enforceMedia);
 if(result==="media")redirect(errorPath.replace("error=invalid","error=media"));if(!result)redirect(errorPath);refresh();
}
async function guardedProfileWrite(f:FormData,section:string,fn:(p:Portfolio,githubId:string)=>unknown):Promise<ProfileSaveResult>{
 const revision=str(f,"revision");
 if(!/^[a-f0-9]{64}$/.test(revision))return {ok:false,message:"This editor is out of date. Copy your changes and reload before saving.",conflict:true};
 try{
  const session=await auth();
  if(!session?.user.githubId||!session.user.githubLogin)return {ok:false,message:"Your session expired. Sign in again in another tab, then retry."};
  const result=await mutateDraft(session.user,p=>fn(p,session.user.githubId),undefined,true,{section,revision});
  if(result==="conflict")return {ok:false,conflict:true,message:"This section changed elsewhere. Your edits are still here. Copy them before reloading the latest draft."};
  if(result==="media")return {ok:false,message:"Portfolio media limit exceeded. Remove or compress images and retry."};
  if(typeof result!=="string"||!/^[a-f0-9]{64}$/.test(result))return {ok:false,message:"Check your fields and try again. Your edits have been kept."};
  try{refresh()}catch(error){safeServiceLog("profile-cache-refresh",error)}
  return {ok:true,revision:result};
 }catch(error){safeServiceLog("profile-save",error);return {ok:false,message:"Could not confirm the save. Your edits are still here. Retry when connected; if a conflict appears, reload and compare."}}
}
export async function claim(form:FormData){const u=await identity();const name=normalizeUsername(str(form,"username"));if(!name)redirect("/dashboard?error=invalid");const draft=initialPortfolio(u.name??"",u.githubLogin);if(/^\d{1,20}$/.test(u.githubId))draft.avatar="https://avatars.githubusercontent.com/u/"+u.githubId+"?s=256";let rows;try{rows=await db().begin(async tx=>{const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${u.githubId} AND generation::text=${u.sessionGeneration} FOR UPDATE`;if(!session)return [];return tx`INSERT INTO portfolios(github_id,username,draft,suspended_at) VALUES(${u.githubId},${name},${JSON.stringify(draft)}::text::jsonb,(SELECT suspended_at FROM publication_suspensions WHERE github_id=${u.githubId})) ON CONFLICT DO NOTHING RETURNING username`})}catch(error){safeServiceLog("username-claim",error);redirect("/dashboard?error=database")}if(!rows.length){const [own]=await db()`SELECT username FROM portfolios WHERE github_id=${u.githubId}`;if(own)redirect("/dashboard?view=onboarding");redirect("/dashboard?error=unavailable")}refresh();redirect("/dashboard?view=onboarding");}
import {mediaChangeAllowed} from "../../lib/media-budget";
import {publishPortfolio} from "../../lib/publication";
export async function save(f:FormData){
 const u=await identity(),onboarding=f.get("onboarding")==="yes",section=str(f,"profileSection");
 if(!onboarding)redirect("/dashboard?view=profile&error=invalid");
 const base=profileHref(section),errorPath=onboarding?"/dashboard?view=onboarding&step=3&error=invalid":base+"&error=invalid";
 const basic=onboarding||section==="basic",skills=onboarding||section==="skills",visibility=onboarding||section==="visibility";
 const mode=str(f,"avatarMode");let avatar:string|undefined;
 if(basic){if(mode==="github"&&/^\d{1,20}$/.test(u.githubId))avatar="https://avatars.githubusercontent.com/u/"+u.githubId+"?s=256";else if(mode==="initials")avatar="";else if(mode==="upload"){const candidate=str(f,"avatarData");if(!validAvatarJpeg(candidate))redirect(errorPath);avatar=candidate}}
 const nextSkills=str(f,"skills").split(",").map(x=>x.trim()).filter(Boolean);
 if(skills&&(new Set(nextSkills.map(x=>x.toLowerCase())).size!==nextSkills.length))redirect(errorPath);
 await edit(p=>({...p,
  ...(basic?{avatar:mode==="leetcode"?p.leetcode?.metrics.details?.profile?.avatar??p.leetcodeExport?.profile?.avatar??p.avatar:mode==="atcoder"?p.manualCoding.find(x=>x.platform==="atcoder")?.atcoder?.profile?.photo??p.avatar:mode==="codeforces-avatar"?p.external.codeforces?.profile?.avatar??p.avatar:mode==="codeforces-title"?p.external.codeforces?.profile?.titlePhoto??p.avatar:avatar??p.avatar,name:str(f,"name"),headline:str(f,"headline"),bio:str(f,"bio"),location:str(f,"location")}:{}),
  ...(skills?{skills:nextSkills}:{}),
  ...(visibility?{available:f.has("available"),contactEnabled:prototypesEnabled()?f.has("contactEnabled"):p.contactEnabled,discoverable:f.has("discoverable"),analyticsEnabled:f.has("analyticsEnabled"),searchIndexEnabled:f.has("searchIndexEnabled")}:{})
 }),errorPath,onboarding?4:undefined,true);
 redirect(onboarding?"/dashboard?view=onboarding&step=4":base+"&saved=profile")
}
export async function saveProfileDraft(f:FormData):Promise<ProfileSaveResult>{
 const section=str(f,"profileSection");
 if(!["basic","skills","visibility"].includes(section))return {ok:false,message:"Invalid profile section."};
 const mode=str(f,"avatarMode"),candidate=str(f,"avatarData");
 if(section==="basic"&&(!str(f,"name").trim()||mode==="upload"&&!validAvatarJpeg(candidate)))return {ok:false,message:"Enter a display name and choose a valid profile picture."};
 const skills=str(f,"skills").split(",").map(x=>x.trim()).filter(Boolean);
 if(section==="skills"&&(skills.length>30||skills.some(x=>x.length>60)||new Set(skills.map(x=>x.toLowerCase())).size!==skills.length))return {ok:false,message:"Use up to 30 unique skills (60 characters each)."};
 return guardedProfileWrite(f,section,(p,githubId)=>{
  if(section==="skills")return {...p,skills};
  if(section==="visibility")return {...p,available:f.has("available"),contactEnabled:prototypesEnabled()?f.has("contactEnabled"):p.contactEnabled,discoverable:f.has("discoverable"),analyticsEnabled:f.has("analyticsEnabled"),searchIndexEnabled:f.has("searchIndexEnabled")};
  return {...p,name:str(f,"name"),headline:str(f,"headline"),bio:str(f,"bio"),location:str(f,"location"),avatar:mode==="github"&&/^\d{1,20}$/.test(githubId)?"https://avatars.githubusercontent.com/u/"+githubId+"?s=256":mode==="initials"?"":mode==="upload"?candidate:mode==="leetcode"?p.leetcode?.metrics.details?.profile?.avatar??p.leetcodeExport?.profile?.avatar??p.avatar:mode==="atcoder"?p.manualCoding.find(x=>x.platform==="atcoder")?.atcoder?.profile?.photo??p.avatar:mode==="codeforces-avatar"?p.external.codeforces?.profile?.avatar??p.avatar:mode==="codeforces-title"?p.external.codeforces?.profile?.titlePhoto??p.avatar:p.avatar};
 });
}
export async function visibility(f:FormData){const seen=new Set(f.getAll("listed").map(String));const selected=new Set(f.getAll("project").map(String));await edit(p=>({...p,projects:p.projects.map(x=>seen.has(x.id)?{...x,visible:selected.has(x.id)}:x)}),f.get("onboarding")==="yes"?"/dashboard?view=onboarding&step=2&error=invalid":"/dashboard?view=projects&error=invalid",f.get("onboarding")==="yes"?3:undefined);if(f.get("onboarding")==="yes")redirect("/dashboard?view=onboarding&step=3");redirect("/dashboard?view=projects&saved=selection")}
export async function saveProject(f:FormData){const id=str(f,"id"),savedId=id||randomUUID(),errorPath="/dashboard?view=projects&error=invalid"+"&project="+encodeURIComponent(id||"new");let images:unknown;try{images=JSON.parse(str(f,"screenshots")||"[]")}catch{redirect(errorPath)}if(!Array.isArray(images)||images.length>3||!images.every(x=>typeof x==="string"&&validAvatarJpeg(x,640,360,120000)))redirect(errorPath);let imageAlt:unknown;try{imageAlt=JSON.parse(str(f,"screenshotAlt")||"[]")}catch{redirect(errorPath)}if(!Array.isArray(imageAlt)||imageAlt.length>images.length||!imageAlt.every(x=>typeof x==="string"&&x.length<=240))redirect(errorPath);const showcase={cover:str(f,"cover")||"auto",screenshotAlt:imageAlt,role:str(f,"showcaseRole"),problem:str(f,"showcaseProblem"),solution:str(f,"showcaseSolution"),outcome:str(f,"showcaseOutcome"),demo:str(f,"showcaseDemo"),screenshots:images};await edit(p=>{const existing=p.projects.find(x=>x.id===id);if(id&&!existing)return null;const project=projectSchema.safeParse({...existing,id:savedId,name:str(f,"name"),description:str(f,"description"),tagline:str(f,"tagline"),longDescription:str(f,"longDescription"),tags:str(f,"tags").split(",").map(x=>x.trim()).filter(Boolean),license:str(f,"license"),socialPreview:str(f,"socialPreview"),url:str(f,"url"),language:str(f,"language"),stars:existing?.stars??0,source:existing?.source??"manual",visible:f.has("visible"),featured:f.has("featured"),custom:true,showcase});if(!project.success)return null;return {...p,projects:existing?p.projects.map(x=>x.id===id?project.data:x):[...p.projects,project.data]}},errorPath,undefined,true);redirect("/dashboard?view=projects&saved=project&project="+encodeURIComponent(savedId)+"#project-"+encodeURIComponent(savedId))}
export async function useProjectSource(f:FormData){const id=str(f,"id"),key=str(f,"field") as ProjectSourceKey;if(!projectSourceKeys.includes(key))redirect("/dashboard?view=projects&error=invalid");await edit(p=>{const project=p.projects.find(x=>x.id===id);if(!project)return null;const next=restoreProjectSource(project,key,str(f,"source"),str(f,"draft"));if(!next)return null;return {...p,projects:p.projects.map(x=>x.id===id?next:x)}});redirect("/dashboard?view=projects")}
export async function deleteProject(f:FormData){if(f.get("confirm")!=="yes")redirect("/dashboard?view=projects&error=invalid");await edit(p=>({...p,projects:p.projects.filter(x=>x.id!==str(f,"id")||x.source!=="manual")}),"/dashboard?view=projects&error=invalid");redirect("/dashboard?view=projects&saved=deleted")}
export async function saveSectionDraft(f:FormData):Promise<ProfileSaveResult>{
 const section=str(f,"section"),core=["experience","education","certifications","links"];
 if(!core.includes(section)&&!additionalKeys.includes(section as AdditionalSection))return {ok:false,message:"Invalid profile section."};
 let data:unknown;
 try{data=JSON.parse(str(f,"sections"))}catch{return {ok:false,message:"Invalid entries. Your edits are still here."}}
 if(!Array.isArray(data)||data.length>30||!data.every(entry=>entry&&typeof entry==="object"&&(!("media" in entry)||Array.isArray(entry.media)&&entry.media.length<=3&&entry.media.every((x:unknown)=>typeof x==="string"&&validAvatarJpeg(x,640,360,120000)))))return {ok:false,message:"Invalid entries or attachments."};
 const issues=validateProfileEntries(section,data);
 if(issues.length)return {ok:false,message:issues[0].message};
 return guardedProfileWrite(f,section,p=>core.includes(section)?{...p,[section]:data}:{...p,additionalProfile:{...p.additionalProfile,[section]:data}});
}
export async function addConnectedGitlabProjects(){await edit(p=>p.external.gitlab?{...p,projects:mergeGitlabProjects(p.projects,p.external.gitlab)}:null,"/dashboard?view=projects&error=invalid");redirect("/dashboard?view=projects&saved=project")}
export async function sync(){const u=await identity();const attempt=await reserveGithubRefresh(u.githubId);if(!attempt)redirect("/dashboard?error=cooldown");try{await runGithubRefresh(u.githubId,attempt,false,false,await githubSessionToken(u),u.githubLogin)}catch(error){safeServiceLog("github-manual-refresh",error);redirect("/dashboard?error=github")};refresh()}
export async function publish(f?:FormData){const u=await identity();const username=await publishPortfolio(u.githubId);if(username==="ONBOARDING")redirect("/dashboard?view=onboarding&error=setup");if(username==="SUSPENDED")redirect(f?.get("from")==="preview"?"/dashboard/preview?error=suspended":f?.get("onboarding")==="yes"?"/dashboard?view=onboarding&step=4&error=suspended":"/dashboard?error=suspended");if(username)revalidatePath("/"+username);refresh();if(f?.get("onboarding")==="yes")redirect("/dashboard");if(f?.get("from")==="preview")redirect("/dashboard/preview?published=yes")}
export async function unpublish(){const u=await identity();const rows=await db()`UPDATE portfolios SET published=NULL WHERE github_id=${u.githubId} RETURNING username`;if(rows.length)revalidatePath("/"+rows[0].username);refresh()}
export async function markRead(f:FormData){requirePrototype("inbox");const u=await identity();const id=str(f,"id");if(!/^\d{1,18}$/.test(id))return;await db()`UPDATE inquiries SET read_at=now() WHERE github_id=${u.githubId} AND id=${id}::bigint`;revalidatePath("/dashboard/inbox")}
export async function removeAccount(f:FormData){const u=await identity();const back=str(f,"returnView")==="profile"?"/dashboard?view=profile":"/dashboard?view=settings";if(str(f,"confirm")!=="DELETE")redirect(back+"&error=invalid#delete-account");const {deleteAccountData}=await import("../../lib/account-deletion");let result:Awaited<ReturnType<typeof deleteAccountData>>;try{result=await deleteAccountData(u.githubId,u.sessionGeneration)}catch(error){safeServiceLog("account-delete",error);redirect(back+"&error=deleteFailed#delete-account")}if(result.username){revalidatePath("/"+result.username);revalidatePath("/"+result.username+"/resume");revalidatePath("/"+result.username+"/card")}revalidatePath("/explore");revalidatePath("/sitemap.xml");revalidatePath("/rss.xml");revalidatePath("/dashboard","layout");const receipt=result.wakaRevoked?"yes":"waka";(await cookies()).set(deletionReceiptCookie,makeDeletionReceipt(receipt),{httpOnly:true,sameSite:"lax",secure:process.env.APP_URL?.startsWith("https:")??false,path:"/login",maxAge:120});await signOut({redirectTo:"/login?deleted="+receipt})}

export async function importExternal(f:FormData){const u=await identity();const provider=str(f,"provider"),handle=str(f,"handle").trim();if(!isProvider(provider))redirect("/dashboard?error=invalid");const [allowed]=await db()`INSERT INTO integration_throttles(github_id,provider,last_attempt) SELECT github_id,${provider},now() FROM portfolios WHERE github_id=${u.githubId} ON CONFLICT(github_id,provider) DO UPDATE SET last_attempt=now() WHERE integration_throttles.last_attempt<now()-interval '2 minutes' RETURNING provider`;if(!allowed)redirect("/dashboard?error=cooldown");let data;try{data=await importers[provider](handle)}catch{redirect("/dashboard?error=provider")};await edit(p=>({...p,projects:provider==="gitlab"&&data?mergeGitlabProjects(p.projects,externalSchema.shape.gitlab.parse(data)!):p.projects,external:{...p.external,[provider]:data}}))}
export async function disconnectExternal(f:FormData){const provider=str(f,"provider");if(!isProvider(provider))return;await edit(p=>({...p,projects:provider==="gitlab"?p.projects.filter(x=>x.source!=="gitlab"):p.projects,avatar:provider==="codeforces"&&[p.external.codeforces?.profile?.avatar,p.external.codeforces?.profile?.titlePhoto].includes(p.avatar)?"":p.avatar,external:{...p.external,[provider]:null}}))}

export async function saveAutoSync(f:FormData){const u=await identity();await db()`UPDATE portfolios SET auto_sync=${f.has("enabled")} WHERE github_id=${u.githubId}`;refresh()}

export async function saveAppearance(f:FormData){let appearance:unknown;try{appearance=JSON.parse(str(f,"appearance"))}catch{redirect("/dashboard/appearance?error=invalid")}const theme=str(f,"theme");if(!["minimal","dark","terminal"].includes(theme))redirect("/dashboard/appearance?error=invalid");await edit(p=>({...p,appearance,theme}),"/dashboard/appearance?error=invalid");revalidatePath("/dashboard/appearance");redirect("/dashboard/appearance?saved=yes")}
export async function restoreVersion(f:FormData){const u=await identity();const id=str(f,"id");if(!/^\d{1,18}$/.test(id)||f.get("confirm")!=="yes")redirect("/dashboard/history?error=invalid");const [row]=await db()`SELECT buildit_history_hydrate(github_id,snapshot) AS snapshot FROM portfolio_versions WHERE github_id=${u.githubId} AND id=${id}::bigint`;if(!row)redirect("/dashboard/history?error=invalid");const saved=portfolioSchema.safeParse(row.snapshot);if(!saved.success)redirect("/dashboard/history?error=invalid");await edit(p=>restorePublishedVersion(p,saved.data),"/dashboard/history?error=invalid");redirect("/dashboard/preview?restored=yes")}

export async function importExternalState(_previous:{ok:boolean;message:string},f:FormData):Promise<{ok:boolean;message:string}>{const u=await identity();const provider=str(f,"provider");if(!isProvider(provider))return {ok:false,message:"Choose a supported provider."};const handle=parseHandle(provider,str(f,"handle"));if(!handle)return {ok:false,message:"Enter a valid username or a matching public profile URL."};const [allowed]=await db()`INSERT INTO integration_throttles(github_id,provider,last_attempt) SELECT github_id,${provider},now() FROM portfolios WHERE github_id=${u.githubId} ON CONFLICT(github_id,provider) DO UPDATE SET last_attempt=now() WHERE integration_throttles.last_attempt<now()-interval '2 minutes' RETURNING provider`;if(!allowed)return {ok:false,message:"Please wait two minutes before fetching this provider again."};let data;try{data=await importers[provider](handle)}catch(e){safeServiceLog("provider-import-"+provider,e);return {ok:false,message:e instanceof ProviderFetchError?e.message:e instanceof Error&&e.name==="ZodError"?"Provider returned an unexpected response format. Existing data is unchanged.":"Could not import this account. Check the handle or try again later."}}if(!data)return {ok:false,message:"No public data was returned."};await edit(p=>({...p,projects:provider==="gitlab"?mergeGitlabProjects(p.projects,externalSchema.shape.gitlab.parse(data)!):p.projects,external:{...p.external,[provider]:provider==="codeforces"&&p.external.codeforces?.accountKey&&p.external.codeforces.accountKey===data.accountKey?{...data,stats:p.external.codeforces.stats}:provider==="codewars"&&p.external.codewars?.accountKey&&p.external.codewars.accountKey===data.accountKey?{...data,activity:p.external.codewars.activity}:data}}));if(provider==="codeforces"&&data.accountKey){try{const {codeforcesStats}=await import("../../lib/coding-stats");const stats=await codeforcesStats(data.handle,data.accountKey);await edit(p=>{const current=p.external.codeforces;if(!current||current.accountKey!==data.accountKey||current.syncedAt!==data.syncedAt)return p;return {...p,external:{...p.external,codeforces:{...current,stats}}}});return {ok:true,message:"Codeforces profile and coding analytics imported. Choose profile photos and identity fields in Profile settings; publish to share."}}catch(error){safeServiceLog("codeforces-history",error);return {ok:true,message:"Codeforces profile imported. History is temporarily unavailable; use Fetch full available coding analytics to retry."}}}return {ok:true,message:"Public data imported into your draft. Preview and publish when ready."}}

export async function syncGithubState(_prev:{ok:boolean;message:string},_form:FormData):Promise<{ok:boolean;message:string}>{const u=await identity();const attempt=await reserveGithubRefresh(u.githubId);if(!attempt)return {ok:false,message:"Wait two minutes between refresh attempts."};try{const result=await runGithubRefresh(u.githubId,attempt,false,_form.get("fillProfile")==="yes",await githubSessionToken(u),u.githubLogin);refresh();return {ok:true,message:result.projects.length?result.projects.length+" public repositories fetched. Select the projects you want to publish.":"GitHub import succeeded. No eligible public, owned, non-fork repositories were found."}}catch(error){safeServiceLog("github-manual-import",error);return {ok:false,message:error instanceof GithubImportError?error.message+" ("+error.code+")":"GitHub import failed. Existing projects are unchanged. Reconnect GitHub and try again; if it persists, the operator should check the GitHub refresh logs. ("+importErrorCode(error,"GITHUB_UNEXPECTED")+")"}}}

export async function fetchCodingStats(_previous:{ok:boolean;message:string},_form:FormData):Promise<{ok:boolean;message:string}>{const u=await identity();const [row]=await db()`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${u.githubId}`;const parsed=portfolioSchema.safeParse(row?.draft);const cf=parsed.success?parsed.data.external.codeforces:null;if(!cf?.accountKey)return {ok:false,message:"Refresh Codeforces first."};const [allowed]=await db()`INSERT INTO integration_throttles(github_id,provider,last_attempt) VALUES(${u.githubId},'codeforces',now()) ON CONFLICT(github_id,provider) DO UPDATE SET last_attempt=now() WHERE integration_throttles.last_attempt<now()-interval '2 minutes' RETURNING provider`;if(!allowed)return {ok:false,message:"Wait two minutes between Codeforces requests."};try{const {codeforcesStats}=await import("../../lib/coding-stats");const stats=await codeforcesStats(cf.handle,cf.accountKey);await edit(p=>{if(p.external.codeforces?.accountKey!==cf.accountKey)return p;return {...p,external:{...p.external,codeforces:{...p.external.codeforces,stats}}}});return {ok:true,message:"Contest history and up to 3,000 submissions analyzed. Publish to share."}}catch{return {ok:false,message:"Could not fetch coding history. Try again later."}}}

export async function resolveProjectDifference(f:FormData){
 const id=str(f,"id"),key=str(f,"field") as ProjectSourceKey,decision=str(f,"decision");
 if(!projectSourceKeys.includes(key)||!["keep","import"].includes(decision))redirect("/dashboard/sync?review=invalid#project-review");
 const u=await identity();
 const result=await db().begin(async tx=>{
  const [row]=await tx`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${u.githubId} AND suspended_at IS NULL FOR UPDATE`;
  if(!row)return false;
  const p=portfolioSchema.parse(row.draft),project=p.projects.find(x=>x.id===id);
  if(!project)return false;
  const next=(decision==="keep"?acknowledgeProjectSource:restoreProjectSource)(project,key,str(f,"source"),str(f,"draft"));
  if(!next)return false;
  const updated=portfolioSchema.parse({...p,projects:p.projects.map(x=>x.id===id?next:x)});
  await tx`UPDATE portfolios SET draft=${JSON.stringify(updated)}::text::jsonb,updated_at=now() WHERE github_id=${u.githubId}`;
  return true;
 });
 refresh();revalidatePath("/dashboard/sync");
 redirect("/dashboard/sync?review="+(result?"saved":"stale")+"#project-review");
}

export async function resolveProjectDifferences(f:FormData){
 const id=str(f,"id"),decision=str(f,"decision"),raw=str(f,"expected");if(id.length>100||raw.length>20000||(decision!=="keep"&&decision!=="import"))redirect("/dashboard/sync?review=invalid#project-review");
 let expected:unknown;try{expected=JSON.parse(raw)}catch{redirect("/dashboard/sync?review=invalid#project-review")}
 const u=await identity();const result=await db().begin(async tx=>{
 const [row]=await tx`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${u.githubId} AND suspended_at IS NULL FOR UPDATE`;if(!row)return false;
 const p=portfolioSchema.parse(row.draft),project=p.projects.find(x=>x.id===id);if(!project)return false;
 const next=resolveProjectBatch(project,expected,decision);if(!next)return false;const updated=portfolioSchema.parse({...p,projects:p.projects.map(x=>x.id===id?next:x)});
 await tx`UPDATE portfolios SET draft=${JSON.stringify(updated)}::text::jsonb,updated_at=now() WHERE github_id=${u.githubId}`;return true});
 refresh();revalidatePath("/dashboard/sync");redirect("/dashboard/sync?review="+(result?"saved":"stale")+"#project-review");
}

type PageResult={ok:boolean;message:string;page:number;hasNext:boolean;projects:{id:string;name:string;language:string;stars:number}[]};
export async function browseGithubPage(_previous:PageResult,f:FormData):Promise<PageResult>{
 const u=await identity(),page=Number(str(f,"page"));const empty={ok:false,page,hasNext:false,projects:[]};
 if(!Number.isSafeInteger(page)||page<1||page>10000)return {...empty,message:"Invalid page."};
 const [admitted]=await db()`UPDATE portfolios SET github_browse_at=now() WHERE github_id=${u.githubId} AND (github_browse_at IS NULL OR github_browse_at<now()-interval '3 seconds') RETURNING github_id`;
 if(!admitted)return {...empty,message:"Please wait a few seconds before browsing again."};
 try{const result=await publicRepositoryPage(u.githubId,page,await githubSessionToken(u),u.githubLogin);return {ok:true,page,hasNext:result.hasNext,projects:result.projects.map(({id,name,language,stars})=>({id,name,language,stars})),message:result.projects.length?"Select repositories to add to your private draft.":"No eligible public repositories on this page."}}catch(e){return {...empty,message:e instanceof GithubImportError?e.message+" ("+e.code+")":"Could not load this repository page."}}
}
export async function importGithubPage(_previous:{ok:boolean;message:string},f:FormData):Promise<{ok:boolean;message:string}>{
 const u=await identity(),page=Number(str(f,"page")),ids=new Set(f.getAll("repository").map(String));
 if(!Number.isSafeInteger(page)||page<1||page>10000||!ids.size||ids.size>100)return {ok:false,message:"Select repositories from a valid page."};
 const [admitted]=await db()`UPDATE portfolios SET github_browse_at=now() WHERE github_id=${u.githubId} AND (github_browse_at IS NULL OR github_browse_at<now()-interval '3 seconds') RETURNING github_id`;
 if(!admitted)return {ok:false,message:"Please wait a few seconds before importing."};
 try{const result=await publicRepositoryPage(u.githubId,page,await githubSessionToken(u),u.githubLogin);const incoming=result.projects.filter(p=>ids.has(p.id));if(incoming.length!==ids.size)return {ok:false,message:"Repository availability changed. Reload the page."};
 const changed=await saveSelectedGithubProjects(u.githubId,u.sessionGeneration,result.profile.login,incoming);
 if(!changed)return {ok:false,message:"Your draft is unavailable or has reached its 500-project capacity."};await enrichAfterImport(u.githubId,u.sessionGeneration);refresh();return {ok:true,message:incoming.length+" selected repositories imported privately. Existing projects are preserved."};
 }catch(e){return {ok:false,message:e instanceof GithubImportError?e.message+" ("+e.code+")":"Could not import this selection. Your existing projects are unchanged."}}
}

