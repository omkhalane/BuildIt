import type {IconName} from "../components/icon";
import {additionalSections} from "./profile-details";

export const coreCareerSections = ["experience", "education", "certifications", "links"] as const;
export type CoreCareerSection = typeof coreCareerSections[number];
type ProfileItem = {key:string;label:string;icon:IconName;description:string};
export const profileGroups: {label:string;items:ProfileItem[]}[] = [
  {label:"Identity", items:[
    {key:"basic",label:"Basic details",icon:"user",description:"Your photo, name, headline, location and introduction."},
    {key:"skills",label:"Skills",icon:"code",description:"Choose the technologies and skills you want to showcase."},
    {key:"links",label:"Social links",icon:"link",description:"Add public links to your profiles, website and other work."},
    {key:"visibility",label:"Visibility",icon:"eye",description:"Control discovery, contact and privacy preferences."},
  ]},
  {label:"Career",items:[
    {key:"projects",label:"Projects",icon:"folder",description:"Import and curate your work."},
    {key:"experience",label:"Work experience",icon:"briefcase",description:"Add roles, internships and professional achievements."},
    {key:"education",label:"Education",icon:"school",description:"Show your qualifications and academic background."},
    {key:"certifications",label:"Certifications",icon:"shield",description:"Add professional licenses and verified credentials."},
    {key:"courses",label:additionalSections.courses,icon:"school",description:"Show completed courses and training."},
    {key:"awards",label:additionalSections.awards,icon:"spark",description:"Highlight prizes, honors and professional recognition."},
    {key:"testScores",label:additionalSections.testScores,icon:"chart",description:"Include exam scores and assessments."},
    {key:"languages",label:additionalSections.languages,icon:"globe",description:"Show spoken languages and proficiency."},
  ]},
  {label:"Additional",items:[
    {key:"services",label:additionalSections.services,icon:"briefcase",description:"Describe the services you offer."},
    {key:"careerBreaks",label:additionalSections.careerBreaks,icon:"clock",description:"Provide context for time away from work."},
    {key:"featured",label:additionalSections.featured,icon:"spark",description:"Feature articles, demos and other highlights."},
    {key:"recommendations",label:"Recommendations",icon:"mail",description:"Include recommendations with permission from their authors."},
    {key:"volunteering",label:additionalSections.volunteering,icon:"user",description:"Describe your volunteer contributions."},
    {key:"publications",label:additionalSections.publications,icon:"file",description:"List papers, articles and publications."},
    {key:"patents",label:additionalSections.patents,icon:"file",description:"List patents and applications."},
    {key:"influences",label:additionalSections.influences,icon:"spark",description:"Share people and ideas that influence your work."},
    {key:"organizations",label:additionalSections.organizations,icon:"briefcase",description:"Show memberships and professional affiliations."},
    {key:"causes",label:additionalSections.causes,icon:"globe",description:"Share causes you support."},
  ]}
] satisfies {label:string;items:ProfileItem[]}[];
export const profileItems:ProfileItem[] = profileGroups.flatMap(group=>group.items);
export function profileSection(value:unknown){return profileItems.find(item=>item.key===value)??profileItems[0]}
export function profileHref(key:string){return key==="projects"?"/dashboard?view=projects":"/dashboard?view=profile"+(key==="basic"?"":"&section="+encodeURIComponent(key))}
export function isProfileView(path:string,view:string){return path==="/dashboard"&&(view==="profile"||view==="projects")}
