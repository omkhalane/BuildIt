"use client";
import {useEffect,useState,useRef} from "react";
import type {ProfileDraftAction} from "../../lib/profile-save-result";
import {SubmitButton} from "../../components/submit-button";

export function useUnsavedProfile(dirty:boolean){
 useEffect(()=>{
  if(!dirty)return;
  const beforeUnload=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=""};
  const confirmLink=(event:MouseEvent)=>{
   if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   if(!(event.target instanceof Element))return;
   const link=event.target.closest("a[href]");
   if(!(link instanceof HTMLAnchorElement)||link.target==="_blank"||link.hasAttribute("download"))return;
   if(link.origin===location.origin&&link.pathname===location.pathname&&link.search===location.search)return;
   if(!window.confirm("Leave without saving your profile changes?")){event.preventDefault();event.stopPropagation()}
  };
  // Chromium's Navigation API permits canceling same-document history traversals.
  // Older browsers still get standard link and beforeunload protection.
  const navigation=(window as unknown as {navigation?:EventTarget}).navigation;
  const confirmTraversal=(event:Event)=>{if((event as Event&{navigationType?:string}).navigationType==="traverse"&&event.cancelable&&!window.confirm("Leave without saving your profile changes?"))event.preventDefault()};
  navigation?.addEventListener("navigate",confirmTraversal);
  window.addEventListener("beforeunload",beforeUnload);
  document.addEventListener("click",confirmLink,true);
  return ()=>{navigation?.removeEventListener("navigate",confirmTraversal);window.removeEventListener("beforeunload",beforeUnload);document.removeEventListener("click",confirmLink,true)};
 },[dirty]);
}

export function useProfileDraftSave(action:ProfileDraftAction|undefined,initialRevision:string){
 const [revision,setRevision]=useState(initialRevision),[pending,setPending]=useState(false),[message,setMessage]=useState(""),[saved,setSaved]=useState(false);
 const busy=useRef(false);
 async function submit(form:FormData,onSuccess:()=>void){
  if(!action||busy.current)return;
  busy.current=true;setPending(true);setMessage("");setSaved(false);form.set("revision",revision);
  try{
   const result=await action(form);
   if(result.ok){setRevision(result.revision);onSuccess();setSaved(true)}
   else setMessage(result.message);
  }catch{setMessage("Could not confirm the save. Your edits are still here. Reconnect and retry.")}
  finally{busy.current=false;setPending(false)}
 }
 function clear(){setMessage("");setSaved(false)}
 return {pending,message,saved,submit,clear};
}
export function ProfileSaveBar({dirty,disabled=false,onReset,resetDisabled=false,children="Save changes",pending=false,error="",saved=false}:{dirty:boolean;disabled?:boolean;onReset?:()=>void;resetDisabled?:boolean;children?:React.ReactNode;pending?:boolean;error?:string;saved?:boolean}){
 return <><div className="profile-save-bar"><span role="status" className="field-hint">{pending?"Saving your draft…":dirty?"Unsaved changes":saved?"Draft saved. Publish to update your portfolio.":"Changes stay in your draft until published."}</span><div>{dirty&&onReset&&<button type="button" className="secondary compact" disabled={resetDisabled||pending} onClick={onReset}>Discard</button>}<SubmitButton icon="check" disabled={disabled||!dirty||pending} pendingText="Saving…">{pending?"Saving…":children}</SubmitButton></div></div>{error&&<p role="alert" className="notice error">{error}</p>}</>
}
