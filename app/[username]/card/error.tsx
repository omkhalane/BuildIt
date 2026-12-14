"use client";
import Link from "next/link";
import {Brand} from "../../../components/brand";
export default function CardError({reset}:{error:Error&{digest?:string};reset:()=>void}){return <main className="service-failure"><Brand/><section className="panel"><h1>Developer card temporarily unavailable</h1><p>The public portfolio could not be loaded. Try again or explore other portfolios.</p><div className="button-row"><button onClick={reset}>Try again</button><Link className="button secondary" href="/explore">Explore portfolios</Link></div></section></main>}
