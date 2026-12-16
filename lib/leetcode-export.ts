import {leetcodeExportSchema,leetcodeImage,leetcodePhotoSchema,type LeetcodeExport} from "./leetcode-export-schema";
const obj=(v:unknown):Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const arr=(v:unknown):unknown[]=>Array.isArray(v)?v:[];
const text=(v:unknown,max=160)=>typeof v==="string"&&v.trim()?v.trim().slice(0,max):undefined;
const num=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=1000000000?v:undefined;
const count=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=1000000000?v:undefined;
const percent=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=100?v:undefined;
function date(v:unknown){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return;const d=new Date(v+"T00:00:00Z");if(Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v)return v}
function handle(v:unknown){return typeof v==="string"&&/^[A-Za-z0-9_-]{1,50}$/.test(v)?v.toLowerCase():undefined}
export function parseLeetcodeExport(raw:unknown,now=new Date()):LeetcodeExport{
 const root=obj(raw),data=obj(root.data),id=obj(data.identity),snap=obj(data.public_profile_snapshot),h=handle(root.handle);
 if(root.schema_version!==2||root.provider!=="leetcode"||!h||!["offline_authorized_responses","undocumented_website_graphql","user_supplied_snapshot"].includes(String(root.source)))throw Error("Unsupported export");
 if((Object.keys(id).length&&handle(id.username)!==h)||(Object.keys(snap).length&&handle(snap.handle)!==h)||(!Object.keys(id).length&&!Object.keys(snap).length))throw Error("Export identity mismatch");
 const p=obj(id.profile),photo=leetcodeImage(p.userAvatar),profile={name:text(p.realName,100),avatar:photo&&leetcodePhotoSchema.safeParse(photo).success?photo:undefined,bio:text(p.aboutMe,3000)?.replace(/\bBuildit-[a-f0-9]{32}\b/gi,"").trim(),country:text(p.countryName),company:text(p.company),school:text(p.school),jobTitle:text(obj(data.employment).jobTitle),skills:arr(p.skillTags).map(x=>text(x,60)).filter((x):x is string=>!!x).slice(0,30)};
 const difficulty=Object.entries(obj(data.difficulty)),progress=obj(obj(data.problem_progress).by_difficulty);
 const metrics=["all","easy","medium","hard"].flatMap(k=>{
  const d=obj(difficulty.find(([name])=>name.toLowerCase()===k)?.[1]),q=obj(progress[k]);if(!Object.keys(d).length&&!Object.keys(q).length)return [];
  return [{difficulty:k,solved:count(d.unique_solved)??count(q.numAcceptedQuestions),attempted:count(d.unique_attempted_reported),accepted:count(d.accepted_submissions),submissions:count(d.total_submissions),catalog:count(d.catalog_count),failed:count(q.numFailedQuestions),untouched:count(q.numUntouchedQuestions),beats:percent(q.userSessionBeatsPercentage)}]
 });
 const languages=arr(data.languages).flatMap(x=>{const l=obj(x),name=text(l.languageName),n=count(l.problemsSolved);return name&&n!==undefined?[{name,count:n}]:[]}).slice(0,100);
 const topics=(["fundamental","intermediate","advanced"] as const).flatMap(group=>arr(obj(data.topics)[group]).flatMap(x=>{const t=obj(x),name=text(t.tagName),n=count(t.problemsSolved);return name&&n!==undefined?[{name,group,count:n}]:[]})).slice(0,200);
 const makeBadge=(value:unknown,upcoming=false)=>{const b=obj(value),name=text(b.displayName)??text(b.name);return name?{name,icon:leetcodeImage(b.icon),date:date(b.creationDate),upcoming,progress:num(b.progress)}:undefined};
 const achievements=obj(data.achievement_details),basic=obj(data.badges);
 const badges=[...arr(achievements.earned??basic.badges).map(b=>makeBadge(b)),...arr(achievements.upcoming??basic.upcomingBadges).map(b=>makeBadge(b,true))].filter((x):x is NonNullable<typeof x>=>!!x).slice(0,200);
 const c=obj(data.contest),community=obj(data.community),social=obj(data.social),bin=obj(obj(data.rating_distribution).user_rating_bin);
 const history=arr(data.attended_contests).flatMap(x=>{const r=obj(x),ct=obj(r.contest),title=text(ct.title),start=count(ct.startTime);return r.attended===true&&title&&start!==undefined?[{title,start,rating:num(r.rating),rank:count(r.ranking),solved:count(r.problemsSolved),total:count(r.totalProblems),duration:count(r.finishTimeInSeconds)}]:[]}).sort((a,b)=>a.start-b.start).slice(-500);
 const recent=arr(data.recent_accepted_submissions).flatMap(x=>{const r=obj(x),title=text(r.title),slug=text(r.titleSlug),t=typeof r.timestamp==="string"&&/^\d{1,10}$/.test(r.timestamp)?Number(r.timestamp):r.timestamp;const timestamp=typeof t==="number"&&Number.isSafeInteger(t)&&t>=0&&t<=253402300799?t:undefined;return title&&slug&&/^[a-z0-9-]{1,160}$/.test(slug)&&timestamp!==undefined?[{title,slug,timestamp}]:[]}).slice(0,20);
 const calendar=Object.entries(obj(obj(data.calendar).daily_submission_counts_utc)).flatMap(([k,v])=>{const d=date(k),n=count(v);return d&&n!==undefined&&d<=now.toISOString().slice(0,10)?[{date:d,count:n}]:[]}).sort((a,b)=>a.date.localeCompare(b.date)).slice(-3660);
 const activeYears=[...new Set(arr(root.expected_calendar_years).filter((x):x is number=>typeof x==="number"&&Number.isInteger(x)&&x>=2010&&x<=now.getUTCFullYear()))].sort().slice(-30);
 const coverage=Object.entries(obj(root.coverage)).flatMap(([section,status])=>{const a=text(section),b=text(status);return a&&b?[{section:a,status:b}]:[]}).slice(0,60);
 const supplied=Object.keys(snap).length>0;
 return leetcodeExportSchema.parse({handle:h,source:root.source,collectedAt:root.collected_at,importedAt:now.toISOString(),profile:Object.keys(id).length?profile:undefined,ranking:count(p.ranking),difficulty:metrics,languages,topics,badges,contestBadge:makeBadge(data.contest_badge),contest:Object.keys(c).length?{rating:num(c.rating),attended:count(c.attendedContestsCount),globalRank:count(c.globalRanking),participants:count(c.totalParticipants),topPercentage:percent(c.topPercentage)}:undefined,history,recent,calendar,activeYears,community:Object.keys(community).length?{reputation:num(community.reputation),views:count(community.postViewCount),solutions:count(community.solutionCount),discussions:count(community.categoryDiscussCount)}:undefined,social:supplied?{followers:count(snap.followers),following:count(snap.following),attempting:count(snap.attempting),badgeCount:count(snap.badge_count)}:undefined,ratingBin:num(bin.ratingStart)!==undefined&&num(bin.ratingEnd)!==undefined&&count(bin.userCount)!==undefined?{start:num(bin.ratingStart),end:num(bin.ratingEnd),users:count(bin.userCount),topPercentage:percent(bin.topPercentage)}:undefined,coverage});
}
