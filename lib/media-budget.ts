import type {Portfolio} from "./portfolio";
// Count ASCII data URL bytes, not compressed database bytes. Existing media is grandfathered.
export const portfolioMediaLimit=512000;
export function mediaBytes(p:Pick<Portfolio,"avatar"|"projects">&Partial<Pick<Portfolio,"experience"|"education"|"certifications">>){return (p.avatar.startsWith("data:image/jpeg;base64,")?p.avatar.length:0)+[...(p.experience??[]),...(p.education??[]),...(p.certifications??[])].reduce((n,entry)=>n+(entry.media??[]).reduce((sum,image)=>sum+image.length,0),0)+p.projects.reduce((n,project)=>n+project.showcase.screenshots.reduce((s,image)=>s+image.length,0),0)}
export function mediaChangeAllowed(before:Pick<Portfolio,"avatar"|"projects">&Partial<Pick<Portfolio,"experience"|"education"|"certifications">>,after:Pick<Portfolio,"avatar"|"projects">&Partial<Pick<Portfolio,"experience"|"education"|"certifications">>){const previous=mediaBytes(before),next=mediaBytes(after);return next<=portfolioMediaLimit||next<=previous}

