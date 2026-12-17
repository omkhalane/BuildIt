import type {IconName} from "../components/icon";

// Planned hosted features. The isolated development demo can exercise the
// existing prototypes without exposing them as production-ready tools.
export const plannedFeatures={
 resumes:{href:"/dashboard/resumes",title:"Resume builder",description:"Create tailored, printable resume variants from your published portfolio.",icon:"file" as IconName,source:"app/dashboard/resumes"},
 jobs:{href:"/dashboard/jobs",title:"Job tracker",description:"Manage application stages, interview notes, and career opportunities privately.",icon:"briefcase" as IconName,source:"app/dashboard/jobs"},
 ai:{href:"/dashboard/ai",title:"AI writing assistant",description:"Draft portfolio biographies, case studies, and role-specific summaries with deliberate consent.",icon:"spark" as IconName,source:"app/dashboard/ai"},
 credentials:{href:"/dashboard/credentials",title:"Credential evidence",description:"Develop a clear, consent-based way to manage and request reviews of credential evidence.",icon:"shield" as IconName,source:"app/dashboard/credentials"},
 testimonials:{href:"/dashboard/testimonials",title:"Testimonials",description:"Collect recommendations with recipient approval and clear ownership disclosures.",icon:"mail" as IconName,source:"app/dashboard/testimonials"},
 inbox:{href:"/dashboard/inbox",title:"Inbox",description:"Receive and manage private portfolio inquiries when contact tools are ready.",icon:"mail" as IconName,source:"app/dashboard/inbox"},
 leaderboard:{href:"/dashboard/leaderboard",title:"Leaderboard",description:"Compare opt-in coding metrics with current account ownership proofs.",icon:"chart" as IconName,source:"app/dashboard/leaderboard"},
 compare:{href:"/dashboard/compare",title:"Compare developers",description:"Compare visible developer portfolios and supported coding metrics without an opaque skill score.",icon:"user" as IconName,source:"app/dashboard/compare"},
 goals:{href:"/dashboard/goals",title:"Coding goals",description:"Set personal learning targets and transparently track progress.",icon:"check" as IconName,source:"app/dashboard/goals"},
 campus:{href:"/dashboard/campus",title:"Campus",description:"Build an opt-in student community with private membership and consent controls.",icon:"school" as IconName,source:"app/dashboard/campus"},
 campusLeaderboard:{href:"/dashboard/campus/leaderboard",title:"Campus leaderboard",description:"Create consent-based campus ranking views for supported coding metrics.",icon:"chart" as IconName,source:"app/dashboard/campus/leaderboard"},
 placements:{href:"/dashboard/campus/placements",title:"Campus placements",description:"Share institution-controlled opportunities and consent-based applications.",icon:"briefcase" as IconName,source:"app/dashboard/campus/placements"},
 talent:{href:"/dashboard/talent",title:"Talent pilot",description:"Explore consent-based recruiter discovery and shortlists.",icon:"user" as IconName,source:"app/dashboard/talent"},
 domains:{href:"/dashboard/domains",title:"Custom domains",description:"Connect and verify personal domains with safe routing and TLS. Your free BuildIt address remains available.",icon:"globe" as IconName,source:"app/dashboard/domains"},
 billing:{href:"/dashboard/billing",title:"Account plan",description:"The core workspace remains free within service quotas. Paid plans and checkout are not available.",icon:"credit" as IconName,source:"app/dashboard/billing"},
} as const;
export type PlannedFeature=keyof typeof plannedFeatures;
export const contributionGuide="https://github.com/omkhalane/BuildIt/blob/main/CONTRIBUTING.md";
export const contributionIssues="https://github.com/omkhalane/BuildIt/issues/new/choose";
export const repository="https://github.com/omkhalane/BuildIt";
export function plannedFeatureForPath(path:string):PlannedFeature|undefined{
 const route=path.split(/[?#]/,1)[0].replace(/\/+$/,"");
 // Prefer the most specific route (campus placements/leaderboard) over its parent.
 return (Object.keys(plannedFeatures) as PlannedFeature[]).sort((a,b)=>plannedFeatures[b].href.length-plannedFeatures[a].href.length).find(key=>route===plannedFeatures[key].href||route.startsWith(plannedFeatures[key].href+"/"));
}
export function isComingSoon(path:string,prototypeMode=false){return !prototypeMode&&Boolean(plannedFeatureForPath(path))}
