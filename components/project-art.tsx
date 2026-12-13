import type {Project} from "../lib/portfolio";
import {Icon} from "./icon";
const palettes=[["#203d58","#376c86","#b8e2ec"],["#302951","#6454a0","#d8c7ff"],["#183f39","#367766","#c0ebd9"],["#493340","#a35d75","#f9d5df"],["#433b24","#8c7340","#f5e4ab"]] as const;
type Motif="interface"|"terminal"|"data"|"network";
function motifFor(project:Project):Motif{
 const s=project.language.toLowerCase();
 if(/^(sql|r|jupyter notebook)$/.test(s))return "data";
 if(/^(python|go|rust|shell|bash|c|c\+\+|java|c#)$/.test(s))return "terminal";
 if(/^(html|css|javascript|typescript|react|next\.js|vue|svelte|dart|flutter)$/.test(s))return "interface";
 return (["interface","terminal","data","network"] as const)[Array.from(project.name).reduce((n,c)=>n+c.charCodeAt(0),0)%4];
}
function MotifArt({motif}:{motif:Motif}){
 if(motif==="interface")return <svg viewBox="0 0 180 44" width="180" height="44" aria-hidden="true" fill="currentColor"><rect x="1" y="1" width="36" height="42" rx="3" opacity=".22"/><rect x="43" y="1" width="85" height="13" rx="3" opacity=".55"/><rect x="134" y="1" width="45" height="13" rx="3" opacity=".28"/><rect x="43" y="20" width="42" height="23" rx="3" opacity=".32"/><rect x="91" y="20" width="42" height="23" rx="3" opacity=".48"/><rect x="139" y="20" width="40" height="23" rx="3" opacity=".18"/></svg>;
 if(motif==="terminal")return <svg viewBox="0 0 180 44" width="180" height="44" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m4 5 6 6-6 6m14 0h13" opacity=".85"/><path d="M40 11h86M40 24h55M40 37h103" opacity=".4"/><path d="M4 37h21" opacity=".7"/></svg>;
 if(motif==="data")return <svg viewBox="0 0 180 44" width="180" height="44" aria-hidden="true" fill="currentColor"><path d="M2 41h176" stroke="currentColor" opacity=".25"/>{[14,27,19,35,24,39,31,42].map((v,i)=><rect key={i} x={5+i*22} y={42-v} width="13" height={v} rx="2" opacity={i%2?.65:.35}/>)}</svg>;
 return <svg viewBox="0 0 180 44" width="180" height="44" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 22h40l27-14m-27 14 27 14M85 8h37l32 14M85 36h37l32-14" opacity=".6"/>{[[18,22],[58,22],[85,8],[85,36],[122,8],[122,36],[154,22]].map(([x,y],i)=><rect key={i} x={x-5} y={y-5} width="10" height="10" rx="2" fill="currentColor" opacity=".65"/>)}</svg>;
}
export function ProjectArt({project}:{project:Project}){const n=Array.from(project.language||project.name).reduce((sum,c)=>sum+c.charCodeAt(0),0)%palettes.length;const [base,mid,ink]=palettes[n];const motif=motifFor(project);return <div className={"pf-project-cover project-art project-art-"+motif} aria-hidden="true" style={{background:"radial-gradient(ellipse at 85% 10%,"+mid+",transparent 70%),"+base,color:ink}}><div className="project-art-grid"/><div className="project-art-window"><div className="project-art-chrome"><i/><i/><i/><span>{project.source==="github"?"Repository":"Project"}</span></div><div className="project-art-main"><Icon name={project.source==="github"?"github":"code"} width="25" height="25"/><strong>{project.name}</strong><small>{project.language||"Software project"}</small><div className="project-art-motif"><MotifArt motif={motif}/></div></div></div><span className="project-art-label">Illustrative cover</span></div>}
