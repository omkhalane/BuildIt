import {jsonLd,siteOrigin,siteDescription,siteSocialDescription,sourceRepository,siteTitle,shareImage} from "../lib/seo";
import {LandingMotion} from "../components/landing-motion";
import {landingMarkup} from "../components/landing-v4-markup";
import "./premium-landing.css";
import "./brand-experience.css";
export const dynamic="force-dynamic";
export const metadata={alternates:{canonical:"/",types:{"application/rss+xml":"/rss.xml"}},openGraph:{type:"website" as const,siteName:"BuildIt",title:siteTitle,description:siteSocialDescription,url:"/",images:[shareImage]}};
export default function Home(){return <LandingMotion><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd({"@context":"https://schema.org","@graph":[{"@type":"WebSite","@id":siteOrigin()+"/#website",name:"BuildIt",url:siteOrigin()+"/",description:siteDescription,publisher:{"@id":siteOrigin()+"/#organization"}},{"@type":"Organization","@id":siteOrigin()+"/#organization",name:"BuildIt",url:siteOrigin()+"/",logo:siteOrigin()+"/app-icon-512.png",sameAs:[sourceRepository]},{"@type":"SoftwareApplication",name:"BuildIt",url:siteOrigin()+"/",applicationCategory:"DeveloperApplication",operatingSystem:"Web",description:siteDescription,image:siteOrigin()+shareImage.url,isAccessibleForFree:true,license:"https://opensource.org/license/mit",publisher:{"@id":siteOrigin()+"/#organization"}}]})}}/><div dangerouslySetInnerHTML={{__html:landingMarkup}}/></LandingMotion>}

