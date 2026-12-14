import {db} from "../../../lib/db";
import {migrationsReady} from "../../../lib/migration-manifest";
export const dynamic="force-dynamic";export const runtime="nodejs";
export async function GET(){try{const rows=await db()`SELECT name FROM buildit_migrations`;const ready=migrationsReady(rows.map(row=>String(row.name)));return Response.json({status:ready?"ok":"unavailable"},{status:ready?200:503,headers:{"Cache-Control":"no-store",...(process.env.BUILDIT_RELEASE?{"X-Buildit-Release":process.env.BUILDIT_RELEASE}:{})}})}catch{return Response.json({status:"unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}}
