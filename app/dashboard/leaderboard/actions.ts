"use server";
import {requirePrototype} from "../../../lib/workspace-release-server";import {auth} from "../../../auth";import {db} from "../../../lib/db";import {redirect} from "next/navigation";import {revalidatePath} from "next/cache";
export async function saveRankConsent(f:FormData){requirePrototype("leaderboard");const s=await auth();if(!s?.user.githubId)redirect("/login");await db()`UPDATE portfolios SET global_rankings_opt_in=${f.get("enabled")==="yes"} WHERE github_id=${s.user.githubId}`;revalidatePath("/dashboard/leaderboard")}
