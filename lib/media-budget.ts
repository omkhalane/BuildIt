import type {Portfolio} from "./portfolio";
// Count ASCII data URL bytes, not compressed database bytes. Existing media is grandfathered.
export const portfolioMediaLimit=512000;
export function mediaBytes(p:Pick<Portfolio,"avatar"|"projects">){return (p.avatar.startsWith("data:image/jpeg;base64,")?p.avatar.length:0)+p.projects.reduce((n,project)=>n+project.showcase.screenshots.reduce((s,image)=>s+image.length,0),0)}
export function mediaChangeAllowed(before:Pick<Portfolio,"avatar"|"projects">,after:Pick<Portfolio,"avatar"|"projects">){const previous=mediaBytes(before),next=mediaBytes(after);return next<=portfolioMediaLimit||next<=previous}
