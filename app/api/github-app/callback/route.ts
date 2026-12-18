import {auth} from "../../../../auth";
import {db} from "../../../../lib/db";
import {githubAppConfig,githubAppImport} from "../../../../lib/github-app";
import {saveSelectedGithubProjects} from "../../../../lib/github-selected";
import {importErrorCode} from "../../../../lib/github-import-data";
import {enrichAfterImport} from "../../../../lib/github-rich-refresh";
import {safeServiceLog} from "../../../../lib/service-log";
import {createHash} from "node:crypto";
import {NextResponse} from "next/server";
import {revalidatePath} from "next/cache";
export const dynamic="force-dynamic";export const runtime="nodejs";
export async function GET(request:Request){
 const cfg=process.env.BUILDIT_CONNECT_ENABLED==="true"?githubAppConfig():null;if(!cfg)return new Response("Integration disabled",{status:503,headers:{"Cache-Control":"no-store"}});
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
  const saved=await saveSelectedGithubProjects(owner,s.user.sessionGeneration,result.login,result.projects,hash);
  revalidatePath("/dashboard");
  if(!saved){await db()`UPDATE portfolios SET github_app_import_status='failed',github_app_error_code='APP_SAVE_CONFLICT' WHERE github_id=${owner}`;return finish("capacity")}await enrichAfterImport(owner,s.user.sessionGeneration);return finish(result.projects.length?"success":"empty");
 }catch(error){safeServiceLog("github-app-import",error);const code=importErrorCode(error,stage);await db()`UPDATE portfolios SET github_app_import_status='failed',github_app_error_code=${code} WHERE github_id=${owner}`.catch(()=>{});return finish(code==="APP_INSTALL_REQUIRED"?"install":code==="APP_IDENTITY"?"identity":code)}
 finally{await db()`DELETE FROM github_app_oauth_states WHERE github_id=${owner} AND state_hash=${hash}`.catch(()=>{})}
}

