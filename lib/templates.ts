import type {Portfolio} from "./portfolio";
export const templates=[
{id:"studio",name:"Studio",description:"Bright editorial portfolio",theme:"minimal",accent:"neutral",layout:"grid"},
{id:"midnight",name:"Midnight",description:"Dark project-first showcase",theme:"dark",accent:"indigo",layout:"grid"},
{id:"terminal",name:"Terminal",description:"Compact engineering profile",theme:"terminal",accent:"teal",layout:"list"},
{id:"career",name:"Career",description:"Experience-first professional profile",theme:"minimal",accent:"amber",layout:"list"},
{id:"maker",name:"Maker",description:"Colorful project gallery",theme:"dark",accent:"rose",layout:"grid"}
] as const;
export function applyTemplate(p:Portfolio,id:string){const t=templates.find(x=>x.id===id);if(!t)return p;const preferred=t.id==="career"?["experience","projects","skills"]:["projects","experience","skills"];const order=[...p.appearance.order].sort((a,b)=>{const n=(x:Portfolio["appearance"]["order"][number])=>preferred.includes(x)?preferred.indexOf(x):preferred.length+p.appearance.order.indexOf(x);return n(a)-n(b)});return {...p,theme:t.theme,appearance:{...p.appearance,composition:t.id,accent:t.accent,layout:t.layout,order}}}
export function reorder<T>(items:T[],from:number,to:number){if(from<0||to<0||from>=items.length||to>=items.length)return items;const next=[...items];const [item]=next.splice(from,1);next.splice(to,0,item);return next}
