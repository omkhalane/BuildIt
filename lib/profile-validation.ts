import {careerSchema,credentialSchema,linkSchema} from "./portfolio";
import {profileSection} from "./profile-navigation";
import {additionalEntrySchema,additionalKeys,type AdditionalSection} from "./profile-details";

export type ProfileIssue={index:number;field:string;message:string};
export function validateProfileEntries(section:string,entries:unknown[]):ProfileIssue[]{
 const schema=section==="experience"||section==="education"?careerSchema:section==="certifications"?credentialSchema:section==="links"?linkSchema:additionalKeys.includes(section as AdditionalSection)?additionalEntrySchema:null;
 if(!schema||entries.length>30)return [{index:-1,field:"",message:"Choose a valid section with no more than 30 entries."}];
 const issues:ProfileIssue[]=[];
 entries.forEach((entry,index)=>{
  const result=schema.safeParse(entry);
  if(!result.success){for(const issue of result.error.issues){const field=String(issue.path[0]??"");const message=field.endsWith("Url")||field==="url"?"Enter a valid http:// or https:// URL.":field==="title"||field==="label"?"Enter a "+(profileSection(section).label.toLowerCase()==="social links"?"link title":"title")+", up to 160 characters.":issue.message;issues.push({index,field,message})}return}
  const value=entry as Record<string,unknown>;
  const start=value.startDate||value.date,end=value.endDate;
  if(typeof start==="string"&&typeof end==="string"&&start&&end&&end<start)issues.push({index,field:"endDate",message:"End date must be on or after the start date."});
  if((value.current===true||value.noExpiry===true)&&end)issues.push({index,field:"endDate",message:"Clear the end date for an ongoing entry."});
  if(section==="testScores"){
   const numeric=(v:unknown)=>typeof v==="string"&&v.trim()!==""&&/^\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v));
   for(const key of ["score","maxScore"])if(value[key]!==undefined&&value[key]!==""&&!numeric(value[key]))issues.push({index,field:key,message:"Enter a non-negative numeric score."});
   if(numeric(value.maxScore)&&Number(value.maxScore)<=0)issues.push({index,field:"maxScore",message:"Maximum score must be greater than zero."});
   if(numeric(value.score)&&numeric(value.maxScore)&&Number(value.score)>Number(value.maxScore))issues.push({index,field:"score",message:"Score cannot exceed the maximum score."});
  }
  if(section==="recommendations"&&value.permissionConfirmed===false)issues.push({index,field:"permissionConfirmed",message:"Confirm permission before adding this recommendation."});
 });
 return issues;
}

export function duplicateProfileEntries(section:string,entries:unknown[]):number[]{
 const seen=new Set<string>(),duplicates:number[]=[];
 entries.forEach((value,i)=>{
  if(!value||typeof value!=="object")return;
  const e=value as Record<string,unknown>;
  const norm=(v:unknown)=>typeof v==="string"?v.trim().toLowerCase().replace(/\s+/g," "):"";
  let signature="";
  if(section==="links"&&typeof e.url==="string"){try{const u=new URL(e.url);u.hostname=u.hostname.toLowerCase();u.hash="";signature=u.href.replace(/\/$/,"")}catch{return}}
  else if(section==="languages")signature=norm(e.title);
  else {const name=norm(e.title??e.label);if(name)signature=JSON.stringify([name,norm(e.organization),norm(e.startDate??e.date),norm(e.endDate),norm(e.detail),norm(e.url)])}
  if(!signature)return;
  if(seen.has(signature))duplicates.push(i);else seen.add(signature);
 });
 return duplicates;
}
