"use server";import {auth} from "../../../auth";import {db} from "../../../lib/db";import {redirect} from "next/navigation";import {revalidatePath} from "next/cache";
export async function saveGithubRefresh(f:FormData){const s=await auth();if(!s?.user.githubId)redirect("/login");const owner=s.user.githubId;await db()`UPDATE portfolios SET activity_auto_sync=${f.get("activity")==="yes"},calendar_auto_sync=${f.get("calendar")==="yes"&&Boolean(process.env.GITHUB_PUBLIC_API_TOKEN)} WHERE github_id=${owner} AND suspended_at IS NULL`;revalidatePath("/dashboard/sync")}

import {githubInstallationConfig,installedPublicProjects,mergeInstalledProjects} from "../../../lib/github-installation";
import {portfolioSchema} from "../../../lib/portfolio";
import {admitDailyBudget} from "../../../lib/resource-budget";
export async function importGithubInstallation(){
 const s=await auth();if(!s?.user.githubId||!s.user.githubLogin)redirect("/login");
 const owner=s.user.githubId,login=s.user.githubLogin;
 let outcome="failed";
 try{
  if(process.env.BUILDIT_CONNECT_ENABLED!=="true"||!githubInstallationConfig())outcome="setup";
  else{
   const [admitted]=await db()`UPDATE portfolios SET github_app_attempted_at=now() WHERE github_id=${owner} AND suspended_at IS NULL AND (github_app_attempted_at IS NULL OR github_app_attempted_at<now()-interval '2 minutes') RETURNING github_id`;
   if(!admitted||!await admitDailyBudget("github-app"))outcome="wait";
   else{
    const incoming=await installedPublicProjects(owner,login);
    const saved=await db().begin(async tx=>{
     const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${s.user.sessionGeneration} FOR UPDATE`;if(!session)return false;
     const [row]=await tx`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${owner} AND suspended_at IS NULL FOR UPDATE`;if(!row)return false;
     const p=portfolioSchema.parse(row.draft),next=portfolioSchema.parse({...p,projects:mergeInstalledProjects(p.projects,incoming)});
     await tx`UPDATE portfolios SET draft=${JSON.stringify(next)}::text::jsonb,updated_at=now() WHERE github_id=${owner}`;return true;
    });
    if(saved)outcome="success";
   }
  }
 }catch{}
 revalidatePath("/dashboard");revalidatePath("/dashboard/sync");redirect("/dashboard/sync?app="+outcome);
}

