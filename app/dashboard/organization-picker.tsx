"use client";
import {ProfileCombobox} from "./profile-combobox";
import {useId} from "react";
import {organizations,schoolNames} from "../../lib/organizations";

export function OrganizationPicker({value,onChange,label="Organization",kind="company"}:{value:string;onChange:(s:string)=>void;label?:string;kind?:"company"|"school"|"issuer"}){
 const id=useId();
 const matches=organizations.filter(([name])=>kind==="school"?schoolNames.has(name):kind==="issuer"?!schoolNames.has(name):!schoolNames.has(name));
 return <div className="organization-picker"><label htmlFor={id}>{label}</label><ProfileCombobox id={id} value={value} onChange={onChange} choices={matches.map(([value,label])=>({value,label}))} placeholder={kind==="school"?"Find or enter an institution":kind==="issuer"?"Find or enter an issuer":"Find or enter an organization"}/></div>
}
