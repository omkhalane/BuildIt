import {cache} from "react";
import {publicProof} from "./social-proof";
import {verifiedProviders} from "./verification";
import {db} from "./db";import {normalizeUsername} from "./username";import {notFound} from "next/navigation";import {portfolioSchema,publicSnapshot} from "./portfolio";
import {safeServiceLog} from "./service-log";
export const readPublished=cache(async(username:string)=>{const name=normalizeUsername(username);if(!name)return null;const [row]=await db()`SELECT github_id,buildit_read_published(portfolios) AS published FROM portfolios WHERE username=${name} AND published IS NOT NULL AND suspended_at IS NULL AND NOT EXISTS(SELECT 1 FROM publication_suspensions h WHERE h.github_id=portfolios.github_id)`;const p=portfolioSchema.safeParse(row?.published);if(!p.success){if(row)safeServiceLog("public-draft",p.error);return null}return {owner:String(row.github_id),snapshot:publicSnapshot(p.data)}});
export const readPublic=cache(async(username:string)=>{const record=await readPublished(username);if(!record)return null;const {owner,snapshot}=record;
 const [proof,verified,social]=await Promise.all([snapshot.leetcode?db()`SELECT handle FROM leetcode_connections WHERE github_id=${owner} AND handle=${snapshot.leetcode.metrics.handle} AND verified_at=${snapshot.leetcode.verifiedAt}::timestamptz AND expires_at>now()`:Promise.resolve([]),verifiedProviders(owner,snapshot),publicProof(owner)]);
 return {...snapshot,leetcode:proof.length?snapshot.leetcode:null,verifiedProviders:verified,socialProof:social}
});
export async function loadPublic(username:string){const p=await readPublic(username);if(!p)notFound();return p}
