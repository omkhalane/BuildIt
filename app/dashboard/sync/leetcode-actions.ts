"use server";import {auth} from "../../../auth";import {db} from "../../../lib/db";import {beginLeetcode,confirmLeetcode,refreshLeetcode,disconnectLeetcode} from "../../../lib/leetcode-connection";import {demoEnabled} from "../../../lib/demo-mode";import {redirect} from "next/navigation";import {revalidatePath} from "next/cache";
async function owner(){const s=await auth();if(!s?.user.githubId)redirect("/login");return s.user.githubId}
function finish(result:string){revalidatePath("/dashboard/activity");revalidatePath("/dashboard/sync");redirect("/dashboard/sync?lc="+result+"#leetcode")}
export async function startLeetcode(f:FormData){const id=await owner();if(f.get("consent")!=="yes")finish("invalid");finish(await beginLeetcode(id,String(f.get("handle")??"")))}
export async function verifyLeetcode(f:FormData){finish(await confirmLeetcode(await owner(),f.get("auto")==="yes",demoEnabled()?String(f.get("demoBio")??""):undefined))}
export async function fetchLeetcode(){finish(await refreshLeetcode(await owner(),false))}
export async function removeLeetcode(){await disconnectLeetcode(await owner());finish("removed")}
export async function saveLeetcodeAuto(f:FormData){const id=await owner();await db()`UPDATE leetcode_connections SET enabled=${f.get("auto")==="yes"} WHERE github_id=${id} AND expires_at>now()`;finish("saved")}
