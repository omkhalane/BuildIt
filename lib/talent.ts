import {auth} from "../auth";import {db} from "./db";import {redirect} from "next/navigation";
export async function getRecruiter(){const s=await auth();if(!s?.user.githubId)redirect("/login");const [row]=await db()`SELECT r.github_id FROM recruiter_access r JOIN portfolios p ON p.github_id=r.github_id WHERE r.github_id=${s.user.githubId} AND p.suspended_at IS NULL`;return row?s.user.githubId:null}
export async function requireRecruiter(){const id=await getRecruiter();if(!id)redirect("/dashboard/talent");return id}
