import Link from "next/link";
import type {ReactNode} from "react";
import {Brand} from "./brand";
import {sourceRepository} from "../lib/seo";

export function MarketingFrame({children}:{children:ReactNode}){
 return <div className="signal-page">
  <a href="#marketing-content" className="signal-skip">Skip to content</a>
  <header className="signal-header"><Brand/><nav aria-label="Main navigation"><Link href="/features">Features</Link><Link href="/showcase">Walkthrough</Link></nav><a className="signal-star" href={sourceRepository}><span aria-hidden="true">☆</span> Star us on GitHub</a></header>
  <main id="marketing-content" tabIndex={-1}>{children}</main>
  <footer className="signal-footer"><Brand/><nav aria-label="Footer navigation"><Link href="/features">Features</Link><Link href="/showcase">Walkthrough</Link><Link href="/privacy">Privacy</Link><a href={sourceRepository}>Source code</a></nav></footer>
 </div>
}
