"use client";
import {useId} from "react";
import {organizations,schoolNames} from "../../lib/organizations";

export function OrganizationPicker({value,onChange,label="Organization",kind="company"}:{value:string;onChange:(s:string)=>void;label?:string;kind?:"company"|"school"|"issuer"}){
 const id=useId();
 const matches=organizations.filter(([name])=>kind==="school"?schoolNames.has(name):kind==="issuer"?!schoolNames.has(name):!schoolNames.has(name));
 return <div className="organization-picker"><label htmlFor={id}>{label}</label><input id={id} list={id+"-options"} value={value} maxLength={160} onChange={e=>onChange(e.target.value)} placeholder={kind==="school"?"Find or enter an institution":kind==="issuer"?"Find or enter an issuer":"Find or enter an organization"}/><datalist id={id+"-options"}>{matches.map(([name,domain])=><option key={name} value={name}>{domain}</option>)}</datalist></div>
}
