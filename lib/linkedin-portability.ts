import {fetchWithoutRedirect} from "./provider-http";
import {z} from "zod";
import {boundedText} from "./bounded-body";
import {emptyLinkedIn,linkedinSnapshot,type LinkedInSnapshot} from "./linkedin-import";
import {exchangeLinkedInCode,type LinkedInConfig} from "./linkedin-oauth";
export const careerDomains=["PROFILE","POSITIONS","EDUCATION","SKILLS","CERTIFICATIONS"] as const;
export type CareerDomain=typeof careerDomains[number];
const snapshotPage=z.object({elements:z.array(z.object({snapshotDomain:z.string(),snapshotData:z.array(z.record(z.string(),z.unknown())).max(500)})).max(1),paging:z.object({start:z.number().int().nonnegative().optional(),links:z.array(z.object({rel:z.string(),href:z.string()})).max(20).optional()}).optional()});
const endpoint="https://api.linkedin.com/rest/memberSnapshotData";
export class LinkedInPortabilityError extends Error{constructor(public readonly kind:"denied"|"pending"|"failed"){super("LinkedIn portability "+kind)}}
type Row=Record<string,unknown>;
type Rows=Record<CareerDomain,Row[]>;
async function readDomain(token:string,domain:CareerDomain,signal:AbortSignal):Promise<{rows:Row[];unavailable:boolean}>{
 const rows:Row[]=[];let start=0;
 for(let page=0;page<10;page++){
  const url=new URL(endpoint);url.search=new URLSearchParams({q:"criteria",domain,start:String(start)}).toString();
  const response=await fetchWithoutRedirect(url,{headers:{Authorization:"Bearer "+token,"Linkedin-Version":"202312","X-Restli-Protocol-Version":"2.0.0",Accept:"application/json"},cache:"no-store",signal});
  if(response.status===401||response.status===403)throw new LinkedInPortabilityError("denied");
  const raw=await boundedText(response,1_000_000);
  if(!response.ok){
   if([400,404].includes(response.status)){const error=z.object({message:z.string()}).safeParse(JSON.parse(raw));if(error.success&&/no data found for this memberid/i.test(error.data.message))return {rows,unavailable:rows.length===0}}
   throw new LinkedInPortabilityError("failed");
  }
  const data=snapshotPage.parse(JSON.parse(raw));
  if(data.elements.length===0)return {rows,unavailable:rows.length===0};
  const item=data.elements[0];if(item.snapshotDomain!==domain)throw new LinkedInPortabilityError("failed");
  if(item.snapshotData.length===0)return {rows,unavailable:rows.length===0};
  rows.push(...item.snapshotData);if(rows.length>1000)throw new LinkedInPortabilityError("failed");
  const next=data.paging?.links?.find(x=>x.rel==="next");
  if(next){const u=new URL(next.href,endpoint);const n=u.searchParams.get("start");if(u.origin!=="https://api.linkedin.com"||u.pathname!=="/rest/memberSnapshotData"||u.username||u.password||u.hash||u.searchParams.get("domain")!==domain||u.searchParams.get("q")!=="criteria"||!n||!/^\d{1,5}$/.test(n)||Number(n)<=start)throw new LinkedInPortabilityError("failed");start=Number(n)}
  else return {rows,unavailable:rows.length===0};
 }
 throw new LinkedInPortabilityError("failed");
}
const field=(r:Row,...names:string[])=>{for(const name of names){const value=Object.entries(r).find(([key])=>key.trim().toLowerCase()===name)?.[1];if(typeof value==="string"&&value.trim())return value.trim()}return ""};
const cut=(s:string,n=160)=>s.slice(0,n);
const period=(r:Row)=>cut([field(r,"started on","start date","start"),field(r,"finished on","end date","end")].filter(Boolean).join(" – "));
function entry(r:Row,kind:"positions"|"education"|"certifications"){
 const title=kind==="positions"?field(r,"title"):kind==="education"?field(r,"degree name","degree","school name"):field(r,"name","certification name");
 const organization=kind==="positions"?field(r,"company name","company"):kind==="education"?field(r,"school name","school"):field(r,"authority","issuing organization","organization");
 return {title:cut(title),organization:cut(organization),period:period(r),description:cut(field(r,"description","notes"),2000)};
}
export function mapCareerSnapshot(domains:Rows):LinkedInSnapshot{
 const p=domains.PROFILE[0];if(!p||![field(p,"first name"),field(p,"last name"),field(p,"headline"),field(p,"summary")].some(Boolean))throw new LinkedInPortabilityError("pending");
 const list=(rows:Row[],kind:Parameters<typeof entry>[1])=>rows.map(r=>entry(r,kind)).filter(x=>x.title).slice(0,30);
 return linkedinSnapshot.parse({...emptyLinkedIn(),headline:cut(field(p,"headline")),summary:cut(field(p,"summary"),3000),location:cut(field(p,"geo location","location")),experience:list(domains.POSITIONS,"positions"),education:list(domains.EDUCATION,"education"),skills:[...new Set(domains.SKILLS.map(r=>cut(field(r,"name","skill name"),60)).filter(Boolean))].slice(0,30),certifications:list(domains.CERTIFICATIONS,"certifications"),portability:{name:cut([field(p,"first name"),field(p,"last name")].filter(Boolean).join(" "))},visible:false});
}
export function wouldLoseUnavailableCareerData(previous:LinkedInSnapshot|null,unavailable:CareerDomain[]){
 if(!previous)return false;
 return unavailable.some(d=>d==="POSITIONS"?previous.experience.length>0:d==="EDUCATION"?previous.education.length>0:d==="SKILLS"?previous.skills.length>0:d==="CERTIFICATIONS"?previous.certifications.length>0:false);
}
export async function fetchLinkedInCareer(c:LinkedInConfig,code:string){
 const token=await exchangeLinkedInCode(c,code);
 const signal=AbortSignal.timeout(40000);
 const result=await Promise.all(careerDomains.map(async domain=>({domain,...await readDomain(token,domain,signal)})));
 const rows=Object.fromEntries(result.map(x=>[x.domain,x.rows])) as Rows;
 return {snapshot:mapCareerSnapshot(rows),unavailable:result.filter(x=>x.unavailable).map(x=>x.domain)};
}
