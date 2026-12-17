// Activate only after the new reader is live. Rollback expands references first.
import postgres from "postgres";
import {pathToFileURL} from "node:url";
export async function mediaMode(sql,enabled){
 await sql.begin(async tx=>{
  await tx`SET LOCAL lock_timeout='10s'`;
  await tx`SET LOCAL statement_timeout='120s'`;
  await tx`LOCK TABLE portfolios,portfolio_versions IN SHARE ROW EXCLUSIVE MODE`;
  const [current]=await tx`SELECT normalized FROM portfolio_storage_config WHERE singleton FOR UPDATE`;
  if(!current)throw Error("Media migration 052 is not installed");
  if(enabled){
   if(current.normalized)return;
   // Separate SQL statements make newly inserted media visible to validation triggers.
   await tx`CREATE TEMP TABLE buildit_media_backfill ON COMMIT DROP AS
    SELECT github_id,buildit_media_compact(github_id,draft) AS draft,buildit_media_compact(github_id,published) AS published FROM portfolios`;
   await tx`CREATE TEMP TABLE buildit_version_backfill ON COMMIT DROP AS
    SELECT id,buildit_media_compact(github_id,snapshot) AS snapshot FROM portfolio_versions`;
   await tx`UPDATE portfolio_storage_config SET normalized=true WHERE singleton`;
   await tx`UPDATE portfolios p SET draft=b.draft,published=b.published FROM buildit_media_backfill b
    WHERE p.github_id=b.github_id AND (p.draft IS DISTINCT FROM b.draft OR p.published IS DISTINCT FROM b.published)`;
   await tx`UPDATE portfolio_versions v SET snapshot=b.snapshot,media_hashes=buildit_media_hashes(b.snapshot) FROM buildit_version_backfill b WHERE v.id=b.id`;
  }else{
   // Full expansion makes rollback to the pre-normalization reader possible.
   await tx`UPDATE portfolio_storage_config SET normalized=false WHERE singleton`;
   await tx`UPDATE portfolios SET draft=buildit_read_draft(portfolios),published=buildit_read_published(portfolios)
    WHERE cardinality(draft_media_hashes)>0 OR cardinality(published_media_hashes)>0`;
   await tx`UPDATE portfolio_versions SET snapshot=buildit_history_hydrate(github_id,snapshot),media_hashes='{}' WHERE cardinality(media_hashes)>0`;
   await tx`DELETE FROM portfolio_history_media m WHERE NOT EXISTS(SELECT 1 FROM portfolios p WHERE p.github_id=m.github_id AND (m.hash=ANY(p.draft_media_hashes) OR m.hash=ANY(p.published_media_hashes))) AND NOT EXISTS(SELECT 1 FROM portfolio_versions v WHERE v.github_id=m.github_id AND m.hash=ANY(v.media_hashes))`;
  }
 });
}
async function main(){
 const mode=process.argv[2],url=new URL(process.env.DATABASE_URL??"invalid:");
 const local=["localhost","127.0.0.1","[::1]"].includes(url.hostname);
 if(mode==="--enable-test"){
  if(process.env.TEST_DATABASE!=="1"||!local||!(url.pathname==="/buildit_test"||(url.pathname==="/buildit_demo"&&process.env.BUILDIT_DEMO_MODE==="1")))throw Error("Isolated CI database required");
 }else if(mode==="--enable-production"){
  if(process.env.BUILDIT_CONFIRM_MEDIA_ACTIVATION!=="yes")throw Error("Explicit production media activation confirmation required");
  const release=process.env.BUILDIT_RELEASE??"";
  if(local||!["postgres:","postgresql:"].includes(url.protocol)||!/^[a-f0-9]{40}$/.test(release))throw Error("Production release and database required");
  const r=await fetch("https://getbuildit.pages.dev/api/health?media="+release,{cache:"no-store",signal:AbortSignal.timeout(15000)});
  if(!r.ok||r.headers.get("x-buildit-release")!==release||(await r.json()).status!=="ok")throw Error("Expected live release is not healthy; normalization not enabled");
 }else if(mode==="--disable-production"){
  if(local||!["postgres:","postgresql:"].includes(url.protocol)||process.env.BUILDIT_CONFIRM_MEDIA_ROLLBACK!=="yes")throw Error("Explicit production rollback confirmation required");
 }else throw Error("Expected --enable-test, --enable-production, or --disable-production");
 const sql=postgres(url.toString(),{max:1,prepare:false});
 try{await mediaMode(sql,mode!=="--disable-production");const [r]=await sql`SELECT normalized FROM portfolio_storage_config WHERE singleton`;console.log(JSON.stringify({normalized:r.normalized}))}finally{await sql.end()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
