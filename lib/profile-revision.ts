import {createHash} from "node:crypto";
import type {Portfolio} from "./portfolio";
import {additionalKeys,type AdditionalSection} from "./profile-details";
import {coreCareerSections,type CoreCareerSection} from "./profile-navigation";

export function profileSectionValue(p:Portfolio,section:string):unknown {
 if(section==="basic")return {name:p.name,headline:p.headline,bio:p.bio,location:p.location,avatar:p.avatar};
 if(section==="skills")return p.skills;
 if(section==="visibility")return {available:p.available,contactEnabled:p.contactEnabled,discoverable:p.discoverable,analyticsEnabled:p.analyticsEnabled,searchIndexEnabled:!!p.searchIndexEnabled};
 if(coreCareerSections.includes(section as CoreCareerSection))return p[section as CoreCareerSection];
 if(additionalKeys.includes(section as AdditionalSection))return p.additionalProfile?.[section as AdditionalSection]??[];
 throw new Error("Invalid profile section");
}
function canonical(v:unknown):unknown{
 if(Array.isArray(v))return v.map(canonical);
 if(v&&typeof v==="object")return Object.fromEntries(Object.entries(v).filter(([,value])=>value!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,value])=>[k,canonical(value)]));
 return v;
}
export function profileRevision(p:Portfolio,section:string):string{
 return createHash("sha256").update(JSON.stringify(canonical(profileSectionValue(p,section)))).digest("hex");
}
