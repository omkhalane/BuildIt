import {createHmac,timingSafeEqual} from "node:crypto";
import {z} from "zod";
import {db} from "./db";
export function validGithubSignature(body:Uint8Array,signature:string|null,secret:string){
 if(secret.length<32||!signature||!/^sha256=[0-9a-f]{64}$/.test(signature))return false;
 return timingSafeEqual(Buffer.from(signature.slice(7),"hex"),createHmac("sha256",secret).update(body).digest());
}
const payloadSchema=z.object({action:z.string().optional(),installation:z.object({id:z.number().int().positive()}),repository:z.object({owner:z.object({id:z.number().int().positive().max(Number.MAX_SAFE_INTEGER),type:z.literal("User")}),private:z.boolean().optional()})});
export function githubEventOwner(event:string,payload:unknown){
 if(event!=="push"&&event!=="repository")return null;
 const r=payloadSchema.safeParse(payload);if(!r.success)return null;
 if(event==="repository"&&!["created","deleted","edited","renamed","publicized","privatized","archived","unarchived","transferred"].includes(r.data.action??""))return null;
 return String(r.data.repository.owner.id);
}
// Only an existing opted-in account is eligible; never import event contents.
export async function enqueueGithubEvent(owner:string,delivery:string){
 return db().begin(async tx=>{
  const [p]=await tx`SELECT github_id FROM portfolios WHERE github_id=${owner} AND auto_sync AND suspended_at IS NULL AND NOT EXISTS(SELECT 1 FROM publication_suspensions h WHERE h.github_id=portfolios.github_id) FOR UPDATE`;
  if(!p)return false;
  const [inserted]=await tx`INSERT INTO github_webhook_deliveries(delivery_id,github_id) VALUES(${delivery}::uuid,${owner}) ON CONFLICT DO NOTHING RETURNING delivery_id`;
  if(!inserted)return false;
  await tx`UPDATE portfolios SET github_event_at=clock_timestamp() WHERE github_id=${owner}`;
  return true;
 });
}
