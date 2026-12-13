import {auth} from "../auth";import {db} from "./db";import {redirect} from "next/navigation";
export async function requireRecruiter(){const s=await auth();if(!s?.user.githubId)redirect("/login");const [row]=await db()`SELECT github_id FROM recruiter_access WHERE github_id=${s.user.githubId}`;if(!row)redirect("/dashboard");return s.user.githubId}
