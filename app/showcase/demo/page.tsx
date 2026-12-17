import type {Metadata} from "next";
import Link from "next/link";
import {Brand} from "../../../components/brand";
import {PortfolioView} from "../../../components/portfolio-view";
import {publicDemo,demoHandle} from "../../../lib/public-demo";
import {DemoAccounts} from "../../../components/demo-accounts";
import "./demo.css";
import {templates} from "../../../lib/templates";
export const metadata:Metadata={title:"John Doe — Example developer portfolio",description:"Explore a fictional BuildIt portfolio and its available templates.",robots:{index:false,follow:false}};
export default async function ShowcaseDemo({searchParams}:{searchParams:Promise<{template?:string}>}){
 const requested=(await searchParams).template;const selected=templates.find(t=>t.id===requested)??templates[0];const profile=publicDemo(selected.id);
 return <div className="public-demo"><header className="demo-showcase-bar"><div className="demo-showcase-top"><Brand/><div><strong>John Doe · Demo portfolio</strong><small>All identities, projects, experience and statistics are fictional. No accounts are connected.</small></div><Link className="button primary" href="/login">Create your portfolio</Link></div><nav className="demo-template-nav" aria-label="Demo portfolio templates">{templates.map(t=><Link key={t.id} href={"/showcase/demo?template="+t.id} aria-current={selected.id===t.id?"page":undefined}>{t.name}</Link>)}</nav></header><PortfolioView p={profile} username={demoHandle} sample demoSources={<DemoAccounts p={profile}/>}/></div>
}

