"use client";
import {useState} from "react";
import {Icon} from "./icon";
export function GitHubSignIn(){const [pending,setPending]=useState(false),[error,setError]=useState(false);
async function start(){if(pending)return;setPending(true);setError(false);try{
 const res=await fetch("/api/auth/csrf",{credentials:"same-origin",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw new Error("Authentication unavailable");
 const value:unknown=await res.json();
 if(!value||typeof value!=="object"||!("csrfToken" in value)||typeof value.csrfToken!=="string"||!value.csrfToken||value.csrfToken.length>512)throw new Error("Invalid CSRF response");
 const form=document.createElement("form");form.method="POST";form.action="/api/auth/signin/github";form.hidden=true;
 for(const [name,text] of [["csrfToken",value.csrfToken],["callbackUrl",window.location.origin+"/dashboard"]]){const input=document.createElement("input");input.type="hidden";input.name=name;input.value=text;form.append(input)}
 document.body.append(form);form.submit();
 }catch{setPending(false);setError(true)}}
 return <div><button type="button" className="primary full-width" disabled={pending} onClick={start}><Icon name="github"/>{pending?"Redirecting…":"Continue with GitHub"}</button>{error&&<p role="alert" className="notice error">GitHub sign-in could not start. Try again in a moment.</p>}<noscript><p><a href="/api/auth/signin?callbackUrl=%2Fdashboard">Open GitHub sign-in</a></p></noscript></div>
}
