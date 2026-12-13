import Link from "next/link";
import {Brand} from "../components/brand";
export default function NotFound(){return <main className="service-failure"><Brand/><section className="panel"><h1>Page not found</h1><p>The link may be incorrect, private, removed or unpublished.</p><div className="button-row"><Link className="button primary" href="/">Home</Link><Link className="button secondary" href="/explore">Explore portfolios</Link><Link href="/showcase/demo">View demo portfolio</Link></div></section></main>}
