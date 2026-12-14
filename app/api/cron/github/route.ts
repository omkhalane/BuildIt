import {db} from "../../../../lib/db";import {runGithubImport} from "../../../../lib/sync";import {timingSafeEqual} from "node:crypto";
export const runtime="nodejs";export const maxDuration=60;
function authorized(header:string|null){const secret=process.env.CRON_SECRET;if(!secret||secret.length<32||!header)return false;const a=Buffer.from(header),b=Buffer.from("Bearer "+secret);return a.length===b.length&&timingSafeEqual(a,b)}
export async function GET(r:Request){if(!authorized(r.headers.get("authorization")))return new Response("Unauthorized",{status:401});
 const rows=await db().begin(async tx=>tx`WITH picked AS (SELECT github_id FROM portfolios WHERE auto_sync=true AND suspended_at IS NULL AND (last_synced_at IS NULL OR last_synced_at<now()-interval '24 hours') ORDER BY last_synced_at ASC NULLS FIRST LIMIT 3 FOR UPDATE SKIP LOCKED) UPDATE portfolios p SET last_synced_at=date_trunc('milliseconds',now()),github_import_status='running' FROM picked WHERE p.github_id=picked.github_id RETURNING p.github_id,p.last_synced_at`);
 const results=await Promise.allSettled(rows.map(row=>runGithubImport(String(row.github_id),new Date(row.last_synced_at).toISOString(),true)));
 return Response.json({attempted:rows.length,completed:results.filter(x=>x.status==="fulfilled"&&x.value.ok).length},{headers:{"Cache-Control":"no-store"}})
}
