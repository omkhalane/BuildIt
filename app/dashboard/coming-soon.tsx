import Link from "next/link";
import {redirect} from "next/navigation";
import {auth} from "../../auth";
import {Icon} from "../../components/icon";
import {prototypesEnabled} from "../../lib/workspace-release-server";
import {plannedFeatures,contributionGuide,contributionIssues,repository,type PlannedFeature} from "../../lib/workspace-release";

export function ComingSoon({feature}:{feature:PlannedFeature}){
 const item=plannedFeatures[feature];
 return <main className="coming-soon-page" data-feature-status="coming-soon" data-feature={feature}>
  <Link className="coming-soon-back" href="/dashboard"><Icon name="arrow" width="16" className="coming-soon-arrow"/> Back to workspace</Link>
  <section className="coming-soon-card">
   <span className="coming-soon-icon"><Icon name={item.icon} width="32" height="32"/></span>
   <span className="coming-soon-status"><Icon name="clock" width="15"/> Coming soon</span>
   <h1>{item.title}</h1>
   <p className="coming-soon-description">{item.description}</p>
   <p>This feature is not available in the live workspace yet. We are keeping the core portfolio experience focused and reliable.</p>
   <div className="coming-soon-divider"/>
   <h2>Help build this feature</h2>
   <p>BuildIt is open source. Explore the implementation, discuss improvements, and submit a pull request with tests.</p>
   <div className="coming-soon-actions">
    <a className="button primary" href={contributionGuide} target="_blank" rel="noopener noreferrer"><Icon name="github"/> Contribute to this feature <Icon name="external" width="15"/></a>
    <a className="button secondary" href={contributionIssues} target="_blank" rel="noopener noreferrer">Suggest an improvement <Icon name="external" width="15"/></a>
   </div>
   <div className="coming-soon-links"><a href={contributionGuide} target="_blank" rel="noopener noreferrer">Read CONTRIBUTING.md <Icon name="external" width="13"/></a><a href={repository+"/tree/main/"+item.source} target="_blank" rel="noopener noreferrer">Browse the feature code <Icon name="external" width="13"/></a></div>
   {feature==="domains"&&<Link className="button secondary compact" href="/dashboard/preview">View your BuildIt address</Link>}
  </section>
 </main>
}
// Guard before provider/DB queries. Guest requests still redirect to sign-in.
export async function plannedPage(feature:PlannedFeature){if(prototypesEnabled())return null;const s=await auth();if(!s?.user.githubId)redirect("/login");return <ComingSoon feature={feature}/>}
