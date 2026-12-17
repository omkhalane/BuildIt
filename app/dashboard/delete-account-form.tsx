"use client";
import {useState} from "react";
import {SubmitButton} from "../../components/submit-button";
export function DeleteAccountForm({view,action}:{view:"profile"|"settings";action:(f:FormData)=>void|Promise<void>}){
 const [confirm,setConfirm]=useState("");
 return <form action={action}><input type="hidden" name="returnView" value={view}/><label>Type DELETE to confirm<input name="confirm" autoComplete="off" required pattern="DELETE" placeholder="DELETE" value={confirm} onChange={e=>setConfirm(e.target.value)} aria-describedby="delete-confirm-help"/></label><p id="delete-confirm-help" className="field-hint" role="status">{confirm==="DELETE"?"Confirmation entered. Deletion is permanent.":"Enter DELETE exactly to enable deletion."}</p><SubmitButton icon="trash" className="danger" pendingText="Deleting account…" disabled={confirm!=="DELETE"}>Permanently delete account</SubmitButton></form>
}
