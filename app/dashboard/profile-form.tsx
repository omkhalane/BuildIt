"use client";
import {useEffect} from "react";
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
  window.addEventListener("beforeunload",beforeUnload);
  document.addEventListener("click",confirmLink,true);
  return ()=>{window.removeEventListener("beforeunload",beforeUnload);document.removeEventListener("click",confirmLink,true)};
 },[dirty]);
}

export function ProfileSaveBar({dirty,disabled=false,onReset,resetDisabled=false,children="Save changes"}:{dirty:boolean;disabled?:boolean;onReset?:()=>void;resetDisabled?:boolean;children?:React.ReactNode}){
 return <div className="profile-save-bar"><span role="status" className="field-hint">{dirty?"Unsaved changes":"Changes stay in your draft until published."}</span><div>{dirty&&onReset&&<button type="button" className="secondary compact" disabled={resetDisabled} onClick={onReset}>Discard</button>}<SubmitButton icon="check" disabled={disabled||!dirty} pendingText="Saving…">{children}</SubmitButton></div></div>
}
