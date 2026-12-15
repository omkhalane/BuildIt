// Local operator command. Never logs credentials or user identifiers.
import {parseEnv} from "node:util";
import {readFileSync,statSync,readdirSync} from "node:fs";
import {homedir} from "node:os";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
import postgres from "postgres";
import {validateProduction} from "./production-env.mjs";
const file=resolve(process.argv[2]??join(homedir(),".config/getbuildit/production.env"));
const mode=process.argv[3]??"--audit";
if(!["--audit","--reset-empty"].includes(mode))throw Error("Expected --audit or --reset-empty");
if(statSync(file).mode&0o077)throw Error("Production configuration file must be chmod 600");
const env=parseEnv(readFileSync(file,"utf8"));
if(validateProduction(env).length||env.APP_URL!=="https://getbuildit.pages.dev")throw Error("Invalid BuildIt production configuration");
const target=new URL(env.DATABASE_URL);
const fingerprint=createHash("sha256").update(target.hostname+":"+target.port+target.pathname).digest("hex").slice(0,16);
const sql=postgres(env.DATABASE_URL,{max:1,prepare:false,connect_timeout:10});
try{
 await sql.begin(async tx=>{
  if(mode==="--audit")await tx`SET TRANSACTION READ ONLY`;
  await tx`SET LOCAL statement_timeout='30s'`;
  await tx`SET LOCAL lock_timeout='5s'`;
  const migrations=await tx`SELECT name,checksum FROM buildit_migrations ORDER BY name`;
  const expected=readdirSync(new URL("../db/",import.meta.url)).filter(n=>/^\d+_.*\.sql$/.test(n)).sort();
  const exact=migrations.length===expected.length&&expected.every((name,i)=>migrations[i].name===name&&migrations[i].checksum===createHash("sha256").update(readFileSync(new URL("../db/"+name,import.meta.url))).digest("hex"));
  if(!exact)throw Error("Schema checksum mismatch; apply reviewed migrations first");
  if(mode==="--reset-empty"){
   if(process.argv[4]!==fingerprint)throw Error("Reset requires matching target fingerprint from --audit");
   await tx`LOCK TABLE portfolios,account_sessions IN SHARE ROW EXCLUSIVE MODE`;
  }
  const [counts]=await tx`SELECT (SELECT count(*)::int FROM portfolios) AS accounts,(SELECT count(*)::int FROM account_sessions) AS sessions,(SELECT count(*)::int FROM portfolios WHERE published IS NOT NULL) AS published,(SELECT count(*)::int FROM portfolio_versions) AS versions,pg_database_size(current_database())::text AS database_bytes`;
  const [holds]=await tx`SELECT (SELECT count(*)::int FROM publication_suspensions) AS moderation_holds,(SELECT count(*)::int FROM moderation_audit) AS audit_records`;
  const budgets=await tx`SELECT kind,attempts FROM scheduled_daily_budget WHERE day=(now() AT TIME ZONE 'UTC')::date ORDER BY kind`;
  if(mode==="--reset-empty"){
   if(counts.accounts!==0||counts.sessions!==0||counts.versions!==0)throw Error("Database is not empty; refusing reset");
   await tx`DELETE FROM service_status_samples`;
   await tx`DELETE FROM scheduled_refresh_runs WHERE lease_until<=clock_timestamp()`;
  }
  console.log(JSON.stringify({target_fingerprint:fingerprint,migrations_verified:expected.length,counts,holds,daily_work:budgets,operation:mode==="--reset-empty"?"empty operational samples cleared; accounts, holds and quota counters not touched":"read-only"},null,2));
 });
}catch(error){console.error("Launch audit failed:",error instanceof Error&&["Schema checksum mismatch; apply reviewed migrations first","Reset requires matching target fingerprint from --audit","Database is not empty; refusing reset"].includes(error.message)?error.message:"database or configuration check failed");process.exitCode=1}finally{await sql.end()}
