import {createHash} from "node:crypto";
import type {Portfolio} from "./portfolio";
const prefix="buildit-history-media:";
export function packHistoryMedia(p:Portfolio){
 const media:Record<string,string>={};
 const pack=(image:string)=>{if(!image.startsWith("data:image/jpeg;base64,"))return image;const hash=createHash("sha256").update(image).digest("hex");media[hash]=image;return prefix+hash};
 const packEntries=<T extends {media?:string[]}>(entries:T[])=>entries.map(entry=>entry.media?{...entry,media:entry.media.map(pack)}:entry);
 const snapshot={...p,experience:packEntries(p.experience),education:packEntries(p.education),certifications:packEntries(p.certifications),avatar:pack(p.avatar),projects:p.projects.map(project=>({...project,showcase:{...project.showcase,screenshots:project.showcase.screenshots.map(pack)}}))};
 return {snapshot,media,hashes:Object.keys(media).sort()};
}

