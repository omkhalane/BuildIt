"use client";
import Link from "next/link";
import {Icon} from "../../components/icon";
export default function WorkspaceError({error,reset}:{error:Error & {digest?:string};reset:()=>void}){return <main><section className="panel"><Icon name="warning"/><h1>This workspace page is temporarily unavailable</h1><p>Try again. If you were editing a form, check the saved draft before resubmitting.</p>{error.digest&&<p className="field-hint">Reference: <code>{error.digest}</code></p>}<div className="button-row"><button type="button" onClick={reset}>Try again</button><Link className="button secondary" href="/dashboard">Workspace overview</Link></div></section></main>}
