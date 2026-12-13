import {demoEnabled} from "../lib/demo-mode";
import {ThemeRoot} from "../components/theme-root";
import type { Metadata } from "next";
import "./globals.css";
import "./product.css";
import "./portfolio.css";
import "./visual-system.css";
export const metadata: Metadata = {title:{default:"Buildit — Developer portfolios",template:"%s | Buildit"},description:"Create a developer portfolio from your projects, experience and coding activity."};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><ThemeRoot/>{demoEnabled()&&<div style={{padding:"8px 16px",background:"#f5d895",color:"#382704",fontSize:13,textAlign:"center",fontWeight:700}}>LOCAL DEMO · All profiles, achievements, verification records and statistics are fictional test fixtures.</div>}{children}</body></html>}