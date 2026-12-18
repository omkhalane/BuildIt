"use client";
import {useId,useState} from "react";
import {Icon} from "../../components/icon";
import {ProfileCombobox} from "./profile-combobox";
import {tech} from "./profile-editor";
export function RelatedSkills({value,onChange}:{value:string;onChange:(v:string)=>void}){
 const id=useId(),[input,setInput]=useState(""),[error,setError]=useState("");
 const skills=value.split(",").map(v=>v.trim()).filter(Boolean);
 function add(){const v=input.trim();if(!v)return;if(v.includes(",")||skills.some(s=>s.toLowerCase()===v.toLowerCase())){setError("Choose one new skill.");return}const next=[...skills,v].join(", ");if(next.length>600){setError("Related skills are limited to 600 characters.");return}onChange(next);setInput("");setError("")}
 return <div className="field-span"><label htmlFor={id}>Related skills</label><div className="skill-entry profile-related-skills"><ProfileCombobox id={id} value={input} onChange={v=>{setInput(v);setError("")}} choices={tech.map(value=>({value}))} placeholder="Search or enter a skill" maxLength={60} onEnter={add}/><button type="button" className="icon-button" title="Add related skill" aria-label="Add related skill" disabled={!input.trim()} onClick={add}><Icon name="plus"/></button></div>{error&&<p role="alert" className="field-error">{error}</p>}<div className="chips">{skills.map((skill,i)=><span className="skill-tag" key={i}>{skill}<button type="button" aria-label={"Remove related skill "+skill} onClick={()=>onChange(skills.filter((_,j)=>i!==j).join(", "))}><Icon name="close" width="13"/></button></span>)}</div></div>
}
