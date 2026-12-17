import {demoEnabled} from "../lib/demo-mode";
import {ThemeRoot} from "../components/theme-root";
import {siteOrigin,siteDescription,siteSocialDescription,siteTitle,shareImage} from "../lib/seo";
import type { Metadata } from "next";
import "./globals.css";
import "./product.css";
import "./portfolio.css";
import "./visual-system.css";
import "./design-foundation.css";
import "./signal-system.css";
export const metadata:Metadata={title:{default:siteTitle,template:"%s | BuildIt"},metadataBase:new URL(siteOrigin()),description:siteDescription,applicationName:"BuildIt",creator:"BuildIt contributors",publisher:"BuildIt",category:"Developer tools",manifest:"/manifest.webmanifest",icons:{icon:[{url:"/favicon.ico",sizes:"16x16 32x32 48x48"},{url:"/brand.svg",type:"image/svg+xml"},{url:"/app-icon-192.png",sizes:"192x192",type:"image/png"}],apple:[{url:"/apple-touch-icon.png",sizes:"180x180",type:"image/png"}]},alternates:{types:{"application/rss+xml":"/rss.xml"}},robots:{index:true,follow:true,googleBot:{"max-image-preview":"large"}},openGraph:{type:"website",siteName:"BuildIt",title:siteTitle,description:siteSocialDescription,locale:"en_US",images:[shareImage]},twitter:{card:"summary_large_image",title:siteTitle,description:siteSocialDescription,images:[{url:shareImage.url,alt:shareImage.alt}]}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:`(()=>{try{let m;try{m=localStorage.getItem("buildit-theme")}catch{}if(!["light","dark","system"].includes(m))m=(document.cookie.match(/(?:^|;\\s*)buildit-theme=(system|light|dark)(?:;|$)/)||[])[1]||"system";document.documentElement.dataset.theme=m==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):m}catch{}})()`}}/></head><body><ThemeRoot/>{demoEnabled()&&<div style={{padding:"8px 16px",background:"#f5d895",color:"#382704",fontSize:13,textAlign:"center",fontWeight:700}}>LOCAL DEMO · All profiles, achievements, verification records and statistics are fictional test fixtures.</div>}{children}{/* Cloudflare Web Analytics */}<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({token:"4961f5b1ddd94e7284d114b147723d47"})}/>{/* End Cloudflare Web Analytics */}</body></html>}
