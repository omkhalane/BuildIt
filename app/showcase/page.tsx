import Link from "next/link";
import {MarketingFrame} from "../../components/marketing-frame";
import {publicPageMetadata,marketingMedia,walkthrough,videoSchemaData,jsonLd} from "../../lib/seo";
export const metadata=publicPageMetadata(walkthrough.title,walkthrough.description,"/showcase");
export default function Showcase(){return <MarketingFrame>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(videoSchemaData())}}/>
 <div className="signal-intro signal-video-intro"><span className="signal-kicker">BuildIt walkthrough</span><h1>From your work to your portfolio.</h1><p>{walkthrough.description}</p></div>
 <figure className="signal-video"><video controls playsInline preload="metadata" poster={marketingMedia.poster} width="960" height="540" aria-label="BuildIt illustrated developer portfolio walkthrough"><source src={marketingMedia.video} type="video/mp4"/><track kind="captions" src="/media/buildit-walkthrough.vtt" srcLang="en" label="English" default/>Your browser does not support embedded video. <a href={marketingMedia.video}>Download the walkthrough.</a></video><figcaption>12-second silent product illustration using fictional profiles and metrics. Nothing is connected or published.</figcaption></figure>
 <section className="signal-transcript"><h2>Walkthrough transcript</h2><ol><li><strong>0:00 – 0:04 · Connect and review your work.</strong><p>The example workspace shows public projects, a coding rating, accepted problems and an activity calendar.</p></li><li><strong>0:04 – 0:08 · Curate your public portfolio.</strong><p>The example portfolio shows a developer profile and three selected projects with descriptions.</p></li><li><strong>0:08 – 0:12 · Personalize your appearance.</strong><p>The visual builder shows available templates, accent controls and a preview of the portfolio.</p></li></ol></section>
 <div className="signal-actions signal-end"><Link className="button primary" href="/showcase/demo">Open interactive example portfolio</Link><Link className="button secondary" href="/features">Explore features</Link></div>
 </MarketingFrame>}
