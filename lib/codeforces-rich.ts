import {z} from "zod";
const count=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const label=z.string().max(160);
const timestamp=count.max(253402300799);
export function codeforcesPhoto(value:unknown):string|undefined{
 if(typeof value!=="string"||value.length>2048)return;
 try{const u=new URL(value.startsWith("//")?"https:"+value:value);if(u.protocol!=="https:"||!["userpic.codeforces.org","userpic.codeforces.com"].includes(u.hostname)||u.username||u.password||u.port||u.search||u.hash||!/^\/(?:\d+\/(?:avatar|title)\/[a-zA-Z0-9_.-]+|no-(?:avatar|title)\.jpg)$/.test(u.pathname))return;return u.href}catch{return}
}
export const cfPhotoSchema=z.string().refine(v=>codeforcesPhoto(v)===v);
export const cfProfileSchema=z.object({firstName:label.optional(),lastName:label.optional(),city:label.optional(),country:label.optional(),organization:label.optional(),maxRank:label.optional(),contribution:z.number().int().optional(),friendOfCount:count.optional(),registrationTimeSeconds:timestamp.optional(),avatar:cfPhotoSchema.optional(),titlePhoto:cfPhotoSchema.optional()});
const breakdown=z.array(z.object({name:label,count})).max(100);
export const cfDetailedSchema=z.object({complete:z.boolean(),submissions:count,attempted:count,solved:count,acceptedSubmissions:count,activeDays:count,longestStreak:count,currentStreak:count,participatedContests:count,fromDate:z.string().optional(),throughDate:z.string().optional(),languages:breakdown,acceptedLanguages:breakdown,verdicts:breakdown,participation:breakdown,tags:breakdown,difficulty:z.array(z.object({rating:count,count})).max(100),days:z.array(z.object({date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),count,accepted:count})).max(366),ratingHistory:z.array(z.object({date:timestamp,rating:z.number().int(),oldRating:z.number().int().optional(),rank:count.optional(),contestId:count.optional(),contestName:label.optional()})).max(500),recentSolved:z.array(z.object({contestId:count.optional(),index:z.string().max(20),name:label,date:timestamp,rating:count.optional(),tags:z.array(z.string().max(80)).max(30)})).max(50)});
export const cfSubmissionSchema=z.object({id:count.optional(),creationTimeSeconds:timestamp.optional(),verdict:z.string().optional(),programmingLanguage:z.string().optional(),contestId:count.optional(),author:z.object({participantType:z.string().optional()}).optional(),problem:z.object({contestId:count.optional(),problemsetName:z.string().optional(),index:z.string(),name:z.string().optional(),rating:count.optional(),tags:z.array(z.string()).max(100).optional()})});
export const cfRatingSchema=z.object({newRating:z.number().int(),ratingUpdateTimeSeconds:timestamp,oldRating:z.number().int().optional(),rank:count.optional(),contestId:count.optional(),contestName:z.string().optional()});
type Submission=z.infer<typeof cfSubmissionSchema>;type Rating=z.infer<typeof cfRatingSchema>;
const day=(t:number)=>Math.floor(t/86400);
function problemKey(p:Submission["problem"]){if(p.contestId!==undefined)return JSON.stringify(["contest",p.contestId,p.index]);if(p.name)return JSON.stringify(["named",p.problemsetName??"",p.index,p.name]);return null}
function increment(m:Map<string,number>,v:string|undefined){const k=(v??"Unknown").trim().slice(0,160)||"Unknown";m.set(k,(m.get(k)??0)+1)}
function entries(m:Map<string,number>){return [...m].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,100)}
export function detailedCodeforces(rows:Submission[],ratings:Rating[],complete:boolean,now=new Date()){
 const today=day(now.getTime()/1000),seen=new Set<number>(),attempted=new Set<string>(),solved=new Map<string,Submission>(),allDays=new Map<number,number>(),acceptedDays=new Map<number,number>(),contests=new Set<number>();
 const languages=new Map<string,number>(),acceptedLanguages=new Map<string,number>(),verdicts=new Map<string,number>(),participation=new Map<string,number>(),tags=new Map<string,number>(),difficulty=new Map<number,number>();let acceptedSubmissions=0,submissions=0;
 for(const s of [...rows].sort((a,b)=>(a.creationTimeSeconds??0)-(b.creationTimeSeconds??0)||(a.id??0)-(b.id??0))){
  if(s.id!==undefined){if(seen.has(s.id))continue;seen.add(s.id)}submissions++;
  const p=s.problem,k=problemKey(p),d=s.creationTimeSeconds===undefined?undefined:day(s.creationTimeSeconds);
  if(k)attempted.add(k);
  increment(languages,s.programmingLanguage);increment(verdicts,s.verdict);increment(participation,s.author?.participantType);
  if(d!==undefined&&d<=today)allDays.set(d,(allDays.get(d)??0)+1);
  if(s.contestId!==undefined&&["CONTESTANT","VIRTUAL","OUT_OF_COMPETITION"].includes(s.author?.participantType??""))contests.add(s.contestId);
  if(s.verdict!=="OK")continue;
  acceptedSubmissions++;increment(acceptedLanguages,s.programmingLanguage);if(d!==undefined&&d<=today)acceptedDays.set(d,(acceptedDays.get(d)??0)+1);
  if(k&&!solved.has(k))solved.set(k,s);
 }
 for(const s of solved.values()){for(const tag of new Set(s.problem.tags??[]))increment(tags,tag);if(s.problem.rating!==undefined)difficulty.set(s.problem.rating,(difficulty.get(s.problem.rating)??0)+1)}
 const days=[...allDays.keys()].sort((a,b)=>a-b);let longestStreak=0,run=0,prev=-Infinity,currentStreak=0;
 for(const d of days){run=d===prev+1?run+1:1;longestStreak=Math.max(longestStreak,run);prev=d}
 for(let d=allDays.has(today)?today:today-1;allDays.has(d);d--)currentStreak++;
 const iso=(d:number)=>new Date(d*86400000).toISOString().slice(0,10);
 return cfDetailedSchema.parse({complete,submissions,attempted:attempted.size,solved:solved.size,acceptedSubmissions,activeDays:days.length,longestStreak,currentStreak,participatedContests:contests.size,fromDate:days.length?iso(days[0]):undefined,throughDate:days.length?iso(days.at(-1)!):undefined,languages:entries(languages),acceptedLanguages:entries(acceptedLanguages),verdicts:entries(verdicts),participation:entries(participation),tags:entries(tags),difficulty:[...difficulty].sort((a,b)=>a[0]-b[0]).slice(0,100).map(([rating,count])=>({rating,count})),days:Array.from({length:366},(_,i)=>{const d=today-365+i;return {date:iso(d),count:allDays.get(d)??0,accepted:acceptedDays.get(d)??0}}),ratingHistory:[...ratings].sort((a,b)=>a.ratingUpdateTimeSeconds-b.ratingUpdateTimeSeconds).slice(-500).map(r=>({date:r.ratingUpdateTimeSeconds,rating:r.newRating,oldRating:r.oldRating,rank:r.rank,contestId:r.contestId,contestName:r.contestName?.slice(0,160)})),recentSolved:[...solved.values()].reverse().filter(s=>s.creationTimeSeconds!==undefined&&s.problem.name).slice(0,50).map(s=>({contestId:s.problem.contestId,index:s.problem.index.slice(0,20),name:s.problem.name!.slice(0,160),date:s.creationTimeSeconds!,rating:s.problem.rating,tags:s.problem.tags?.slice(0,30).map(t=>t.slice(0,80))??[]}))});
}
