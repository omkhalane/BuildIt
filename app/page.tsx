import {jsonLd,siteOrigin,siteDescription} from "../lib/seo";
import {LandingMotion} from "../components/landing-motion";
import {landingMarkup} from "../components/landing-v4-markup";
import "./premium-landing.css";
export const dynamic="force-dynamic";
export const metadata={alternates:{canonical:"/"}};
export default function Home(){return <LandingMotion><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd({"@context":"https://schema.org","@type":"WebSite",name:"BuildIt",url:siteOrigin(),description:siteDescription})}}/><div dangerouslySetInnerHTML={{__html:landingMarkup}}/></LandingMotion>}
