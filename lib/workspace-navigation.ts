import {isComingSoon} from "./workspace-release";
import type {IconName} from "../components/icon";
export type WorkspaceAccess={admin:boolean;recruiter:boolean;campus:boolean;prototypeMode?:boolean};
export type Item={name:string;href:string;icon:IconName;view?:string;comingSoon?:boolean};const originalGroups:{title:string;items:Item[]}[]=[
{title:"Portfolio",items:[{name:"Overview",href:"/dashboard",icon:"grid"},{name:"Profile",href:"/dashboard?view=profile",view:"profile",icon:"user"},{name:"Projects",href:"/dashboard?view=projects",view:"projects",icon:"folder"},{name:"Appearance",href:"/dashboard/appearance",icon:"palette"},{name:"Preview & publish",href:"/dashboard/preview",icon:"eye"},{name:"History",href:"/dashboard/history",icon:"clock"},{name:"Portfolio address",href:"/dashboard/domains",icon:"globe"},{name:"Analytics",href:"/dashboard/analytics",icon:"chart"}]},
{title:"Coding",items:[{name:"Coding activity",href:"/dashboard/activity",icon:"chart"},{name:"Leaderboard",href:"/dashboard/leaderboard",icon:"chart"},{name:"Compare developers",href:"/dashboard/compare",icon:"user"},{name:"Coding goals",href:"/dashboard/goals",icon:"check"},{name:"Contest calendar",href:"/dashboard/contests",icon:"clock"}]},
{title:"Connections",items:[{name:"Connections overview",href:"/dashboard/sync",icon:"refresh"},{name:"GitHub & coding imports",href:"/dashboard?view=integrations",view:"integrations",icon:"plug"},{name:"Career & developer sources",href:"/dashboard/sources",icon:"plug"}]},
{title:"Career",items:[{name:"Resume builder",href:"/dashboard/resumes",icon:"file"},{name:"Job tracker",href:"/dashboard/jobs",icon:"briefcase"},{name:"AI writing",href:"/dashboard/ai",icon:"spark"},{name:"Credential evidence",href:"/dashboard/credentials",icon:"shield"},{name:"Testimonials",href:"/dashboard/testimonials",icon:"mail"},{name:"Inbox",href:"/dashboard/inbox",icon:"mail"},{name:"Notifications",href:"/dashboard/notifications",icon:"mail"}]},
{title:"Campus & account",items:[{name:"Campus",href:"/dashboard/campus",icon:"school"},{name:"Placements",href:"/dashboard/campus/placements",icon:"briefcase"},{name:"Talent pilot",href:"/dashboard/talent",icon:"user"},{name:"Account plan",href:"/dashboard/billing",icon:"credit"},{name:"Settings",href:"/dashboard?view=settings",view:"settings",icon:"settings"}]}];

export function workspaceGroups(access:WorkspaceAccess){
 const all=originalGroups.flatMap(g=>g.items);
 const group=(title:string,names:string[])=>({title,items:names.map(name=>{const item=all.find(i=>i.name===name);if(!item)throw new Error("Unknown navigation item: "+name);return item})});
 const groups=[
 group("Overview",["Overview","Notifications"]),
 group("Portfolio",["Profile","Projects","Appearance","Preview & publish","History","Analytics"]),
 group("Activity",["Coding activity","Leaderboard","Compare developers","Coding goals","Contest calendar"]),
 group("Career",["Resume builder","Job tracker","AI writing","Credential evidence","Testimonials","Inbox"]),
 group("Connections",["Connections overview","GitHub & coding imports","Career & developer sources"]),
 group("Settings",["Settings","Portfolio address","Account plan","Campus"])
 ];
 if(access.campus||!access.prototypeMode)groups.push({title:"Campus",items:[...group("Campus",["Placements"]).items,{name:"Campus leaderboard",href:"/dashboard/campus/leaderboard",icon:"chart"}]});
 else groups[5].items=groups[5].items.map(i=>i.name==="Campus"?{...i,name:"Join campus"}:i);
 if(access.recruiter||!access.prototypeMode)groups.push(group("Recruitment",["Talent pilot"]));
 return groups.map(g=>({...g,items:g.items.map(i=>({...i,comingSoon:isComingSoon(i.href,access.prototypeMode)}))}));
}
