import {z} from "zod";
import {db} from "./db";
import {fetchWithoutRedirect} from "./provider-http";
import {boundedText} from "./bounded-body";
import {leetcodeHandle,leetcodeMetrics} from "./leetcode-schema";
import {parseLeetcodeExport} from "./leetcode-export";

// Undocumented website GraphQL, NOT a public supported API. Operator may enable
// this only with explicit permission from LeetCode for automated access.
export function leetcodeGraphqlPermitted(env=process.env){return env.LEETCODE_GRAPHQL_PERMISSION==="true"}
const endpoint="https://leetcode.com/graphql/";
const identityQuery=`query BuildItIdentity($username:String!){matchedUser(username:$username){username profile{aboutMe}}}`;
const statsQuery=`query BuildItStats($username:String!){allQuestionsCount{difficulty count} matchedUser(username:$username){username submitStatsGlobal{acSubmissionNum{difficulty count submissions} totalSubmissionNum{difficulty count submissions}} badges{name displayName icon creationDate} userCalendar{activeYears streak totalActiveDays submissionCalendar}} userContestRanking(username:$username){rating attendedContestsCount globalRanking totalParticipants topPercentage}}`;
const detailsQuery=`query BuildItDetails($username:String!){matchedUser(username:$username){username profile{realName userAvatar aboutMe ranking countryName company school skillTags postViewCount reputation solutionCount categoryDiscussCount} languageProblemCount{languageName problemsSolved} tagProblemCounts{fundamental{tagName problemsSolved} intermediate{tagName problemsSolved} advanced{tagName problemsSolved}} upcomingBadges{name icon} contestBadge{name icon}} userContestRankingHistory(username:$username){attended problemsSolved totalProblems finishTimeInSeconds rating ranking contest{title startTime}} recentAcSubmissionList(username:$username,limit:20){title titleSlug timestamp}}`;
const object=(v:unknown):Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const list=(v:unknown):unknown[]=>Array.isArray(v)?v:[];
const integer=z.number().int().min(0).max(1000000);
const delay=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
async function admit(){
 for(let i=0;i<3;i++){
  const [r]=await db()`INSERT INTO coding_provider_budget(platform,last_attempt) VALUES('leetcode-graphql',now()) ON CONFLICT(platform) DO UPDATE SET last_attempt=now() WHERE coding_provider_budget.last_attempt<=now()-interval '3 seconds' RETURNING platform`;
  if(r)return;if(i<2)await delay(3000);
 }
 throw Error("LeetCode request budget busy or access paused");
}
async function pauseProvider(){await db()`INSERT INTO coding_provider_budget(platform,last_attempt) VALUES('leetcode-graphql',now()+interval '24 hours') ON CONFLICT(platform) DO UPDATE SET last_attempt=GREATEST(coding_provider_budget.last_attempt,EXCLUDED.last_attempt)`}
async function query(name:string,document:string){
 if(!leetcodeGraphqlPermitted())throw Error("LeetCode permission required");
 await admit();
 let r:Response;
 try{r=await fetchWithoutRedirect(endpoint,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json, application/graphql-response+json","User-Agent":"BuildIt authorized profile integration"},body:JSON.stringify({query:document,variables:{username:name}}),cache:"no-store",signal:AbortSignal.timeout(12000)})}
 catch(error){if(error instanceof Error&&error.message==="Unexpected upstream redirect")await pauseProvider();throw error}
 if([401,403,429].includes(r.status)){await pauseProvider();throw Error("LeetCode access paused")}
 if(!r.ok)throw Error("LeetCode unavailable");
 if(!/^(application\/json|application\/graphql-response\+json)(?:\s*;|$)/i.test(r.headers.get("content-type")??"")){await pauseProvider();throw Error("Unexpected provider response")}
 const envelope=object(JSON.parse(await boundedText(r,512*1024)));
 if(list(envelope.errors).length)throw Error("LeetCode GraphQL schema or request error");
 const data=object(envelope.data),user=object(data.matchedUser);
 if(typeof user.username!=="string"||user.username.toLowerCase()!==name)throw Error("LeetCode username mismatch");
 return data;
}
export async function readPermittedIdentity(handle:string){const name=leetcodeHandle.parse(handle),data=await query(name,identityQuery);return {handle:name,bio:z.string().max(10000).parse(object(object(data.matchedUser).profile).aboutMe??"")}}
function calendar(raw:unknown,now:Date){
 const c=object(raw),values=object(typeof c.submissionCalendar==="string"?JSON.parse(c.submissionCalendar):c.submissionCalendar),days=new Map<string,number>();
 for(const [k,v] of Object.entries(values)){
  if(!/^\d{1,11}$/.test(k)||typeof v!=="number"||!Number.isSafeInteger(v)||v<0||v>1000000)continue;
  const t=Number(k)*1000;if(t>now.getTime()||!Number.isFinite(new Date(t).getTime()))continue;
  const d=new Date(t).toISOString().slice(0,10);days.set(d,(days.get(d)??0)+v);
 }
 return [...days].sort(([a],[b])=>a.localeCompare(b)).slice(-366).map(([date,count])=>({date,count}));
}
export function normalizePermittedMetrics(handle:string,data:Record<string,unknown>,details?:Record<string,unknown>,now=new Date()){
 const name=leetcodeHandle.parse(handle),u=object(data.matchedUser);
 if(typeof u.username!=="string"||u.username.toLowerCase()!==name)throw Error("LeetCode username mismatch");
 const stats=object(u.submitStatsGlobal),ac=list(stats.acSubmissionNum),tot=list(stats.totalSubmissionNum),catalog=list(data.allQuestionsCount);
 const by=(rows:unknown[],key:string)=>{const matches=rows.map(object).filter(r=>String(r.difficulty).toLowerCase()===key);if(matches.length!==1)throw Error("Incomplete difficulty counts");return matches[0]};
 const pair=(key:string)=>({solved:integer.parse(by(ac,key).count),total:integer.parse(by(catalog,key).count)});
 const rank=object(data.userContestRanking),days=calendar(u.userCalendar,now),badgeNames=list(u.badges).map(object).map(b=>typeof b.displayName==="string"&&b.displayName.trim()?b.displayName:b.name).filter((b):b is string=>typeof b==="string"&&!!b.trim()).map(b=>b.trim().slice(0,160)).slice(0,100);
 const core=leetcodeMetrics.parse({handle:name,solved:pair("all"),easy:pair("easy"),medium:pair("medium"),hard:pair("hard"),rating:typeof rank.rating==="number"?rank.rating:null,badges:badgeNames,days});
 // Reuse the existing v2 exporter normalization. Never let optional enrichment
 // invalidate the core result, and never give uploaded data verified provenance.
 try{
  const extra=object(details?.matchedUser);
  if(details&&(typeof extra.username!=="string"||extra.username.toLowerCase()!==name))throw Error("Detail identity mismatch");
  const profile=object(extra.profile),difficulty=Object.fromEntries(["all","easy","medium","hard"].map(key=>{const a=by(ac,key),t=tot.map(object).find(x=>String(x.difficulty).toLowerCase()===key);return [key,{unique_solved:a.count,accepted_submissions:a.submissions,total_submissions:t?.submissions,unique_attempted_reported:t?.count,catalog_count:by(catalog,key).count}]}));
  const rich=parseLeetcodeExport({schema_version:2,provider:"leetcode",handle:name,source:"undocumented_website_graphql",collected_at:now.toISOString(),coverage:{identity:"received",solved:"received",calendar:"received",details:details?"received":"unavailable"},expected_calendar_years:list(object(u.userCalendar).activeYears),data:{identity:{username:name,profile},difficulty,languages:extra.languageProblemCount,topics:extra.tagProblemCounts,badges:{badges:u.badges,upcomingBadges:extra.upcomingBadges},contest_badge:extra.contestBadge,contest:rank,attended_contests:details?.userContestRankingHistory,recent_accepted_submissions:details?.recentAcSubmissionList,community:profile,calendar:{daily_submission_counts_utc:Object.fromEntries(days.map(x=>[x.date,x.count]))}}},now);
  return leetcodeMetrics.parse({...core,details:rich});
 }catch{return core}
}
export async function readPermittedMetrics(handle:string){
 const name=leetcodeHandle.parse(handle),core=await query(name,statsQuery);let details:Record<string,unknown>|undefined;
 // Optional fields are isolated; denial pauses all later requests globally.
 try{details=await query(name,detailsQuery)}catch{}
 return normalizePermittedMetrics(name,core,details);
}
