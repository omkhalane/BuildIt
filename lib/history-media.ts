import {createHash} from "node:crypto";
import type {Portfolio} from "./portfolio";
const prefix="buildit-history-media:";
export function packHistoryMedia(p:Portfolio){
 const media:Record<string,string>={};
 const pack=(image:string)=>{if(!image.startsWith("data:image/jpeg;base64,"))return image;const hash=createHash("sha256").update(image).digest("hex");media[hash]=image;return prefix+hash};
 const snapshot={...p,avatar:pack(p.avatar),projects:p.projects.map(project=>({...project,showcase:{...project.showcase,screenshots:project.showcase.screenshots.map(pack)}}))};
 return {snapshot,media,hashes:Object.keys(media).sort()};
}
