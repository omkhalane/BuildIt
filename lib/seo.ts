import type {Portfolio} from "./portfolio";
import {normalizeUsername} from "./username";
import {escapeXml} from "./card";
export const productionOrigin="https://getbuildit.pages.dev";
export function siteOrigin(){try{const url=new URL(process.env.APP_URL??productionOrigin);return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password?url.origin:productionOrigin}catch{return productionOrigin}}
export const siteDescription="BuildIt is an open-source developer portfolio and career workspace. Showcase GitHub projects, coding activity and skills, then publish one link you control.";
export const siteTitle="BuildIt — Open-source developer portfolios";
export const sourceRepository="https://github.com/omkhalane/BuildIt";
export const shareImage={url:"/social-card.png",width:1200,height:630,alt:"BuildIt — Build more. Show what matters."} as const;
export const indexablePages=["/","/status","/privacy","/cookies","/terms"] as const;
export const sitemapPageSize=2000;
export function publicPageMetadata(title:string,description:string,path:string){return {title,description,alternates:{canonical:path},openGraph:{type:"website" as const,siteName:"BuildIt",title:title+" | BuildIt",description,url:path,images:[shareImage]},twitter:{card:"summary_large_image" as const,title:title+" | BuildIt",description,images:[{url:shareImage.url,alt:shareImage.alt}]}}}
export function sitemapPageNumber(value:string|null){if(value===null)return null;if(!/^[1-9]\d{0,6}$/.test(value))return -1;return Number(value)}
export function sitemapIndexEntry(url:string){return "<sitemap><loc>"+escapeXml(url)+"</loc></sitemap>"}
export const indexable=(p:Pick<Portfolio,"searchIndexEnabled"|"githubLogin">)=>p.searchIndexEnabled===true&&!p.githubLogin.startsWith("buildit-demo-");
export function profileUrl(username:string){return siteOrigin()+"/"+encodeURIComponent(username.toLowerCase())}
export function description(p:Pick<Portfolio,"bio"|"headline"|"name">){return Array.from(p.bio.trim().replace(/\s+/g," ")||p.headline||p.name+" — developer portfolio").slice(0,160).join("")}
export function publicImagePath(username:string,kind:string){return "/"+encodeURIComponent(username.toLowerCase())+"/media/"+encodeURIComponent(kind)}
export function imagePaths(username:string,p:Portfolio){const paths:string[]=[];if(p.avatar.startsWith("data:image/jpeg;base64,"))paths.push(publicImagePath(username,"avatar"));for(const project of p.projects.filter(x=>x.visible))project.showcase.screenshots.forEach((_,i)=>paths.push(publicImagePath(username,"project-"+project.id+"-"+i)));return paths.slice(0,13)}
export function profileSchemaData(username:string,p:Portfolio){return {"@context":"https://schema.org","@type":"ProfilePage",url:profileUrl(username),mainEntity:{"@type":"Person",name:p.name,alternateName:username,description:description(p),url:profileUrl(username),...(p.headline?{jobTitle:p.headline}:{}),...(p.avatar?{image:p.avatar.startsWith("data:")?siteOrigin()+publicImagePath(username,"avatar"):p.avatar}:{}),sameAs:["https://github.com/"+encodeURIComponent(p.githubLogin)]}}}
export function jsonLd(value:unknown){return JSON.stringify(value).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026")}
export function sitemapEntry(url:string,images:string[]=[]){return "<url><loc>"+escapeXml(url)+"</loc>"+images.map(image=>"<image:image><image:loc>"+escapeXml(image)+"</image:loc></image:image>").join("")+"</url>"}
export function eligibleUsername(value:unknown){return typeof value==="string"&&normalizeUsername(value)===value&&!value.startsWith("buildit-demo-")?value:null}
