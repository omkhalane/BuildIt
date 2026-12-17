import type {Portfolio} from "./portfolio";
import {normalizeUsername} from "./username";
import {escapeXml} from "./card";
export const productionOrigin="https://getbuildit.pages.dev";
export function siteOrigin(){try{const url=new URL(process.env.APP_URL??productionOrigin);return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password?url.origin:productionOrigin}catch{return productionOrigin}}
export const siteDescription="BuildIt is an open-source developer portfolio builder. Showcase GitHub projects, coding activity, skills and experience in a personal developer website you control.";
export const siteSocialDescription="Create your developer portfolio with BuildIt, the open-source builder for GitHub projects, coding activity and skills.";
// Social cards need concise, readable copy; keep the full page description for search.
export function shortSocialDescription(value:string){const normalized=value.trim().replace(/\s+/gu," ");const chars=Array.from(normalized);if(chars.length<=125)return normalized;const cut=chars.slice(0,124).join("");const boundary=cut.lastIndexOf(" ");return (boundary>60?cut.slice(0,boundary):cut).replace(/[.,;:!?]+$/u,"").trimEnd()+"…"}
export const siteTitle="BuildIt — Open-source developer portfolio builder";
export const sourceRepository="https://github.com/omkhalane/BuildIt";
export const shareImagePath="/social-card.png";
export const shareImage={url:shareImagePath+"?v=2",width:1200,height:630,type:"image/png",alt:"BuildIt — Create your portfolio. Illustrated developer portfolio preview."} as const;
export const marketingMedia={workspace:"/media/buildit-workspace.webp",portfolio:"/media/buildit-portfolio.webp",builder:"/media/buildit-visual-builder.webp",poster:"/media/buildit-walkthrough-poster.webp",video:"/media/buildit-walkthrough.mp4"} as const;
export const walkthrough={title:"BuildIt developer portfolio walkthrough",description:"Watch an illustrated BuildIt walkthrough: review coding activity and projects, curate a public developer portfolio, then personalize its appearance.",uploadDate:"2026-12-17",durationSeconds:12} as const;
export const indexablePages=["/","/features","/showcase","/status","/privacy","/cookies","/terms"] as const;
export function videoSchemaData(){const origin=siteOrigin();return {"@context":"https://schema.org","@type":"VideoObject",name:walkthrough.title,description:walkthrough.description,thumbnailUrl:[origin+marketingMedia.poster],uploadDate:walkthrough.uploadDate,duration:"PT12S",contentUrl:origin+marketingMedia.video,url:origin+"/showcase",inLanguage:"en",isFamilyFriendly:true}}
export function marketingSitemapEntry(path:string){const origin=siteOrigin();const images=path==="/"?[shareImagePath,marketingMedia.poster]:path==="/features"?[marketingMedia.workspace,marketingMedia.portfolio,marketingMedia.builder]:path==="/showcase"?[marketingMedia.poster]:[];return sitemapEntry(origin+path,images.map(image=>origin+image),path==="/showcase"?videoSitemapMarkup():undefined)}
function videoSitemapMarkup(){const origin=siteOrigin();return "<video:video><video:thumbnail_loc>"+escapeXml(origin+marketingMedia.poster)+"</video:thumbnail_loc><video:title>"+escapeXml(walkthrough.title)+"</video:title><video:description>"+escapeXml(walkthrough.description)+"</video:description><video:content_loc>"+escapeXml(origin+marketingMedia.video)+"</video:content_loc><video:duration>"+walkthrough.durationSeconds+"</video:duration></video:video>"}
export const sitemapPageSize=2000;
export function publicPageMetadata(title:string,description:string,path:string){const social=shortSocialDescription(description);return {title,description,alternates:{canonical:path},openGraph:{type:"website" as const,siteName:"BuildIt",title:title+" | BuildIt",description:social,url:path,images:[shareImage]},twitter:{card:"summary_large_image" as const,title:title+" | BuildIt",description:social,images:[{url:shareImage.url,alt:shareImage.alt}]}}}
export function sitemapPageNumber(value:string|null){if(value===null)return null;if(!/^[1-9]\d{0,6}$/.test(value))return -1;return Number(value)}
export function sitemapIndexEntry(url:string){return "<sitemap><loc>"+escapeXml(url)+"</loc></sitemap>"}
export const indexable=(p:Pick<Portfolio,"searchIndexEnabled"|"githubLogin">)=>p.searchIndexEnabled===true&&!p.githubLogin.startsWith("buildit-demo-");
export function profileUrl(username:string){return siteOrigin()+"/"+encodeURIComponent(username.toLowerCase())}
export function description(p:Pick<Portfolio,"bio"|"headline"|"name">){return Array.from(p.bio.trim().replace(/\s+/g," ")||p.headline||p.name+" — developer portfolio").slice(0,160).join("")}
export function publicImagePath(username:string,kind:string){return "/"+encodeURIComponent(username.toLowerCase())+"/media/"+encodeURIComponent(kind)}
export function imagePaths(username:string,p:Portfolio){const paths:string[]=[];if(p.avatar.startsWith("data:image/jpeg;base64,"))paths.push(publicImagePath(username,"avatar"));for(const project of p.projects.filter(x=>x.visible))project.showcase.screenshots.forEach((_,i)=>paths.push(publicImagePath(username,"project-"+project.id+"-"+i)));return paths.slice(0,13)}
export function profileSchemaData(username:string,p:Portfolio){return {"@context":"https://schema.org","@type":"ProfilePage",url:profileUrl(username),mainEntity:{"@type":"Person",name:p.name,alternateName:username,description:description(p),url:profileUrl(username),...(p.headline?{jobTitle:p.headline}:{}),...(p.avatar?{image:p.avatar.startsWith("data:")?siteOrigin()+publicImagePath(username,"avatar"):p.avatar}:{}),sameAs:["https://github.com/"+encodeURIComponent(p.githubLogin)]}}}
export function jsonLd(value:unknown){return JSON.stringify(value).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026")}
export function sitemapEntry(url:string,images:string[]=[],videoMarkup=""){return "<url><loc>"+escapeXml(url)+"</loc>"+images.map(image=>"<image:image><image:loc>"+escapeXml(image)+"</image:loc></image:image>").join("")+videoMarkup+"</url>"}
export function eligibleUsername(value:unknown){return typeof value==="string"&&normalizeUsername(value)===value&&!value.startsWith("buildit-demo-")?value:null}

