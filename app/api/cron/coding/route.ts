import {timingSafeEqual} from "node:crypto";import {refreshDueCoding} from "../../../../lib/coding-refresh";
export const runtime="nodejs";export const dynamic="force-dynamic";export const maxDuration=60;
export async function GET(request:Request){const secret=process.env.CRON_SECRET??"",a=Buffer.from(request.headers.get("authorization")??""),b=Buffer.from("Bearer "+secret);if(secret.length<32||a.length!==b.length||!timingSafeEqual(a,b))return new Response("Unauthorized",{status:401});return Response.json(await refreshDueCoding(),{headers:{"Cache-Control":"no-store"}})}
