import {z} from "zod";
import {fetchWithoutRedirect} from "./provider-http";
import {boundedText} from "./bounded-body";
import {db} from "./db";
import {atcoderAnalyticsSchema,atcoderProfileSchema,atcoderPhoto,type AtcoderAnalytics} from "./atcoder-schema";
const count=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const identifier=z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const historySchema=atcoderAnalyticsSchema.shape.algorithm.unwrap();
const submission=z.object({id:count,epoch_second:count.max(253402300799),problem_id:identifier,contest_id:identifier,user_id:identifier,language:z.string(),result:z.string()});
type Submission=z.infer<typeof submission>;
const history=z.object({IsRated:z.boolean(),Place:count,OldRating:count,NewRating:count,Performance:z.number().int(),ContestScreenName:z.string(),ContestName:z.string(),EndTime:z.string().refine(v=>Number.isFinite(Date.parse(v)))});
const handlePattern=/^[A-Za-z0-9_]{1,32}$/;
const rankSchema=z.object({count:z.number().nonnegative(),rank:count});
const base="https://kenkoooo.com/atcoder/atcoder-api/v3/user/";
class ProviderUnavailable extends Error {constructor(readonly status:number){super("AtCoder source unavailable")}}
const date=(day:number)=>new Date(day*86400000).toISOString().slice(0,10);
const JST=9*3600;
const day=(seconds:number)=>Math.floor((seconds+JST)/86400);
const pause=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
/** Share the existing database budget across Worker isolates. The initial AC
 * rank lookup is already admitted by refreshCoding; all extra community calls
 * claim this budget separately. No cross-request promises in Workers. */
async function communityBudget(){
 if(process.env.NODE_ENV==="test")return;
 if(process.env.BUILDIT_CLOUDFLARE!=="1"){await pause(1250);return}
 for(let i=0;i<4;i++){const [row]=await db()`INSERT INTO coding_provider_budget(platform,last_attempt) VALUES('atcoder',now()) ON CONFLICT(platform) DO UPDATE SET last_attempt=now() WHERE coding_provider_budget.last_attempt<=now()-interval '1250 milliseconds' RETURNING platform`;if(row)return;if(i<3)await pause(1250)}
 throw Error("AtCoder Problems request budget busy");
}
async function read(url:URL,html=false,maxBytes=html?512*1024:2*1024*1024){
 const r=await fetchWithoutRedirect(url,{headers:{Accept:html?"text/html":"application/json","User-Agent":"BuildIt public AtCoder importer"},cache:"no-store",signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw new ProviderUnavailable(r.status);
 return boundedText(r,maxBytes);
}
async function community(method:string,handle:string,from?:number){
 await communityBudget();const url=new URL(base+method);url.searchParams.set("user",handle);if(from!==undefined)url.searchParams.set("from_second",String(from));return JSON.parse(await read(url)) as unknown;
}
function clean(s:string){return s.replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim().slice(0,200)}
export function parseAtcoderProfile(html:string,handle:string){
 const title=/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]??"";
 if(clean(title).toLowerCase()!==(handle+" - AtCoder").toLowerCase())throw Error("Unexpected AtCoder profile");
 const fields:Record<string,string>=Object.create(null);
 for(const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){const th=/<th\b[^>]*>([\s\S]*?)<\/th>/i.exec(row[1]);const td=/<td\b[^>]*>([\s\S]*?)<\/td>/i.exec(row[1]);if(th&&td){const key=clean(th[1]);if(["Country/Region","Affiliation"].includes(key))fields[key]=clean(td[1])}}
 const photos=[...new Set([...html.matchAll(/<img\b[^>]*\bsrc\s*=\s*["']((?:https:)?\/\/img\.atcoder\.jp\/icons\/[a-fA-F0-9]{16,128}\.(?:jpg|jpeg|png|webp))["'][^>]*>/gi)].map(m=>m[1].startsWith("//")?"https:"+m[1]:m[1]).filter(v=>atcoderPhoto.safeParse(v).success))];
 return atcoderProfileSchema.parse({country:fields["Country/Region"]||undefined,affiliation:fields.Affiliation||undefined,photo:photos.length===1?photos[0]:undefined});
}
export function normalizeAtcoderHistory(raw:unknown){
 const rows=z.array(history).max(10000).parse(raw).sort((a,b)=>Date.parse(a.EndTime)-Date.parse(b.EndTime));
 const rated=rows.filter(r=>r.IsRated);const places=rows.map(r=>r.Place).filter(n=>n>0),changes=rated.map(r=>r.NewRating-r.OldRating);
 return historySchema.parse({rating:rated.at(-1)?.NewRating??null,peak:rated.length?Math.max(...rated.map(r=>r.NewRating)):null,ratedContests:rated.length,contests:rows.length,bestPlace:places.length?Math.min(...places):undefined,wins:places.filter(n=>n===1).length,largestGain:changes.length?Math.max(...changes):undefined,largestDrop:changes.length?Math.min(...changes):undefined,history:rows.slice(-500).map(r=>({date:new Date(r.EndTime).toISOString(),contest:r.ContestName.slice(0,200),contestId:identifier.safeParse(r.ContestScreenName.replace(/\.contest\.atcoder\.jp$/,"")).success?r.ContestScreenName.replace(/\.contest\.atcoder\.jp$/,""):undefined,rated:r.IsRated,rating:r.NewRating,oldRating:r.OldRating,place:r.Place,performance:r.Performance}))});
}
export function analyzeAtcoder(rows:Submission[],from:number,through:number,complete:boolean,models?:Record<string,unknown>){
 const first=day(from),last=day(through),seen=new Set<number>(),attempted=new Set<string>(),solved=new Map<string,Submission>(),days=new Map<number,{count:number;accepted:number}>(),langs=new Map<string,number>(),verdicts=new Map<string,number>(),acceptedLangs=new Map<string,number>();let accepted=0;const contestCounts=new Map<string,number>();
 const inc=(m:Map<string,number>,s:string)=>{const key=s.trim().slice(0,200)||"Unknown";m.set(key,(m.get(key)??0)+1)};
 for(const r of [...rows].sort((a,b)=>a.epoch_second-b.epoch_second||a.id-b.id)){if(r.epoch_second<from||r.epoch_second>through||seen.has(r.id))continue;seen.add(r.id);attempted.add(r.problem_id);inc(langs,r.language);inc(verdicts,r.result);inc(contestCounts,r.contest_id);const d=day(r.epoch_second),v=days.get(d)??{count:0,accepted:0};v.count++;if(r.result==="AC"){accepted++;v.accepted++;inc(acceptedLangs,r.language);if(!solved.has(r.problem_id))solved.set(r.problem_id,r)}days.set(d,v)}
 let longest=0,run=0,prev=-Infinity,current=0;for(const d of [...days.keys()].sort((a,b)=>a-b)){run=d===prev+1?run+1:1;longest=Math.max(longest,run);prev=d}for(let d=days.has(last)?last:last-1;days.has(d);d--)current++;
 const firstSolves=new Map<number,number>(),difficulty=new Map<string,number>();for(const r of solved.values()){const d=day(r.epoch_second);firstSolves.set(d,(firstSolves.get(d)??0)+1);if(models){const model=models[r.problem_id];const estimate=typeof model==="object"&&model!==null&&"difficulty" in model?model.difficulty:undefined;const band=typeof estimate==="number"&&Number.isFinite(estimate)?Math.floor(estimate/400)*400:null;inc(difficulty,band===null?"Unknown":band+".."+(band+399))}}
 const acceptedDates=new Set([...days].filter(([,v])=>v.accepted>0).map(([d])=>d));let acceptedStreak=0,longestAcceptedStreak=0,ar=0,ap=-Infinity;for(const d of [...acceptedDates].sort((a,b)=>a-b)){ar=d===ap+1?ar+1:1;longestAcceptedStreak=Math.max(longestAcceptedStreak,ar);ap=d}for(let d=acceptedDates.has(last)?last:last-1;acceptedDates.has(d);d--)acceptedStreak++;
 const list=(m:Map<string,number>)=>[...m].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,100);
 return atcoderAnalyticsSchema.shape.activity.unwrap().parse({complete,from:date(first),through:date(last),submissions:seen.size,accepted,solved:solved.size,attempted:attempted.size,activeDays:days.size,longestStreak:longest,currentStreak:current,acceptedStreak,longestAcceptedStreak,difficulty:models?list(difficulty):undefined,contestSubmissions:list(contestCounts),firstSolveDays:[...firstSolves].map(([d,count])=>({date:date(d),count})),recent:[7,30,90,365].filter(n=>complete&&last-first+1>=n).map(n=>({days:n,submissions:[...days].filter(([d])=>d>last-n).reduce((sum,[,v])=>sum+v.count,0),accepted:[...days].filter(([d])=>d>last-n).reduce((sum,[,v])=>sum+v.accepted,0),newSolves:[...firstSolves].filter(([d])=>d>last-n).reduce((sum,[,v])=>sum+v,0)})),languages:list(langs),verdicts:list(verdicts),acceptedLanguages:list(acceptedLangs),days:Array.from({length:Math.max(0,Math.min(366,last-first+1))},(_,i)=>({date:date(first+i),...(days.get(first+i)??{count:0,accepted:0})})),recentSolved:[...solved.values()].reverse().slice(0,50).map(r=>({problem:r.problem_id,contest:r.contest_id,date:new Date(r.epoch_second*1000).toISOString()}))});
}
export async function fetchAtcoderAnalytics(handle:string,solvedRank:number,now=new Date()){
 if(!handlePattern.test(handle))throw Error("Invalid AtCoder handle");
 const result:AtcoderAnalytics={solvedRank};let communityBlocked=false;
 const getCommunity=async(method:string,from?:number)=>{if(communityBlocked)throw Error("Community source paused");try{return await community(method,handle,from)}catch(e){if(e instanceof ProviderUnavailable&&[401,403,429].includes(e.status))communityBlocked=true;throw e}};
 // Public AtCoder pages and JSON are best-effort, not a documented stable API.
 const profile=new URL("https://atcoder.jp/users/"+encodeURIComponent(handle));profile.searchParams.set("lang","en");
 try{result.profile=parseAtcoderProfile(await read(profile,true),handle)}catch{}
 for(const [key,type] of [["algorithm","algo"],["heuristic","heuristic"]] as const){try{const u=new URL("https://atcoder.jp/users/"+encodeURIComponent(handle)+"/history/json");u.searchParams.set("contestType",type);u.searchParams.set("lang","en");result[key]=normalizeAtcoderHistory(JSON.parse(await read(u)))}catch{}}
 // Four pages at 500 records each; start at midnight JST 365 days ago.
 // Never advance past an ambiguous same-second page boundary without overlap.
 try{const through=Math.floor(now.getTime()/1000),from=(day(through)-365)*86400-JST;let cursor=from,complete=false,covered=from-1;const rows:Submission[]=[];
 const seen=new Set<number>();
 for(let i=0;i<4;i++){
  let raw:Submission[];
  try{raw=z.array(submission).max(500).parse(await getCommunity("submissions",cursor));if(raw.some(r=>r.user_id.toLowerCase()!==handle.toLowerCase()||r.epoch_second<cursor||r.epoch_second>through))throw Error("Submission identity or time mismatch")}
  catch{break}
  if(!raw.length){complete=true;covered=through;break}
  const before=seen.size;
  for(const r of raw){if(!seen.has(r.id)){seen.add(r.id);rows.push(r)}}
  const end=Math.max(...raw.map(r=>r.epoch_second));
  // A short repeated page confirms exhaustion; a full same-second page is ambiguous.
  if(end===cursor&&raw.length<500&&seen.size===before){complete=true;covered=through;break}
  if(end===cursor&&raw.length>=500)break;
  covered=Math.max(covered,end-1);cursor=end;
 }

 if(covered>=from){let models:Record<string,unknown>|undefined;if(!communityBlocked&&rows.some(r=>r.result==="AC")){try{await communityBudget();const value:unknown=JSON.parse(await read(new URL("https://kenkoooo.com/atcoder/resources/problem-models.json"),false,8*1024*1024));if(value&&typeof value==="object"&&!Array.isArray(value))models=value as Record<string,unknown>}catch(e){if(e instanceof ProviderUnavailable&&[401,403,429].includes(e.status))communityBlocked=true}}const activity=analyzeAtcoder(rows,from,Math.min(through,covered),complete,models);result.activity=activity}
 }catch{}
 for(const metric of ["streak_rank","rated_point_sum_rank"] as const){try{const r=rankSchema.parse(await getCommunity(metric));if(metric==="streak_rank"){result.streakJst=Math.floor(r.count);result.streakRank=r.rank}else{result.ratedPointSum=r.count;result.ratedPointSumRank=r.rank}}catch{}}
 try{const raw=await getCommunity("language_rank");const rank=z.object({count,rank:count});const list=z.array(rank.extend({language:z.string()})).max(100).safeParse(raw);const rows=list.success?list.data:Object.entries(z.record(z.string(),rank).parse(raw)).slice(0,100).map(([language,value])=>({language,...value}));result.languageRanks=rows.map(r=>({name:r.language.slice(0,200),count:r.count,rank:r.rank}))}catch{}
 return atcoderAnalyticsSchema.parse(result);
}
