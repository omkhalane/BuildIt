"use client";
import {useEffect,useId,useState} from "react";import type {Portfolio} from "../lib/portfolio";import {Icon,type IconName} from "./icon";
export type ProfilePanel={id:string;label:string;icon:IconName;sections:{id:string;content:React.ReactNode}[]};
export function ProfilePanels({groups,preview=false,composition}:{groups:ProfilePanel[];preview?:boolean;composition?:Portfolio["appearance"]["composition"]}){
 const uid=useId(),[active,setActive]=useState(groups[0]?.id??"");const shown=groups.find(g=>g.id===active)??groups[0];
 const panelId=(id:string)=>preview?uid+"-"+id:id;
 useEffect(()=>{if(preview)return;const apply=()=>{const hash=window.location.hash.slice(1);const group=groups.find(g=>g.id===hash||g.sections.some(s=>s.id===hash));if(group)setActive(group.id);else if(!hash)setActive(groups[0]?.id??"")};apply();window.addEventListener("hashchange",apply);window.addEventListener("popstate",apply);return()=>{window.removeEventListener("hashchange",apply);window.removeEventListener("popstate",apply)}},[groups,preview]);
 if(!shown)return null;
 return <><noscript><style>{".pf-panel[hidden]{display:block!important}.pf-switcher{display:none!important}"}</style></noscript><div className={"pf-panel-layout pf-panel-layout-"+(composition??"default")}><nav className="pf-switcher" aria-label="Portfolio sections">{groups.map(g=><button key={g.id} type="button" aria-controls={panelId(g.id)} aria-pressed={shown.id===g.id} onClick={()=>{setActive(g.id);if(!preview&&window.location.hash!=="#"+g.id)window.history.pushState(null,"","#"+g.id)}}><Icon name={g.icon} width="17"/><span>{g.label}</span></button>)}</nav><div className="pf-content pf-panel-content">{groups.map(g=><div key={g.id} id={panelId(g.id)} hidden={shown.id!==g.id} className="pf-panel">{g.sections.map(s=><div key={s.id} id={preview?undefined:s.id} className="portfolio-section">{s.content}</div>)}</div>)}</div></div></>
}
