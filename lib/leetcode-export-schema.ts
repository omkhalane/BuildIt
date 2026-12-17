import {z} from "zod";
const count=z.number().int().min(0).max(1000000000);
const finite=z.number().finite().min(-1000000000).max(1000000000);
const pct=z.number().finite().min(0).max(100);
const short=z.string().max(160);
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v});
export function leetcodeImage(value:unknown):string|undefined{
 if(typeof value!=="string"||value.length>2048)return;
 try{const u=new URL(value,"https://leetcode.com/");if(u.protocol!=="https:"||!["leetcode.com","www.leetcode.com","assets.leetcode.com","leetcode-assets.s3.amazonaws.com"].includes(u.hostname)||u.username||u.password||u.port||u.hash||u.search||! /\.(png|jpg|jpeg|webp|gif|svg|ico)$/i.test(u.pathname))return;return u.href}catch{return}
}
export const leetcodePhotoSchema=z.string().refine(v=>leetcodeImage(v)===v&&!/\.(svg|ico)$/i.test(v));
const profile=z.object({name:short.optional(),avatar:leetcodePhotoSchema.optional(),bio:z.string().max(3000).optional(),country:short.optional(),company:short.optional(),school:short.optional(),jobTitle:short.optional(),skills:z.array(z.string().max(60)).max(30).optional()});
const metric=z.object({difficulty:short,solved:count.optional(),attempted:count.optional(),accepted:count.optional(),submissions:count.optional(),catalog:count.optional(),failed:count.optional(),untouched:count.optional(),beats:pct.optional()});
const badge=z.object({name:short,icon:z.string().refine(v=>leetcodeImage(v)===v).optional(),date:day.optional(),upcoming:z.boolean().optional(),progress:finite.optional()});
const timestamp=z.number().int().min(0).max(253402300799);
const contest=z.object({title:short,start:timestamp,rating:finite.optional(),rank:count.optional(),solved:count.optional(),total:count.optional(),duration:count.optional()});
export const leetcodeExportSchema=z.object({handle:z.string().regex(/^[A-Za-z0-9_-]{1,50}$/).transform(x=>x.toLowerCase()),source:z.enum(["offline_authorized_responses","undocumented_website_graphql","user_supplied_snapshot"]),collectedAt:z.string().datetime(),importedAt:z.string().datetime(),profile:profile.optional(),ranking:count.optional(),difficulty:z.array(metric).max(4),languages:z.array(z.object({name:short,count})).max(100),topics:z.array(z.object({name:short,group:z.enum(["fundamental","intermediate","advanced"]),count})).max(200),badges:z.array(badge).max(200),contestBadge:badge.optional(),contest:z.object({rating:finite.optional(),attended:count.optional(),globalRank:count.optional(),participants:count.optional(),topPercentage:pct.optional()}).optional(),history:z.array(contest).max(500),recent:z.array(z.object({title:short,slug:z.string().regex(/^[a-z0-9-]{1,160}$/),timestamp})).max(20),calendar:z.array(z.object({date:day,count})).max(3660),activeYears:z.array(z.number().int().min(2010).max(2100)).max(30),community:z.object({reputation:finite.optional(),views:count.optional(),solutions:count.optional(),discussions:count.optional()}).optional(),social:z.object({followers:count.optional(),following:count.optional(),attempting:count.optional(),badgeCount:count.optional()}).optional(),ratingBin:z.object({start:finite,end:finite,users:count,topPercentage:pct.optional()}).optional(),coverage:z.array(z.object({section:short,status:short})).max(60)});
export type LeetcodeExport=z.infer<typeof leetcodeExportSchema>;
export function publicLeetcodeExport(data:LeetcodeExport):LeetcodeExport{return {...data,profile:undefined}}
