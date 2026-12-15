import {db} from "./db";
import {portfolioSchema,publicSnapshot} from "./portfolio";
// Lock the account so simultaneous publish requests cannot duplicate versions.
export async function publishPortfolio(owner:string){
 return db().begin(async tx=>{
  const [row]=await tx`SELECT username,draft,suspended_at,onboarding_step,published IS NOT NULL AS published FROM portfolios WHERE github_id=${owner} FOR UPDATE`;
  if(!row)return null;
  if(!row.published&&row.onboarding_step!==null&&Number(row.onboarding_step)<4)return "ONBOARDING";
  const [suspended]=await tx`SELECT github_id FROM publication_suspensions WHERE github_id=${owner}`;
  if(row.suspended_at||suspended)return "SUSPENDED";
  const snapshot=JSON.stringify(publicSnapshot(portfolioSchema.parse(row.draft)));
  const versions=await tx`INSERT INTO portfolio_versions(github_id,snapshot)
    SELECT ${owner},${snapshot}::text::jsonb
    WHERE (SELECT snapshot FROM portfolio_versions WHERE github_id=${owner} ORDER BY id DESC LIMIT 1)
          IS DISTINCT FROM ${snapshot}::text::jsonb RETURNING id`;
  if(versions.length)await tx`DELETE FROM portfolio_versions WHERE github_id=${owner} AND id NOT IN (SELECT id FROM portfolio_versions WHERE github_id=${owner} ORDER BY id DESC LIMIT 20)`;
  await tx`UPDATE portfolios SET published=${snapshot}::text::jsonb,onboarding_step=NULL WHERE github_id=${owner} AND (published IS DISTINCT FROM ${snapshot}::text::jsonb OR onboarding_step IS NOT NULL)`;
  return String(row.username);
 });
}
