"use client";
import Link from "next/link";
import {Brand} from "../components/brand";
import {Icon} from "../components/icon";
export default function ErrorPage({error,reset}:{error:Error & {digest?:string};reset:()=>void}){return <main className="service-failure"><Brand/><section className="panel"><Icon name="warning"/><h1>This service is temporarily unavailable</h1><p>Your request could not be completed. Try again or return home. Do not enter sensitive information in an error report.</p>{error.digest&&<p className="field-hint">Reference: <code>{error.digest}</code></p>}<div className="button-row"><button type="button" onClick={reset}>Try again</button><Link className="button secondary" href="/">Home</Link><Link href="/showcase/demo">View demo portfolio</Link></div></section></main>}
