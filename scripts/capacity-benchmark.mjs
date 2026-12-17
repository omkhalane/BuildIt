// Isolated SQL microbenchmark, never use production. No persistent user rows.
import postgres from "postgres";
import {performance} from "node:perf_hooks";
const uri=new URL(process.env.DATABASE_URL??"invalid:");
if(process.env.TEST_DATABASE!=="1"||!["localhost","127.0.0.1","[::1]"].includes(uri.hostname)||uri.pathname!=="/buildit_test")throw Error("Use only the isolated local buildit_test database with TEST_DATABASE=1");
const sql=postgres(uri.toString(),{max:1,prepare:false});
const percentile=(values,p)=>{const sorted=[...values].sort((a,b)=>a-b);return Math.round(sorted[Math.ceil(sorted.length*p)-1]*100)/100};
try{
 for(const count of [100,1000,10000])await sql.begin(async tx=>{
  await tx`SET LOCAL statement_timeout='90s'`;
  await tx`CREATE TEMP TABLE cap_accounts (LIKE portfolios INCLUDING ALL) ON COMMIT DROP`;
  await tx`CREATE TEMP TABLE cap_versions (LIKE portfolio_versions INCLUDING ALL) ON COMMIT DROP`;
  await tx`INSERT INTO cap_accounts(github_id,username,draft,published,onboarding_step,auto_sync)
   SELECT 'bench-'||i,'bench-'||i,p,p,NULL,i%10=0 FROM generate_series(1,${count}::int) i
   CROSS JOIN LATERAL (SELECT jsonb_build_object('name','Synthetic developer '||i,'githubLogin','bench-'||i,'headline','Developer','projects',
   (SELECT jsonb_agg(jsonb_build_object('id',j::text,'name','Project '||j,'description',(SELECT string_agg(md5(i::text||':'||j||':'||k),'') FROM generate_series(1,6) k),'url','https://example.com/'||i||'/'||j,'visible',true,'language','TypeScript','stars',j)) FROM generate_series(1,10) j),'skills',jsonb_build_array('TypeScript','PostgreSQL'),'discoverable',true,'available',true) AS p) fixture`;
  await tx`INSERT INTO cap_versions(github_id,snapshot) SELECT github_id,jsonb_set(published,'{headline}',to_jsonb('Version '||v)) FROM cap_accounts CROSS JOIN generate_series(1,3) v`;
  await tx`ANALYZE cap_accounts`;await tx`ANALYZE cap_versions`;
  const [storage]=await tx`SELECT pg_total_relation_size('pg_temp.cap_accounts') AS accounts_bytes,pg_total_relation_size('pg_temp.cap_versions') AS versions_bytes,(SELECT avg(pg_column_size(draft))::int FROM cap_accounts) AS average_draft_bytes`;
  const read=[],write=[];
  for(let n=0;n<40;n++){const id="bench-"+(1+(n*997)%count);const t=performance.now();const [r]=await tx`SELECT published FROM cap_accounts WHERE username=${id} AND suspended_at IS NULL`;if(!r?.published)throw Error("Missing synthetic profile");read.push(performance.now()-t)}
  for(let n=0;n<10;n++){const id="bench-"+(n+1);const t=performance.now();await tx`UPDATE cap_accounts SET draft=jsonb_set(draft,'{headline}',to_jsonb('Edited '||${n}::text)) WHERE github_id=${id}`;write.push(performance.now()-t)}
  console.log(JSON.stringify({synthetic_accounts:count,versions_per_account:3,projects_per_account:10,media:"none",accounts_bytes:Number(storage.accounts_bytes),versions_bytes:Number(storage.versions_bytes),average_draft_bytes:Number(storage.average_draft_bytes),read_p50_ms:percentile(read,.5),read_p95_ms:percentile(read,.95),write_p95_ms:percentile(write,.95)}));
 });
}finally{await sql.end()}
