import {db} from "./db";
export type PublicProof={testimonials:{name:string;username:string;relationship:string;body:string}[];campuses:{name:string;attestedAt:string}[]};
export async function publicProof(owner:string):Promise<PublicProof>{
 const [row]=await db()`SELECT
 (SELECT coalesce(jsonb_agg(to_jsonb(t) - 'approved_at' ORDER BY t.approved_at DESC),'[]'::jsonb) FROM (
 SELECT p.published->>'name' AS name,p.username,t.relationship,t.body,t.approved_at FROM testimonials t JOIN portfolios p ON p.github_id=t.author_id
 WHERE t.recipient_id=${owner} AND t.approved_at IS NOT NULL AND p.published IS NOT NULL AND p.suspended_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM publication_suspensions h WHERE h.github_id=p.github_id)
 ORDER BY t.approved_at DESC LIMIT 20) t) AS testimonials,
 (SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.membership_attested_at DESC),'[]'::jsonb) FROM (
 SELECT c.name,m.membership_attested_at FROM campus_members m JOIN campuses c ON c.id=m.campus_id JOIN portfolios staff ON staff.github_id=c.owner_id
 WHERE m.github_id=${owner} AND m.membership_attestation_requested=true AND m.membership_attested_at IS NOT NULL AND staff.suspended_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM publication_suspensions h WHERE h.github_id=staff.github_id)
 ORDER BY m.membership_attested_at DESC LIMIT 10) c) AS campuses`;
 return {testimonials:(row?.testimonials??[]).map((r:Record<string,unknown>)=>({name:String(r.name),username:String(r.username),relationship:String(r.relationship),body:String(r.body)})),campuses:(row?.campuses??[]).map((r:Record<string,unknown>)=>({name:String(r.name),attestedAt:new Date(String(r.membership_attested_at)).toISOString()}))};
}
