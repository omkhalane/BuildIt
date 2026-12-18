import {careerSchema,credentialSchema,linkSchema} from "./portfolio";
import {additionalEntrySchema,additionalKeys,type AdditionalSection} from "./profile-details";

export type ProfileIssue={index:number;field:string;message:string};
export function validateProfileEntries(section:string,entries:unknown[]):ProfileIssue[]{
 const schema=section==="experience"||section==="education"?careerSchema:section==="certifications"?credentialSchema:section==="links"?linkSchema:additionalKeys.includes(section as AdditionalSection)?additionalEntrySchema:null;
 if(!schema||entries.length>30)return [{index:-1,field:"",message:"Choose a valid section with no more than 30 entries."}];
 const issues:ProfileIssue[]=[];
 entries.forEach((entry,index)=>{
  const result=schema.safeParse(entry);
  if(!result.success){for(const issue of result.error.issues){const field=String(issue.path[0]??"");const message=field.endsWith("Url")||field==="url"?"Enter a valid http:// or https:// URL.":field==="title"||field==="label"?"Enter a name, up to 160 characters.":issue.message;issues.push({index,field,message})}return}
  const value=entry as Record<string,unknown>;
  const start=value.startDate||value.date,end=value.endDate;
  if(typeof start==="string"&&typeof end==="string"&&start&&end&&end<start)issues.push({index,field:"endDate",message:"End date must be on or after the start date."});
  if(value.current===true&&end)issues.push({index,field:"endDate",message:"Clear the end date for an ongoing entry."});
 });
 return issues;
}
