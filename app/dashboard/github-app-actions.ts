"use server";
import {auth} from "../../auth";
import {db} from "../../lib/db";
import {githubAppConfig,githubAppAuthorize} from "../../lib/github-app";
import {randomBytes,createHash} from "node:crypto";
import {redirect} from "next/navigation";
export async function connectGithubApp(form:FormData){
 const s=await auth();if(!s?.user.githubId)redirect("/login");
 const raw=form.get("returnView");const view=raw==="onboarding"||raw==="projects"?raw:"integrations";
 const back="/dashboard?view="+view+(view==="onboarding"?"&step=2":"");
 const cfg=process.env.BUILDIT_CONNECT_ENABLED==="true"?githubAppConfig():null;if(!cfg||form.get("consent")!=="yes")redirect(back+"&githubApp=setup");
 const state=randomBytes(32).toString("hex"),verifier=randomBytes(32).toString("base64url"),hash=createHash("sha256").update(state).digest("hex");
 const [row]=await db()`INSERT INTO github_app_oauth_states(github_id,state_hash,verifier,session_generation,return_view,expires_at) SELECT p.github_id,${hash},${verifier},a.generation,${view},now()+interval '10 minutes' FROM portfolios p JOIN account_sessions a ON a.github_id=p.github_id WHERE p.github_id=${s.user.githubId} AND a.generation::text=${s.user.sessionGeneration} AND p.suspended_at IS NULL ON CONFLICT(github_id) DO UPDATE SET state_hash=excluded.state_hash,verifier=excluded.verifier,session_generation=excluded.session_generation,return_view=excluded.return_view,created_at=now(),expires_at=excluded.expires_at,consumed_at=NULL WHERE github_app_oauth_states.created_at<now()-interval '30 seconds' RETURNING github_id`;
 if(!row)redirect(back+"&githubApp=wait");
 redirect(githubAppAuthorize(cfg,state,verifier));
}

