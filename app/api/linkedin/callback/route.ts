import {auth} from "../../../../auth";
import {db} from "../../../../lib/db";
import {linkedinConfig,fetchLinkedInProfile,type LinkedInMode} from "../../../../lib/linkedin-oauth";
import {fetchLinkedInCareer,LinkedInPortabilityError,wouldLoseUnavailableCareerData} from "../../../../lib/linkedin-portability";
import {emptyLinkedIn,linkedinSnapshot} from "../../../../lib/linkedin-import";
import {portfolioSchema} from "../../../../lib/portfolio";
import {createHash} from "node:crypto";
import {NextResponse} from "next/server";
import {revalidatePath} from "next/cache";
export const runtime="nodejs";export const dynamic="force-dynamic";export const maxDuration=60;
export async function GET(request:Request){
 const defaultConfig=linkedinConfig()??linkedinConfig("portability");if(!defaultConfig)return new Response("Integration disabled",{status:503});
 const finish=(v:string)=>{const r=NextResponse.redirect(defaultConfig.origin+"/dashboard/sources?linkedin="+v+"#linkedin",303);r.headers.set("Cache-Control","no-store");r.headers.set("Referrer-Policy","no-referrer");return r};
 const s=await auth();if(!s?.user.githubId)return finish("oauthFailed");
 const id=s.user.githubId,u=new URL(request.url),state=u.searchParams.get("state")??"",code=u.searchParams.get("code")??"";
 if(!/^[a-f0-9]{64}$/.test(state))return finish("oauthFailed");
 const hash=createHash("sha256").update(state).digest("hex");
 const [allowed]=await db()`UPDATE linkedin_oauth_states SET consumed_at=now() WHERE github_id=${id} AND state_hash=${hash} AND consumed_at IS NULL AND expires_at>now() RETURNING mode`;
 if(!allowed)return finish("oauthFailed");
 const mode:LinkedInMode=allowed.mode==="portability"?"portability":"basic";
 const cleanup=async()=>{await db()`DELETE FROM linkedin_oauth_states WHERE github_id=${id} AND state_hash=${hash}`};
 const c=linkedinConfig(mode);if(!c||!code||code.length>4000||u.searchParams.has("error")){await cleanup();return finish(mode==="portability"?"portabilityDenied":"oauthFailed")}
 try{
  const career=mode==="portability"?await fetchLinkedInCareer(c,code):null;
  const profile=mode==="basic"?await fetchLinkedInProfile(c,code):null;
  const saved=await db().begin(async tx=>{
   const [row]=await tx`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${id} AND suspended_at IS NULL FOR UPDATE`;if(!row)return "oauthFailed";
   const [stateRow]=await tx`DELETE FROM linkedin_oauth_states WHERE github_id=${id} AND state_hash=${hash} AND mode=${mode} AND consumed_at IS NOT NULL AND expires_at>now() RETURNING github_id`;if(!stateRow)return "oauthFailed";
   const p=portfolioSchema.parse(row.draft);
   if(career&&wouldLoseUnavailableCareerData(p.linkedin,career.unavailable))return "portabilityPending";
   const snapshot=linkedinSnapshot.parse(career?career.snapshot:{...p.linkedin??emptyLinkedIn(),oauth:profile,visible:false,importedAt:new Date().toISOString()});
   await tx`UPDATE portfolios SET draft=jsonb_set(draft,'{linkedin}',${JSON.stringify(snapshot)}::text::jsonb),updated_at=now() WHERE github_id=${id}`;
   return career?(career.unavailable.length?"portabilityPartial":"portabilityImported"):"oauthImported";
  });
  revalidatePath("/dashboard/sources");revalidatePath("/dashboard/preview");return finish(saved);
 }catch(e){await cleanup();return finish(mode==="portability"?(e instanceof LinkedInPortabilityError&&e.kind==="denied"?"portabilityDenied":e instanceof LinkedInPortabilityError&&e.kind==="pending"?"portabilityPending":"portabilityFailed"):"oauthFailed")}
}
