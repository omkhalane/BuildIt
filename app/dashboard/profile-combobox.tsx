"use client";
import {useId,useState} from "react";
import {Icon} from "../../components/icon";
export type Choice={value:string;label?:string};
export function ProfileCombobox({id,name,value,onChange,choices,placeholder,maxLength=160,required=false,invalid=false,describedBy,onEnter}:{id:string;name?:string;value:string;onChange:(v:string)=>void;choices:readonly Choice[];placeholder?:string;maxLength?:number;required?:boolean;invalid?:boolean;describedBy?:string;onEnter?:()=>void}){
 const listId=useId(),[open,setOpen]=useState(false),[active,setActive]=useState(-1);
 const matches=choices.filter((x,i,a)=>x.value&&a.findIndex(y=>y.value.toLowerCase()===x.value.toLowerCase())===i&&(x.value+" "+(x.label??"")).toLowerCase().includes(value.toLowerCase())).slice(0,12);
 function select(v:string){onChange(v.slice(0,maxLength));setOpen(false);setActive(-1)}
 return <div className="profile-combobox" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){setOpen(false);setActive(-1)}}}>
 <div className="profile-combobox-input"><input id={id} name={name} value={value} onChange={e=>{onChange(e.target.value);setOpen(true);setActive(-1)}} placeholder={placeholder} maxLength={maxLength} required={required} role="combobox" aria-autocomplete="list" aria-expanded={open&&matches.length>0} aria-controls={listId} aria-activedescendant={open&&active>=0&&matches[active]?listId+"-"+active:undefined} aria-invalid={invalid} aria-describedby={describedBy} onFocus={()=>{setOpen(true);setActive(-1)}} onKeyDown={e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setOpen(true);setActive(i=>Math.max(0,Math.min(matches.length-1,i+(e.key==="ArrowDown"?1:-1))))}else if(e.key==="Escape"&&open){e.preventDefault();setOpen(false);setActive(-1)}else if(e.key==="Enter"&&open&&active>=0&&matches[active]){e.preventDefault();select(matches[active].value)}else if(e.key==="Enter"&&onEnter){e.preventDefault();setOpen(false);onEnter()}}}/><Icon name="search" width="16"/></div>
 <ul id={listId} role="listbox" hidden={!open||!matches.length} className="profile-combobox-options">{matches.map((x,i)=><li key={x.value} id={listId+"-"+i} role="option" aria-selected={active===i} onPointerDown={e=>e.preventDefault()} onClick={()=>select(x.value)}>{x.value}{x.label&&<small>{x.label}</small>}</li>)}</ul>
 </div>
}
