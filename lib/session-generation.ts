import {randomUUID} from "node:crypto";
import {db} from "./db";
export async function issueGeneration(owner:string){
 return db().begin(async tx=>{
  await tx`INSERT INTO account_sessions(github_id,generation) VALUES(${owner},${randomUUID()}) ON CONFLICT DO NOTHING`;
  const [row]=await tx`SELECT generation FROM account_sessions WHERE github_id=${owner} FOR UPDATE`;
  if(!row)throw new Error("Session issuance raced account deletion");
  return String(row.generation);
 });
}
export async function validGeneration(owner:string,generation:unknown){
 if(typeof generation!=="string"||!/^[0-9a-f-]{36}$/i.test(generation))return false;
 const [row]=await db()`WITH touch AS (UPDATE account_sessions SET last_seen_on=(now() AT TIME ZONE 'UTC')::date WHERE github_id=${owner} AND generation::text=${generation} AND last_seen_on<(now() AT TIME ZONE 'UTC')::date RETURNING github_id) SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${generation}`;
 return Boolean(row);
}
