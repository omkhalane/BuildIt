import {auth} from "../../../../auth";
import {db} from "../../../../lib/db";
import {githubAppConfig,githubAppImport,GithubAppError} from "../../../../lib/github-app";
import {mergeProjects,portfolioSchema} from "../../../../lib/portfolio";
import {importErrorCode} from "../../../../lib/github-import-data";
import {safeServiceLog} from "../../../../lib/service-log";
import {createHash} from "node:crypto";
import {NextResponse} from "next/server";
import {revalidatePath} from "next/cache";
export const dynamic="force-dynamic";export const runtime="nodejs";
export async function GET(request:Request){
 const cfg=githubAppConfig();if(!cfg)return new Response("Integration disabled",{status:503,headers:{"Cache-Control":"no-store"}});
 const s=await auth();if(!s?.user.githubId)return NextResponse.redirect(cfg.origin+"/login",303);
 let view="integrations";
 const finish=(status:string)=>{const url=new URL("/dashboard",cfg.origin);url.searchParams.set("view",view);if(view==="onboarding")url.searchParams.set("step","2");url.searchParams.set("githubApp",status);const r=NextResponse.redirect(url,303);r.headers.set("Cache-Control","no-store");r.headers.set("Referrer-Policy","no-referrer");return r};
 const owner=s.user.githubId,url=new URL(request.url),state=url.searchParams.get("state")??"",code=url.searchParams.get("code")??"";
 // Install-on-authorization callbacks without our state never exchange a token.
 if(!/^[a-f0-9]{64}$/.test(state)||!code||code.length>4000||url.searchParams.has("error"))return finish("authorize");
 const hash=createHash("sha256").update(state).digest("hex");
 const [allowed]=await db()`UPDATE github_app_oauth_states SET consumed_at=now() WHERE github_id=${owner} AND state_hash=${hash} AND session_generation::text=${s.user.sessionGeneration} AND consumed_at IS NULL AND expires_at>now() RETURNING verifier,return_view`;
 if(!allowed)return finish("APP_STATE_EXPIRED");
 if(["onboarding","projects","integrations"].includes(String(allowed.return_view)))view=String(allowed.return_view);
 let stage="APP_FETCH";
 try{
  await db()`UPDATE portfolios SET github_app_import_status='running',github_app_error_code=NULL,github_app_attempted_at=now() WHERE github_id=${owner}`;
  const result=await githubAppImport(cfg,owner,code,String(allowed.verifier));
  stage="APP_SAVE";
  const saved=await db().begin(async tx=>{
   const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${s.user.sessionGeneration} FOR UPDATE`;if(!session)return false;
   const [row]=await tx`SELECT draft FROM portfolios WHERE github_id=${owner} AND suspended_at IS NULL FOR UPDATE`;if(!row)return false;
   const [claimed]=await tx`DELETE FROM github_app_oauth_states WHERE github_id=${owner} AND state_hash=${hash} AND consumed_at IS NOT NULL AND expires_at>now() RETURNING github_id`;if(!claimed)return false;
   const draft=portfolioSchema.parse(row.draft),oldIds=new Set(draft.projects.map(p=>p.id));
   if(draft.projects.length+result.projects.filter(p=>!oldIds.has(p.id)).length>500)return false;
   const incomingIds=new Set(result.projects.map(p=>p.id));
   const updates=new Map(mergeProjects(draft.projects,result.projects).filter(p=>p.source==="github"&&incomingIds.has(p.id)).map(p=>[p.id,p]));
   const projects=[...draft.projects.map(p=>p.source==="github"?(updates.get(p.id)??p):p),...result.projects.filter(p=>!oldIds.has(p.id)).map(p=>updates.get(p.id)??p)];
   const next=portfolioSchema.parse({...draft,githubLogin:result.login,projects});
   await tx`UPDATE portfolios SET draft=${JSON.stringify(next)}::text::jsonb,updated_at=now(),github_app_import_status='success',github_app_error_code=NULL,github_app_imported_count=${result.projects.length} WHERE github_id=${owner}`;return true;
  });
  revalidatePath("/dashboard");
  if(!saved){await db()`UPDATE portfolios SET github_app_import_status='failed',github_app_error_code='APP_SAVE_CONFLICT' WHERE github_id=${owner}`;return finish("capacity")}return finish(result.projects.length?"success":"empty");
 }catch(error){safeServiceLog("github-app-import",error);const code=importErrorCode(error,stage);await db()`UPDATE portfolios SET github_app_import_status='failed',github_app_error_code=${code} WHERE github_id=${owner}`.catch(()=>{});return finish(code==="APP_INSTALL_REQUIRED"?"install":code==="APP_IDENTITY"?"identity":code)}
 finally{await db()`DELETE FROM github_app_oauth_states WHERE github_id=${owner} AND state_hash=${hash}`.catch(()=>{})}
}
