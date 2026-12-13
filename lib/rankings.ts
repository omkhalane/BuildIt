import {db} from "./db";
export const rankMetrics=["codeforces","codewars"] as const;
export type RankMetric=(typeof rankMetrics)[number];
export function rankMetric(value:unknown):RankMetric{return value==="codewars"?"codewars":"codeforces"}
export const rankLabels={codeforces:"Codeforces rating",codewars:"Codewars completed challenges"};
export type RankRow={username:string;name:string;score:number;rank:number;syncedAt:string};
export async function globalRankings(metric:RankMetric,owner:string,page:number){
 const field=metric==="codeforces"?"rating":"completed";
 const rows=await db()`WITH eligible AS (SELECT p.github_id,p.username,p.published->>'name' AS name,(p.published->'external'->${metric}->>${field})::int AS score,p.published->'external'->${metric}->>'syncedAt' AS synced_at FROM portfolios p JOIN account_verifications v ON v.github_id=p.github_id AND v.provider=${metric} AND v.expires_at>now() WHERE p.global_rankings_opt_in AND p.published IS NOT NULL AND p.suspended_at IS NULL AND p.published->'discoverable'='true' AND p.published->'external'->${metric}->>'accountKey'=v.account_key AND p.draft->'external'->${metric}->>'accountKey'=v.account_key AND lower(p.published->'external'->${metric}->>'handle')=lower(v.handle) AND lower(p.draft->'external'->${metric}->>'handle')=lower(v.handle) AND jsonb_typeof(p.published->'external'->${metric}->${field})='number'), ranked AS (SELECT *,rank() OVER(ORDER BY score DESC)::int AS rank,row_number() OVER(ORDER BY score DESC,username) AS position FROM eligible) SELECT username,name,score,rank,synced_at,position,github_id=${owner} AS own,(SELECT count(*)::int FROM ranked) AS total FROM ranked WHERE position<=3 OR (position>${(page-1)*20} AND position<=${page*20}) OR github_id=${owner} ORDER BY position`;
 const map=(r:typeof rows[number]):RankRow=>({username:String(r.username),name:String(r.name),score:Number(r.score),rank:Number(r.rank),syncedAt:String(r.synced_at??"")});
 return {total:Number(rows[0]?.total??0),top:rows.filter(r=>Number(r.position)<=3).map(map),entries:rows.filter(r=>Number(r.position)>(page-1)*20&&Number(r.position)<=page*20).map(map),own:rows.find(r=>r.own)?map(rows.find(r=>r.own)!):null}
}
