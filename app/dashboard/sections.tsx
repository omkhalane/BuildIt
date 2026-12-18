"use client";
import {useState,useId} from "react";
import {OrganizationPicker} from "./organization-picker";
import {Icon} from "../../components/icon";
import {ProfileSaveBar,useUnsavedProfile} from "./profile-form";
import {validateProfileEntries} from "../../lib/profile-validation";
import {coreCareerSections,profileSection} from "../../lib/profile-navigation";
import {roles} from "./profile-editor";
import type {Portfolio} from "../../lib/portfolio";
import {additionalKeys,additionalSections,type AdditionalSection} from "../../lib/profile-details";

type Sections=Pick<Portfolio,"experience"|"education"|"certifications"|"links"|"additionalProfile">;
type Entry={title?:string;label?:string;organization?:string;[key:string]:string|boolean|string[]|undefined};
type Field={key:string;label:string;type?:"long"|"date"|"url"|"check"|"organization"|"media";options?:string[];suggestions?:string[];required?:boolean};
const field=(key:string,label:string,type?:Field["type"],required=false):Field=>({key,label,type,required});
const mediaFields=[field("skills","Related skills (comma separated)"),field("mediaUrl","Media or document link","url"),field("media","Upload images","media")];
const dates=[field("startDate","Start date","date"),field("endDate","End date (or expected)","date"),field("current","Currently here","check")];
const organization=field("organization","Organization","organization");
const definitions:Record<string,{label:string;fields:Field[]}>={
 experience:{label:"Work experience",fields:[{...field("title","Job title",undefined,true),suggestions:roles},organization,field("organizationUrl","Company website","url"),field("location","Location"),{key:"locationType",label:"Location type",options:["On-site","Hybrid","Remote"]},{key:"employmentType",label:"Employment type",options:["Full-time","Part-time","Internship","Contract","Freelance","Apprenticeship","Temporary","Self-employed"]},{...field("jobSource","How did you find this role?"),suggestions:["Company website","LinkedIn","Referral","Campus placement","Recruiter","Job board","Other"]},...dates,field("period","Custom date range (optional)"),field("description","Role, responsibilities & highlights","long"),...mediaFields]},
 education:{label:"Education",fields:[{...field("title","Degree or qualification",undefined,true),suggestions:["B.Tech","B.E.","B.Sc.","BCA","M.Tech","M.E.","M.Sc.","MCA","MBA","PhD","Diploma","High school"]},field("organization","School or university","organization"),field("organizationUrl","Institution website","url"),{...field("fieldOfStudy","Field of study"),suggestions:["Computer Engineering","Computer Science","Information Technology","Software Engineering","Data Science","Electrical Engineering","Mechanical Engineering","Business Administration"]},...dates,field("period","Custom date range (optional)"),field("grade","Grade / CGPA"),field("activities","Activities & societies","long"),field("description","Description","long"),...mediaFields]},
 certifications:{label:"Licenses & certifications",fields:[field("label","Credential name",undefined,true),field("organization","Issuing organization","organization"),field("organizationUrl","Issuer website","url"),field("startDate","Issue date","date"),field("endDate","Expiration date (optional)","date"),field("credentialId","Credential ID"),field("url","Credential URL","url"),...mediaFields]},
 links:{label:"Connected profiles & links",fields:[{...field("label","Platform or link title",undefined,true),suggestions:["GitHub","GitLab","LinkedIn","LeetCode","Codeforces","CodeChef","AtCoder","HackerRank","Personal website","Blog","DEV","Stack Overflow","Other"]},field("url","Public URL","url",true)]}
};
const extras:Record<AdditionalSection,[string,string,string]>={
 services:["Service","Provider or business","Specialty"],careerBreaks:["Career break","Organization (optional)","Reason"],featured:["Featured item","Publisher or source","Content type"],courses:["Course","Institution","Course number"],recommendations:["Recommender","Organization","Relationship"],volunteering:["Role","Organization","Cause"],publications:["Publication title","Publisher","Authors"],patents:["Patent title","Patent office","Patent number"],awards:["Award","Issuer","Associated role or activity"],testScores:["Test name","Testing body","Score"],languages:["Language","Institution (optional)","Proficiency"],influences:["Person or topic","Organization (optional)","Why they inspire you"],organizations:["Organization name","Organization (optional)","Position"],causes:["Cause","Organization (optional)","Area of impact"]
};
for(const key of additionalKeys){const [title,org,detail]=extras[key];definitions[key]={label:additionalSections[key],fields:[{...field("title",title,undefined,true),suggestions:key==="languages"?["English","Hindi","Marathi","Spanish","French","German","Japanese","Mandarin","Arabic","Portuguese"]:key==="careerBreaks"?["Career transition","Further education","Family care","Personal leave","Health","Travel","Other"]:undefined},field("organization",org,"organization"),{...field("detail",detail),suggestions:key==="languages"?["Native or bilingual","Full professional","Professional working","Limited working","Elementary"]:key==="featured"?["Website","Article","Project","Video","Document","Presentation"]:key==="recommendations"?["Manager","Colleague","Mentor","Client","Teacher","Peer"]:undefined},field("date","Date","date"),field("endDate","End date","date"),field("description",key==="recommendations"?"Recommendation (publish only with permission)":"Description","long"),field("url","Related link","url")]}}

function MediaEditor({images,onChange,onBusy}:{images:string[];onChange:(images:string[])=>void;onBusy:(busy:boolean)=>void}){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 async function upload(file?:File){if(!file||images.length>=3)return;setError("");if(file.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type)){setError("Choose a JPEG, PNG or WebP image under 5 MB.");return}setBusy(true);onBusy(true);try{const bitmap=await createImageBitmap(file);try{if(bitmap.width*bitmap.height>25000000)throw Error();const canvas=document.createElement("canvas");canvas.width=640;canvas.height=360;const context=canvas.getContext("2d");if(!context)throw Error();context.fillStyle="#fff";context.fillRect(0,0,640,360);const scale=Math.min(640/bitmap.width,360/bitmap.height);context.drawImage(bitmap,(640-bitmap.width*scale)/2,(360-bitmap.height*scale)/2,bitmap.width*scale,bitmap.height*scale);let image=canvas.toDataURL("image/jpeg",.75);if(image.length>120000)image=canvas.toDataURL("image/jpeg",.4);if(image.length>120000)throw Error();onChange([...images,image]);}finally{bitmap.close()}}catch{setError("Image could not be processed. Try a smaller image.")}finally{setBusy(false);onBusy(false)}}
 return <div className="field-span"><div className="project-gallery">{images.map((image,i)=><div key={i}><img src={image} alt={"Attachment "+(i+1)} width={320} height={180}/><button type="button" className="icon-button" aria-label={"Remove image "+(i+1)} title="Remove image" onClick={()=>onChange(images.filter((_,j)=>i!==j))}><Icon name="trash" width="16"/></button></div>)}</div><label className="button secondary compact upload-label"><Icon name="plus" width="16"/>{busy?"Processing…":"Upload image"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||images.length>=3} onChange={e=>{void upload(e.target.files?.[0]);e.currentTarget.value=""}}/></label><small className="field-hint">Up to 3 images per entry; shared 512 KB portfolio media limit.</small>{error&&<p role="alert">{error}</p>}</div>
}

function SectionEditor({section,initial,action}:{section:string;initial:Entry[];action:(f:FormData)=>Promise<void>}) {
 const [entries,setEntries]=useState(initial),[active,setActive]=useState<number|null>(null),[attempted,setAttempted]=useState(false),[uploadBusy,setUploadBusy]=useState(false),id=useId();
 const {fields}=definitions[section];
 const dirty=JSON.stringify(entries)!==JSON.stringify(initial);
 const issues=validateProfileEntries(section,entries);
 useUnsavedProfile(dirty);
 const change=(i:number,key:string,value:string|boolean|string[])=>setEntries(old=>old.map((entry,j)=>i===j?{...entry,[key]:value,...(key==="current"&&value===true?{endDate:""}:{})}:entry));
 const add=()=>{const next=section==="links"?{label:"",url:""}:section==="certifications"?{label:"",url:""}:section==="experience"||section==="education"?{title:"",organization:"",period:"",description:""}:{title:""};setEntries(old=>[...old,next]);setActive(entries.length);setAttempted(false)};
 const reset=()=>{setEntries(initial);setActive(null);setAttempted(false)};
 const remove=(i:number)=>{setEntries(old=>old.filter((_,j)=>i!==j));setActive(null);setAttempted(false)};
 const label=profileSection(section).label,icon=profileSection(section).icon;
 return <section className="panel profile-panel" id={section}><form action={action} className="career-editor profile-form" noValidate onSubmit={e=>{if(issues.length||uploadBusy){e.preventDefault();setAttempted(true);const first=issues[0]?.index;if(first!==undefined&&first>=0)setActive(first)}}}>
 <input type="hidden" name="section" value={section}/><input type="hidden" name="sections" value={JSON.stringify(entries)}/>
 <div className="profile-list-heading"><span className="field-hint">{entries.length} / 30 entries</span><button type="button" className="secondary compact" disabled={entries.length>=30||uploadBusy} onClick={add}><Icon name="plus" width="16"/> Add entry</button></div>
 {!entries.length&&<div className="profile-empty"><span className="feature-icon"><Icon name={icon}/></span><h2>No {label.toLowerCase()} yet</h2><p>Add your first entry to this section.</p><button type="button" onClick={add}><Icon name="plus" width="16"/> Add entry</button></div>}
 <div className="profile-entry-list">{entries.map((item,i)=>{
 const expanded=active===i,entryIssues=issues.filter(issue=>issue.index===i);
 return <div className={"profile-entry"+(expanded?" editing":"")} key={i}>
 <div className="profile-entry-header"><button type="button" className="profile-entry-toggle" aria-expanded={expanded} aria-controls={id+"-entry-"+i} disabled={uploadBusy} onClick={()=>{setActive(expanded?null:i);setAttempted(false)}}><span className="profile-entry-icon"><Icon name={icon}/></span><span><strong>{item.title||item.label||"New entry"}</strong><small>{[item.organization,item.detail||item.startDate||item.date].filter(Boolean).join(" · ")||"No additional details"}</small></span><Icon name="chevron" className={expanded?"entry-open":""} width="16"/></button><button type="button" className="icon-button profile-entry-remove" aria-label={"Remove "+(item.title||item.label||"entry")} title="Remove entry" disabled={uploadBusy} onClick={()=>{if(window.confirm("Remove this entry from your draft? Save changes to confirm."))remove(i)}}><Icon name="trash" width="17"/></button></div>
 {attempted&&!expanded&&entryIssues.length>0&&<span className="field-error">This entry needs attention.</span>}
 <div id={id+"-entry-"+i} hidden={!expanded}>{expanded&&<div className="profile-entry-fields"><div className="profile-form-grid">{fields.map(f=>{
 const value=String(item[f.key]??""),controlId=id+"-"+i+"-"+f.key,error=attempted?entryIssues.find(issue=>issue.field===f.key)?.message:undefined;
 if(f.type==="organization")return <OrganizationPicker key={f.key} value={value} label={f.label} kind={section==="education"||section==="courses"?"school":section==="certifications"?"issuer":"company"} onChange={v=>change(i,f.key,v)}/>;
 if(f.type==="media")return <MediaEditor key={f.key} images={Array.isArray(item[f.key])?item[f.key] as string[]:[]} onChange={v=>change(i,f.key,v)} onBusy={setUploadBusy}/>;
 if(f.type==="check")return <label key={f.key} className="project-choice field-span"><input type="checkbox" checked={item[f.key]===true} onChange={e=>change(i,f.key,e.target.checked)}/>{f.label}</label>;
 const shared={id:controlId,"aria-invalid":Boolean(error),"aria-describedby":error?controlId+"-error":undefined,value,onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>)=>change(i,f.key,e.target.value)};
 return <div key={f.key} className={f.type==="long"||f.type==="url"||f.key==="skills"||f.key==="period"?"field-span":""}><label htmlFor={controlId}>{f.label}{f.required&&<span className="required-mark"> *</span>}</label>{f.type==="long"?<textarea {...shared} maxLength={2000} rows={4}/>:f.options?<select {...shared}><option value="">Select…</option>{value&&!f.options.includes(value)&&<option value={value}>{value}</option>}{f.options.map(v=><option key={v}>{v}</option>)}</select>:<><input {...shared} type={f.type==="date"?"month":f.type==="url"?"url":"text"} required={f.required} disabled={f.key==="endDate"&&item.current===true} maxLength={f.type==="url"?2048:f.key==="skills"?600:160} placeholder={f.type==="url"?"https://…":f.key==="skills"?"React, TypeScript, SQL":undefined} list={f.suggestions?controlId+"-options":undefined}/>{f.suggestions&&<datalist id={controlId+"-options"}>{f.suggestions.map(v=><option key={v} value={v}/>)}</datalist>}</>}{f.type==="long"&&<span className="field-hint profile-counter">{value.length} / 2000</span>}{error&&<span id={controlId+"-error"} className="field-error">{error}</span>}</div>
 })}</div><div className="profile-entry-footer"><button type="button" className="secondary compact" disabled={uploadBusy} onClick={()=>{if(entryIssues.length){setAttempted(true);return}setActive(null);setAttempted(false)}}><Icon name="check" width="16"/> Done editing</button></div></div>}</div>
 </div>
 })}</div>
 {attempted&&issues.length>0&&<p className="notice error" role="alert">Check the highlighted fields before saving. {issues[0].message}</p>}
 <ProfileSaveBar dirty={dirty} disabled={uploadBusy} resetDisabled={uploadBusy} onReset={reset}/>
 </form></section>
}
export function CareerEditor({initial,action,section}:{initial:Sections;action:(f:FormData)=>Promise<void>;section:string}){
 const key=section as typeof coreCareerSections[number];
 if(coreCareerSections.includes(key))return <SectionEditor section={section} initial={initial[key]} action={action}/>;
 if(additionalKeys.includes(section as AdditionalSection))return <SectionEditor section={section} initial={initial.additionalProfile?.[section as AdditionalSection]??[]} action={action}/>;
 return null
}
