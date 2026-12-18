"use client";
import {useState,useId,useRef} from "react";
import {RelatedSkills} from "./related-skills";
import {ProfileCombobox} from "./profile-combobox";
import {OrganizationPicker} from "./organization-picker";
import {Icon} from "../../components/icon";
import type {ProfileDraftAction} from "../../lib/profile-save-result";
import {portfolioMediaLimit} from "../../lib/media-budget";
import {ProfileSaveBar,useUnsavedProfile,useProfileDraftSave} from "./profile-form";
import {duplicateProfileEntries,validateProfileEntries} from "../../lib/profile-validation";
import {coreCareerSections,profileSection} from "../../lib/profile-navigation";
import {roles} from "./profile-editor";
import type {Portfolio} from "../../lib/portfolio";
import {additionalKeys,additionalSections,type AdditionalSection} from "../../lib/profile-details";

type Sections=Pick<Portfolio,"experience"|"education"|"certifications"|"links"|"additionalProfile">;
type Entry={title?:string;label?:string;organization?:string;[key:string]:string|boolean|string[]|undefined};
type Field={key:string;label:string;type?:"long"|"date"|"url"|"check"|"organization"|"media"|"number";options?:string[];suggestions?:string[];required?:boolean};
const field=(key:string,label:string,type?:Field["type"],required=false):Field=>({key,label,type,required});
const mediaFields=[field("skills","Related skills (comma separated)"),field("mediaUrl","Media or document link","url"),field("media","Upload images","media")];
const dates=[field("startDate","Start date","date"),field("endDate","End date (or expected)","date"),field("current","Currently here","check")];
const organization=field("organization","Organization","organization");
const definitions:Record<string,{label:string;fields:Field[]}>={
 experience:{label:"Work experience",fields:[{...field("title","Job title",undefined,true),suggestions:roles},organization,field("organizationUrl","Company website","url"),field("location","Location"),{key:"locationType",label:"Location type",options:["On-site","Hybrid","Remote"]},{key:"employmentType",label:"Employment type",options:["Full-time","Part-time","Internship","Contract","Freelance","Apprenticeship","Temporary","Self-employed"]},{...field("jobSource","How did you find this role?"),suggestions:["Company website","LinkedIn","Referral","Campus placement","Recruiter","Job board","Other"]},...dates.map(f=>f.key==="current"?{...f,label:"Currently working here"}:f),field("description","Role, responsibilities & highlights","long"),...mediaFields]},
 education:{label:"Education",fields:[{...field("title","Degree or qualification",undefined,true),suggestions:["B.Tech","B.E.","B.Sc.","BCA","M.Tech","M.E.","M.Sc.","MCA","MBA","PhD","Diploma","High school"]},field("organization","School or university","organization"),field("organizationUrl","Institution website","url"),{...field("fieldOfStudy","Field of study"),suggestions:["Computer Engineering","Computer Science","Information Technology","Software Engineering","Data Science","Electrical Engineering","Mechanical Engineering","Business Administration"]},...dates.map(f=>f.key==="current"?{...f,label:"Currently studying here"}:f),field("grade","Grade / CGPA"),field("activities","Activities & societies","long"),field("description","Description","long"),...mediaFields]},
 certifications:{label:"Licenses & certifications",fields:[field("label","Credential name",undefined,true),field("organization","Issuing organization","organization"),field("organizationUrl","Issuer website","url"),field("startDate","Issue date","date"),field("endDate","Expiration date","date"),field("noExpiry","This credential does not expire","check"),field("credentialId","Credential ID"),field("url","Credential URL","url"),...mediaFields]},
 links:{label:"Connected profiles & links",fields:[{...field("label","Platform or link title",undefined,true),suggestions:["GitHub","GitLab","LinkedIn","LeetCode","Codeforces","CodeChef","AtCoder","HackerRank","Personal website","Blog","DEV","Stack Overflow","Other"]},field("url","Public URL","url",true)]}
};
const options=(key:string,label:string,options:string[]):Field=>({key,label,options});
const title=(label:string,suggestions?:string[]):Field=>({...field("title",label,undefined,true),suggestions});
const org=(label:string)=>field("organization",label,"organization");
const detail=(label:string)=>field("detail",label);
const date=(label:string)=>field("date",label,"date");
const description=(label="Description")=>field("description",label,"long");
const link=(label="Reference URL")=>field("url",label,"url");
const range=(startLabel="Start date")=>[date(startLabel),field("endDate","End date","date"),field("current","Ongoing","check")];
const extras:Record<AdditionalSection,Field[]>={
 services:[title("Service"),org("Business or provider"),detail("Specialty"),description("Service description"),link("Service website")],
 careerBreaks:[title("Reason",["Career transition","Further education","Family care","Personal leave","Travel","Other"]),...range(),description("Context (optional)")],
 featured:[title("Featured item"),options("detail","Content type",["Website","Article","Project","Video","Document","Presentation"]),org("Publisher or source"),link("Item URL"),description("Summary")],
 courses:[title("Course"),org("Institution"),detail("Course number"),options("status","Completion",["In progress","Completed"]),date("Completion or expected date"),description("What you learned"),link("Course URL")],
 recommendations:[title("Recommender"),org("Organization"),options("detail","Relationship",["Manager","Colleague","Mentor","Client","Teacher","Peer"]),date("Recommendation date"),description("Recommendation"),field("permissionConfirmed","I have permission to share this recommendation","check"),link("Reference URL")],
 volunteering:[title("Role"),org("Organization"),detail("Cause"),...range(),description("Contributions"),link("Organization website")],
 publications:[title("Publication title"),org("Publisher or journal"),detail("Authors"),date("Publication date"),field("identifier","DOI or identifier"),link("Publication URL"),description("Abstract or summary")],
 patents:[title("Patent title"),field("jurisdiction","Jurisdiction"),org("Patent office"),detail("Patent or application number"),options("status","Status",["Filed","Pending","Granted"]),date("Filing or publication date"),link("Patent URL"),description("Summary")],
 awards:[title("Award"),org("Issuer"),detail("Associated role or activity"),date("Award date"),description(),link("Evidence URL")],
 testScores:[title("Test name",["GRE","GMAT","SAT","ACT","IELTS","TOEFL","GATE","JEE Main","JEE Advanced"]),org("Testing body"),field("score","Score","number"),field("maxScore","Maximum score","number"),date("Test date"),description("Additional context"),link("Score verification URL")],
 languages:[title("Language",["English","Hindi","Marathi","Spanish","French","German","Japanese","Mandarin","Arabic","Portuguese","Tamil","Telugu","Gujarati","Bengali","Kannada","Korean","Italian","Russian","Dutch"]),options("detail","Proficiency",["Native or bilingual","Full professional","Professional working","Limited working","Elementary"])],
 influences:[title("Person or topic"),description("Why they inspire you"),link("Reference URL")],
 organizations:[title("Organization name"),detail("Position or membership"),...range(),description(),link("Organization website")],
 causes:[title("Cause",["Education","Environment","Open source","Accessibility","Health","Community development","Human rights","Science and technology"]),org("Supporting organization"),detail("Area of impact"),description("How you contribute"),link("Cause website")]
};
for(const key of additionalKeys)definitions[key]={label:additionalSections[key],fields:extras[key]};
// Older drafts keep their original values. Show legacy fields only when populated.
const legacyFields=[org("Existing organization"),detail("Existing details"),date("Existing date"),field("endDate","Existing end date","date"),description("Existing description"),link("Existing link"),field("period","Existing custom date range")];
function entryFields(section:string,item:Entry,fields:Field[]){return [...fields,...legacyFields.filter(f=>item[f.key]&&!fields.some(x=>x.key===f.key)&&(additionalKeys.includes(section as AdditionalSection)||f.key==="period"))]}

function MediaEditor({images,onChange,onBusy,remaining}:{images:string[];remaining:number;onChange:(images:string[])=>void;onBusy:(busy:boolean)=>void}){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 async function upload(file?:File){if(!file||images.length>=3)return;setError("");if(file.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type)){setError("Choose a JPEG, PNG or WebP image under 5 MB.");return}setBusy(true);onBusy(true);try{const bitmap=await createImageBitmap(file);try{if(bitmap.width*bitmap.height>25000000)throw Error();const canvas=document.createElement("canvas");canvas.width=640;canvas.height=360;const context=canvas.getContext("2d");if(!context)throw Error();context.fillStyle="#fff";context.fillRect(0,0,640,360);const scale=Math.min(640/bitmap.width,360/bitmap.height);context.drawImage(bitmap,(640-bitmap.width*scale)/2,(360-bitmap.height*scale)/2,bitmap.width*scale,bitmap.height*scale);let image=canvas.toDataURL("image/jpeg",.75);if(image.length>120000)image=canvas.toDataURL("image/jpeg",.4);if(image.length>120000)throw Error();if(image.length>remaining){setError("Not enough portfolio media space. Remove an image first.");return}onChange([...images,image]);}finally{bitmap.close()}}catch{setError("Image could not be processed. Try a smaller image.")}finally{setBusy(false);onBusy(false)}}
 return <div className="field-span"><div className="project-gallery">{images.map((image,i)=><div key={i}><img src={image} alt={"Attachment "+(i+1)} width={320} height={180}/><button type="button" className="icon-button" aria-label={"Remove image "+(i+1)} title="Remove image" onClick={()=>onChange(images.filter((_,j)=>i!==j))}><Icon name="trash" width="16"/></button></div>)}</div><label className="button secondary compact upload-label"><Icon name="plus" width="16"/>{busy?"Processing…":"Upload image"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||images.length>=3} onChange={e=>{void upload(e.target.files?.[0]);e.currentTarget.value=""}}/></label><small className="field-hint">Up to 3 images per entry; shared 512 KB limit. {Math.floor(remaining/1024)} KB remaining.</small>{error&&<p role="alert">{error}</p>}</div>
}

function SectionEditor({section,initial,action,revision,mediaUsed}:{section:string;initial:Entry[];action:ProfileDraftAction;revision:string;mediaUsed:number}) {
 const [entries,setEntries]=useState(initial),[active,setActive]=useState<number|null>(null),[attempted,setAttempted]=useState(false),[uploadBusy,setUploadBusy]=useState(false),id=useId();
 const {fields}=definitions[section];
 const [baseline,setBaseline]=useState(initial);
 const saver=useProfileDraftSave(action,revision);
 const formRef=useRef<HTMLFormElement>(null);
 const [rowKeys,setRowKeys]=useState(()=>initial.map((_,i)=>"initial-"+i));
 const serial=useRef(initial.length);
 const focusInvalid=()=>requestAnimationFrame(()=>formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
 const mediaSize=(rows:Entry[])=>rows.reduce((n,e)=>n+(Array.isArray(e.media)?e.media.reduce((sum,image)=>sum+image.length,0):0),0);
 const remaining=Math.max(0,Math.max(portfolioMediaLimit,mediaUsed)-mediaUsed+mediaSize(initial)-mediaSize(entries));
 const dirty=JSON.stringify(entries)!==JSON.stringify(baseline);
 const issues=validateProfileEntries(section,entries),duplicates=duplicateProfileEntries(section,entries);
 useUnsavedProfile(dirty||saver.pending);
 const change=(i:number,key:string,value:string|boolean|string[])=>{saver.clear();setEntries(old=>old.map((entry,j)=>i===j?{...entry,[key]:value,...((key==="current"||key==="noExpiry")&&value===true?{endDate:""}:{})}:entry));};
 const add=()=>{const next=section==="links"?{label:"",url:""}:section==="certifications"?{label:"",url:""}:section==="experience"||section==="education"?{title:"",organization:"",period:"",description:""}:section==="recommendations"?{title:"",permissionConfirmed:false}:{title:""};setEntries(old=>[...old,next]);setRowKeys(old=>[...old,"new-"+(++serial.current)]);setActive(entries.length);setAttempted(false);saver.clear()};
 const reset=()=>{setEntries(baseline);setRowKeys(baseline.map(()=> "row-"+(++serial.current)));setActive(null);setAttempted(false);saver.clear()};
 const remove=(i:number)=>{setEntries(old=>old.filter((_,j)=>i!==j));setRowKeys(old=>old.filter((_,j)=>i!==j));setActive(null);setAttempted(false);saver.clear()};
 function move(i:number,delta:number){const j=i+delta;if(j<0||j>=entries.length)return;const swap=<T,>(a:T[])=>{const next=[...a];[next[i],next[j]]=[next[j],next[i]];return next};setEntries(swap);setRowKeys(swap);setActive(j);saver.clear()}
 const label=profileSection(section).label,icon=profileSection(section).icon;
 const names:Record<string,string>={experience:"role",education:"education",certifications:"certification",links:"link",services:"service",careerBreaks:"career break",featured:"featured item",courses:"course",recommendations:"recommendation",volunteering:"volunteer role",publications:"publication",patents:"patent",awards:"award",testScores:"test score",languages:"language",influences:"influence",organizations:"organization",causes:"cause"};
 const addLabel="Add "+names[section];
 return <section className="panel profile-panel" id={section}><form ref={formRef} className="career-editor profile-form" noValidate onSubmit={e=>{e.preventDefault();if(issues.length||uploadBusy){setAttempted(true);const first=issues[0]?.index;if(first!==undefined&&first>=0){setActive(first);focusInvalid()}return}void saver.submit(new FormData(e.currentTarget),()=>{setBaseline(entries);setAttempted(false);setActive(null)})}}><fieldset className="profile-fields" disabled={saver.pending}>
 <input type="hidden" name="section" value={section}/><input type="hidden" name="sections" value={JSON.stringify(entries)}/>
 {entries.length>0&&<div className="profile-list-heading"><span className="field-hint">{entries.length} / 30 entries</span><button type="button" className="secondary compact" disabled={entries.length>=30||uploadBusy} onClick={add}><Icon name="plus" width="16"/> {addLabel}</button></div>}
 {!entries.length&&<div className="profile-empty"><span className="feature-icon"><Icon name={icon}/></span><h2>No {label.toLowerCase()} yet</h2><button type="button" onClick={add}><Icon name="plus" width="16"/> {addLabel}</button></div>}
 <div className="profile-entry-list">{entries.map((item,i)=>{
 const expanded=active===i,entryIssues=issues.filter(issue=>issue.index===i);
 return <div className={"profile-entry"+(expanded?" editing":"")} key={rowKeys[i]}>
 <div className="profile-entry-header"><button type="button" className="profile-entry-toggle" aria-expanded={expanded} aria-controls={id+"-entry-"+i} disabled={uploadBusy} onClick={()=>{setActive(expanded?null:i);setAttempted(false)}}><span className="profile-entry-icon"><Icon name={icon}/></span><span><strong>{item.title||item.label||"New entry"}</strong><small>{[item.organization,item.detail||item.startDate||item.date].filter(Boolean).join(" · ")||"No additional details"}</small></span><Icon name="chevron" className={expanded?"entry-open":""} width="16"/></button><button type="button" className="icon-button profile-move-up" title="Move up" aria-label={"Move "+(item.title||item.label||"entry")+" up"} disabled={i===0||uploadBusy} onClick={()=>move(i,-1)}><Icon name="chevron" width="15"/></button><button type="button" className="icon-button profile-move-down" title="Move down" aria-label={"Move "+(item.title||item.label||"entry")+" down"} disabled={i===entries.length-1||uploadBusy} onClick={()=>move(i,1)}><Icon name="chevron" width="15"/></button><button type="button" className="icon-button profile-entry-remove" aria-label={"Remove "+(item.title||item.label||"entry")} title="Remove entry" disabled={uploadBusy} onClick={()=>{if(window.confirm("Remove this entry from your draft? Save changes to confirm."))remove(i)}}><Icon name="trash" width="17"/></button></div>
 {duplicates.includes(i)&&<p className="field-hint profile-duplicate">Possible duplicate. Keep it only if this is a separate record.</p>}{attempted&&!expanded&&entryIssues.length>0&&<span className="field-error">This entry needs attention.</span>}
 <div id={id+"-entry-"+i} hidden={!expanded}>{expanded&&<div className="profile-entry-fields"><div className="profile-form-grid">{entryFields(section,item,fields).map(f=>{
 const value=String(item[f.key]??""),controlId=id+"-"+i+"-"+f.key,error=attempted?entryIssues.find(issue=>issue.field===f.key)?.message:undefined;
 if(f.type==="organization")return <OrganizationPicker key={f.key} value={value} label={f.label} kind={section==="education"||section==="courses"?"school":section==="certifications"?"issuer":"company"} onChange={v=>change(i,f.key,v)}/>;
 if(f.key==="skills")return <RelatedSkills key={f.key} value={value} onChange={v=>change(i,f.key,v)}/>;
 if(f.type==="media")return <MediaEditor key={f.key} images={Array.isArray(item[f.key])?item[f.key] as string[]:[]} onChange={v=>change(i,f.key,v)} onBusy={setUploadBusy} remaining={remaining}/>;
 if(f.type==="check")return <label key={f.key} className="project-choice field-span"><input type="checkbox" checked={item[f.key]===true} aria-invalid={!!error} aria-describedby={error?controlId+"-error":undefined} onChange={e=>change(i,f.key,e.target.checked)}/>{f.label}{error&&<span id={controlId+"-error"} className="field-error">{error}</span>}</label>;
 const shared={id:controlId,"aria-invalid":Boolean(error),"aria-describedby":error?controlId+"-error":undefined,value,onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>)=>change(i,f.key,e.target.value)};
 return <div key={f.key} className={f.type==="long"||f.type==="url"||f.key==="skills"||f.key==="period"?"field-span":""}><label htmlFor={controlId}>{f.label}{f.required&&<span className="required-mark"> *</span>}</label>{f.type==="long"?<textarea {...shared} maxLength={2000} rows={4}/>:f.options?<select {...shared}><option value="">Select…</option>{value&&!f.options.includes(value)&&<option value={value}>{value}</option>}{f.options.map(v=><option key={v}>{v}</option>)}</select>:f.suggestions?<ProfileCombobox id={controlId} value={value} choices={f.suggestions.map(value=>({value}))} onChange={v=>change(i,f.key,v)} required={f.required} invalid={!!error} describedBy={error?controlId+"-error":undefined}/>:<><input {...shared} type={f.type==="date"?"month":f.type==="url"?"url":f.type==="number"?"number":"text"} min={f.type==="number"?0:undefined} step={f.type==="number"?"any":undefined} required={f.required} disabled={f.key==="endDate"&&(item.current===true||item.noExpiry===true)} maxLength={f.type==="url"?2048:f.key==="skills"?600:160} placeholder={f.type==="url"?"https://…":f.key==="skills"?"React, TypeScript, SQL":undefined}/></>}{f.type==="long"&&<span className="field-hint profile-counter">{value.length} / 2000</span>}{error&&<span id={controlId+"-error"} className="field-error">{error}</span>}</div>
 })}</div><div className="profile-entry-footer"><button type="button" className="secondary compact" disabled={uploadBusy} onClick={()=>{if(entryIssues.length){setAttempted(true);focusInvalid();return}setActive(null);setAttempted(false)}}><Icon name="check" width="16"/> Done editing</button></div></div>}</div>
 </div>
 })}</div>
 {attempted&&issues.length>0&&<p className="notice error" role="alert">Check the highlighted fields before saving. {issues[0].message}</p>}
 </fieldset><ProfileSaveBar dirty={dirty} disabled={uploadBusy} resetDisabled={uploadBusy} onReset={reset} pending={saver.pending} error={saver.message} saved={saver.saved}/>
 </form></section>
}
export function CareerEditor({initial,action,section,revision,mediaUsed}:{initial:Sections;action:ProfileDraftAction;section:string;revision:string;mediaUsed:number}){
 const key=section as typeof coreCareerSections[number];
 if(coreCareerSections.includes(key))return <SectionEditor section={section} initial={initial[key]} action={action} revision={revision} mediaUsed={mediaUsed}/>;
 if(additionalKeys.includes(section as AdditionalSection))return <SectionEditor section={section} initial={initial.additionalProfile?.[section as AdditionalSection]??[]} action={action} revision={revision} mediaUsed={mediaUsed}/>;
 return null
}
