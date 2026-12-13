import {demoEnabled,DEMO_ID} from "./demo-mode";
import {auth} from "../auth";import {redirect} from "next/navigation";
export function isAdmin(githubId:string){if(demoEnabled())return githubId===DEMO_ID;return (process.env.BUILDIT_ADMIN_GITHUB_IDS??"").split(",").map(x=>x.trim()).filter(x=>/^\d+$/.test(x)).includes(githubId)}
export async function requireAdmin(){const s=await auth();if(!s?.user.githubId||!isAdmin(s.user.githubId))redirect("/dashboard");return s.user.githubId}
