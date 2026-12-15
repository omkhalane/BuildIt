import {db} from "./db";
import {portfolioSchema,publicSnapshot} from "./portfolio";
import {packHistoryMedia} from "./history-media";
// Lock the account so simultaneous publish requests cannot duplicate versions.
export async function publishPortfolio(owner:string){
 return db().begin(async tx=>{
  const [row]=await tx`SELECT username,draft,suspended_at,onboarding_step,published IS NOT NULL AS published FROM portfolios WHERE github_id=${owner} FOR UPDATE`;
  if(!row)return null;
  if(!row.published&&row.onboarding_step!==null&&Number(row.onboarding_step)<4)return "ONBOARDING";
  const [suspended]=await tx`SELECT github_id FROM publication_suspensions WHERE github_id=${owner}`;
  if(row.suspended_at||suspended)return "SUSPENDED";
  const publicData=publicSnapshot(portfolioSchema.parse(row.draft));
  const snapshot=JSON.stringify(publicData), packed=packHistoryMedia(publicData), compact=JSON.stringify(packed.snapshot);
  const versions=await tx`INSERT INTO portfolio_versions(github_id,snapshot,media_hashes)
    SELECT ${owner},${compact}::text::jsonb,${packed.hashes}::text[]
    WHERE NOT EXISTS(SELECT 1 FROM (SELECT snapshot FROM portfolio_versions WHERE github_id=${owner} ORDER BY id DESC LIMIT 1) latest WHERE latest.snapshot IN (${snapshot}::text::jsonb,${compact}::text::jsonb)) RETURNING id`;
  if(versions.length){
    if(packed.hashes.length)await tx`INSERT INTO portfolio_history_media(github_id,hash,data_url) SELECT ${owner},key,value FROM jsonb_each_text(${JSON.stringify(packed.media)}::text::jsonb) ON CONFLICT(github_id,hash) DO NOTHING`;
    await tx`DELETE FROM portfolio_versions WHERE github_id=${owner} AND id NOT IN (SELECT id FROM portfolio_versions WHERE github_id=${owner} ORDER BY id DESC LIMIT 20)`;
    await tx`DELETE FROM portfolio_history_media m WHERE m.github_id=${owner} AND NOT EXISTS(SELECT 1 FROM portfolio_versions v WHERE v.github_id=m.github_id AND m.hash=ANY(v.media_hashes))`;
  }
  await tx`UPDATE portfolios SET published=${snapshot}::text::jsonb,onboarding_step=NULL WHERE github_id=${owner} AND (published IS DISTINCT FROM ${snapshot}::text::jsonb OR onboarding_step IS NOT NULL)`;
  return String(row.username);
 });
}
