import {auth} from "../../../auth";import {db} from "../../../lib/db";import {normalizeUsername} from "../../../lib/username";
export const dynamic="force-dynamic";
export async function GET(req:Request){const s=await auth();if(!s?.user.githubId)return Response.json({error:"Unauthorized"},{status:401});const name=normalizeUsername(new URL(req.url).searchParams.get("name")??"");if(!name)return Response.json({available:false},{status:400});const [row]=await db()`SELECT 1 FROM portfolios WHERE username=${name}`;return Response.json({available:!row},{headers:{"Cache-Control":"no-store"}})}
