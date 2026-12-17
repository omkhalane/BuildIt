import {demoEnabled} from "../lib/demo-mode";
import {ThemeRoot} from "../components/theme-root";
import {siteOrigin,siteDescription} from "../lib/seo";
import type { Metadata } from "next";
import "./globals.css";
import "./product.css";
import "./portfolio.css";
import "./visual-system.css";
import "./design-foundation.css";
export const metadata: Metadata = {title:{default:"BuildIt — Developer portfolios",template:"%s | BuildIt"},metadataBase:new URL(siteOrigin()),description:siteDescription,applicationName:"BuildIt",alternates:{types:{"application/rss+xml":"/rss.xml"}},openGraph:{type:"website",siteName:"BuildIt",title:"BuildIt — Developer portfolios",description:siteDescription,images:[{url:"/social-card.png",width:1200,height:630,alt:"BuildIt developer portfolio"}]},twitter:{card:"summary_large_image",title:"BuildIt — Developer portfolios",description:siteDescription,images:["/social-card.png"]}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:`(()=>{try{let m;try{m=localStorage.getItem("buildit-theme")}catch{}if(!["light","dark","system"].includes(m))m=(document.cookie.match(/(?:^|;\\s*)buildit-theme=(system|light|dark)(?:;|$)/)||[])[1]||"system";document.documentElement.dataset.theme=m==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):m}catch{}})()`}}/></head><body><ThemeRoot/>{demoEnabled()&&<div style={{padding:"8px 16px",background:"#f5d895",color:"#382704",fontSize:13,textAlign:"center",fontWeight:700}}>LOCAL DEMO · All profiles, achievements, verification records and statistics are fictional test fixtures.</div>}{children}</body></html>}