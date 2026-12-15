import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
const prefix="ci-cap-http-";
const percentile=(samples,p)=>{const sorted=[...samples].sort((a,b)=>a-b);return Math.round(sorted[Math.ceil(sorted.length*p)-1]*100)/100};
// The real Next.js public profile route, backed by a disposable local PostgreSQL database.
// Never target a deployed site or a real database.
export async function httpCapacity(sql,origin){
 const uri=new URL(process.env.DATABASE_URL??"invalid:");
 if(process.env.TEST_DATABASE!=="1"||!["localhost","127.0.0.1","[::1]"].includes(uri.hostname)||uri.pathname!=="/buildit_test"||origin!=="http://127.0.0.1:3199")throw Error("Isolated local capacity test required");
 const [existing]=await sql`SELECT count(*)::int AS n FROM portfolios WHERE github_id LIKE 'ci-cap-http-%'`;
 assert.equal(existing.n,0,"Synthetic namespace already occupied");
 let previous=0;
 try{
 for(const count of [100,1000,10000]){
  await sql`INSERT INTO portfolios(github_id,username,draft,published,onboarding_step)
   SELECT id,id,profile||jsonb_build_object('bio','PRIVATE CAPACITY DRAFT'),profile,NULL
   FROM generate_series(${previous+1}::int,${count}::int) i
   CROSS JOIN LATERAL (SELECT ${prefix}||i AS id) identity
   CROSS JOIN LATERAL (SELECT jsonb_build_object('name','Capacity Developer '||i,'githubLogin',id,'headline','Synthetic profile','bio','Public capacity fixture','skills',jsonb_build_array('TypeScript'),'theme','minimal','projects','[]'::jsonb,'discoverable',false,'searchIndexEnabled',false,'analyticsEnabled',false) AS profile) fixture`;
  previous=count;
  const samples=[];const concurrency=20,requests=60;
  const started=performance.now();
  for(let offset=0;offset<requests;offset+=concurrency){
   await Promise.all(Array.from({length:concurrency},async(_,j)=>{
    const i=1+((offset+j)*997)%count,t=performance.now();
    const response=await fetch(origin+"/"+prefix+i,{redirect:"manual",signal:AbortSignal.timeout(30000)});
    const html=await response.text();
    assert.equal(response.status,200,"Published fixture must render");
    assert.ok(html.includes("Capacity Developer "+i));
    assert.ok(!html.includes("PRIVATE CAPACITY DRAFT"));
    samples.push(performance.now()-t);
   }));
  }
  console.log(JSON.stringify({http_capacity_accounts:count,requests,concurrency,errors:0,read_p50_ms:percentile(samples,.5),read_p95_ms:percentile(samples,.95),requests_per_second:Math.round(requests/(performance.now()-started)*100000)/100}));
 }
 await sql`UPDATE portfolios SET published=NULL WHERE github_id=${prefix+"1"}`;
 assert.equal((await fetch(origin+"/"+prefix+"1",{redirect:"manual"})).status,404,"Unpublished profile must not remain public");
 }finally{await sql`DELETE FROM portfolios WHERE github_id LIKE 'ci-cap-http-%'`}
}
