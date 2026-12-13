import {db} from "../../../lib/db";
export const dynamic="force-dynamic";export const runtime="nodejs";
export async function GET(){try{const [r]=await db()`SELECT EXISTS(SELECT 1 FROM buildit_migrations WHERE name='033_more_registries.sql') AS ready`;return Response.json({status:r?.ready?"ok":"unavailable"},{status:r?.ready?200:503,headers:{"Cache-Control":"no-store"}})}catch{return Response.json({status:"unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}}
