import {afterEach,describe,expect,it,vi} from "vitest";
import {analyzeAtcoder,normalizeAtcoderHistory,parseAtcoderProfile,fetchAtcoderAnalytics} from "./atcoder-rich";
import {initialPortfolio,publicSnapshot,manualCodingSchema,avatarSchema} from "./portfolio";
import {profileEditorData} from "./workspace-data";
afterEach(()=>vi.unstubAllGlobals());
const avatar="https://img.atcoder.jp/icons/abcdef0123456789.png";
const html='<title>dev - AtCoder</title><table><tr><th>Country/Region</th><td>India</td></tr><tr><th>Affiliation</th><td>Example University</td></tr></table><img src="//img.atcoder.jp/icons/abcdef0123456789.png">';
const t=Date.parse("2026-12-15T15:00:00Z")/1000;
const row={id:1,epoch_second:t,problem_id:"abc_a",contest_id:"abc",user_id:"dev",language:"C++",result:"AC"};
const contest={IsRated:true,Place:1,OldRating:800,NewRating:1000,Performance:1200,ContestScreenName:"abc.contest.atcoder.jp",ContestName:"ABC",EndTime:"2026-12-15T15:00:00Z"};
describe("AtCoder exporter integration",()=>{
 it("validates profile identity, accepts only provider photo candidates and keeps imported identity private",()=>{
  const profile=parseAtcoderProfile(html,"dev");expect(profile).toEqual({country:"India",affiliation:"Example University",photo:avatar});expect(()=>parseAtcoderProfile(html,"other")).toThrow();expect(avatarSchema.safeParse(avatar).success).toBe(true);expect(avatarSchema.safeParse("https://img.atcoder.jp.evil.test/icons/abcdef0123456789.png").success).toBe(false);
  const p=initialPortfolio("Original","dev");p.manualCoding=[manualCodingSchema.parse({platform:"atcoder",handle:"dev",rating:1000,solved:2,source:"atcoder-problems",updatedAt:"2026-12-16",atcoder:{profile}})];expect(profileEditorData(p).atcoderProfile?.photo).toBe(avatar);expect(publicSnapshot(p).manualCoding[0].atcoder?.profile).toBeUndefined();expect(publicSnapshot({...p,avatar}).avatar).toBe(avatar);
 });
 it("calculates rated-only peak, win and placement statistics",()=>{
  const h=normalizeAtcoderHistory([contest,{...contest,IsRated:false,Place:3,NewRating:9999,EndTime:"2026-12-16T00:00:00Z"}]);expect(h).toMatchObject({rating:1000,peak:1000,contests:2,ratedContests:1,bestPlace:1,wins:1,largestGain:200,largestDrop:200});
 });
 it("deduplicates submissions and uses JST dates, accepted streaks, estimated bands and first solves",()=>{
  const a=analyzeAtcoder([row,row,{...row,id:2,epoch_second:t-1,result:"WA"},{...row,id:3,problem_id:"abc_b",epoch_second:t+86400}],t-86400,t+86400,true,{abc_a:{difficulty:800}});
  expect(a).toMatchObject({submissions:3,accepted:2,solved:2,attempted:2,activeDays:3,longestStreak:3,acceptedStreak:2,longestAcceptedStreak:2});
  expect(a.days.find(d=>d.date==="2026-12-16")).toMatchObject({count:1,accepted:1});expect(a.difficulty).toEqual([{name:"800..1199",count:1},{name:"Unknown",count:1}]);expect(a.firstSolveDays).toHaveLength(2);
 });
 it("imports separate tracks and real-shaped community data, retaining partial results when optional sources fail",async()=>{
  vi.stubGlobal("fetch",vi.fn(async(input:URL|string)=>{const u=new URL(input);if(u.pathname.endsWith("/users/dev"))return new Response(html);if(u.pathname.endsWith("/history/json"))return Response.json(u.searchParams.get("contestType")==="algo"?[contest]:[]);if(u.pathname.endsWith("/submissions"))return Response.json([row]);if(u.pathname.endsWith("problem-models.json"))return Response.json({abc_a:{difficulty:850}});if(u.pathname.endsWith("streak_rank"))return Response.json({count:20,rank:4});if(u.pathname.endsWith("rated_point_sum_rank"))return Response.json({count:1234,rank:9});return new Response(null,{status:503})}));
  const a=await fetchAtcoderAnalytics("dev",12,new Date("2026-12-16T18:00:00Z"));expect(a).toMatchObject({solvedRank:12,profile:{photo:avatar},algorithm:{rating:1000},heuristic:{rating:null},streakJst:20,ratedPointSum:1234,activity:{complete:true,submissions:1,solved:1}});expect(a.languageRanks).toBeUndefined();
 });
});

it("stops on a full same-second page without pretending the history is complete",async()=>{const batch=Array.from({length:500},(_,i)=>({...row,id:i+1}));vi.stubGlobal("fetch",vi.fn(async(input:URL|string)=>{const u=new URL(input);return u.pathname.endsWith("/submissions")?Response.json(batch):new Response(null,{status:503})}));const a=await fetchAtcoderAnalytics("dev",12,new Date("2026-12-16T18:00:00Z"));expect(a.activity?.complete).toBe(false);expect(a.activity?.submissions).toBe(0);});
it("stops community requests after rate limit",async()=>{const f=vi.fn(async(input:URL|string)=>new Response(null,{status:new URL(input).hostname==="kenkoooo.com"?429:503}));vi.stubGlobal("fetch",f);const a=await fetchAtcoderAnalytics("dev",12);expect(a.solvedRank).toBe(12);expect(f.mock.calls.filter(([url])=>new URL(url).hostname==="kenkoooo.com")).toHaveLength(1)});
