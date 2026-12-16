import {afterEach,describe,expect,it,vi} from "vitest";
import {codeforcesPhoto,detailedCodeforces} from "./codeforces-rich";
import {codeforces} from "./integrations";
import {codeforcesStats} from "./coding-stats";
import {initialPortfolio,publicSnapshot,avatarSchema} from "./portfolio";
import {profileEditorData} from "./workspace-data";
afterEach(()=>vi.unstubAllGlobals());
const photo="https://userpic.codeforces.org/123/avatar/abc.jpg";
const title="https://userpic.codeforces.org/123/title/xyz.jpg";
const now=new Date("2026-12-16T12:00:00Z");
const t=Math.floor(now.getTime()/1000);
const problem={contestId:1,index:"A",name:"Example",rating:1200,tags:["dp","math","dp"]};
const row={id:1,creationTimeSeconds:t-86400,verdict:"OK",programmingLanguage:"GNU C++20",contestId:1,author:{participantType:"CONTESTANT"},problem};
describe("Codeforces rich profile",()=>{
 it("accepts only provider-owned image URLs and normalizes protocol-relative photos",()=>{
  expect(codeforcesPhoto("//userpic.codeforces.org/123/avatar/abc.jpg")).toBe(photo);
  for(const x of ["https://example.org/123/avatar/abc.jpg","https://userpic.codeforces.org.evil.test/123/avatar/abc.jpg","https://userpic.codeforces.org/123/avatar/abc.jpg?token=secret","http://userpic.codeforces.org/123/avatar/abc.jpg"])expect(codeforcesPhoto(x)).toBeUndefined();
  expect(avatarSchema.safeParse(photo).success).toBe(true);
 });
 it("imports public identity suggestions but does not publish raw personal fields or photo candidates",async()=>{
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({status:"OK",result:[{handle:"dev",registrationTimeSeconds:123,firstName:"Example",lastName:"Developer",country:"India",city:"Pune",organization:"Example College",rating:1500,maxRating:1600,maxRank:"expert",contribution:-2,friendOfCount:4,avatar:photo,titlePhoto:title,email:"not-stored@example.test",lastOnlineTimeSeconds:1234}]})));
  const cf=await codeforces("dev");expect(cf?.profile).toMatchObject({firstName:"Example",city:"Pune",avatar:photo,titlePhoto:title,contribution:-2});
  expect(cf?.profile).not.toHaveProperty("email");expect(cf?.profile).not.toHaveProperty("lastOnlineTimeSeconds");
  const p=initialPortfolio("Original","dev");p.external.codeforces=cf;
  expect(profileEditorData(p).codeforcesProfile?.avatar).toBe(photo);
  expect(p.avatar).not.toBe(photo);expect(publicSnapshot(p).external.codeforces?.profile).not.toHaveProperty("firstName");expect(publicSnapshot(p).external.codeforces?.profile).not.toHaveProperty("avatar");
  expect(publicSnapshot({...p,avatar:photo}).avatar).toBe(photo);
  p.appearance.hidden=["coding"];expect(publicSnapshot(p).external.codeforces).toBeNull();
 });
});
describe("Codeforces history analytics",()=>{
 it("deduplicates submissions and solved problems, recognizes named problemsets and separates verdict and language counts",()=>{
  const data=detailedCodeforces([row,row,{...row,id:2,verdict:"WRONG_ANSWER",creationTimeSeconds:t,problem:{...problem,index:"B"}},{...row,id:3,creationTimeSeconds:t,programmingLanguage:"Python 3"},{...row,id:4,creationTimeSeconds:t,problem:{problemsetName:"acmsguru",index:"A",name:"Named",rating:900},author:{participantType:"PRACTICE"}}],[],false,now);
  expect(data).toMatchObject({complete:false,submissions:4,attempted:3,solved:2,acceptedSubmissions:3,activeDays:2,currentStreak:2,longestStreak:2,participatedContests:1});
  expect(data.tags).toEqual([{name:"dp",count:1},{name:"math",count:1}]);expect(data.difficulty).toEqual([{rating:900,count:1},{rating:1200,count:1}]);
  expect(data.days.at(-1)).toMatchObject({count:3,accepted:2});expect(data.recentSolved).toHaveLength(2);
 });
 it("fetches an additional page after a full first page and identifies end of history",async()=>{
  const rows=Array.from({length:1000},(_,i)=>({...row,id:i+1}));
  const f=vi.fn().mockResolvedValueOnce(Response.json({status:"OK",result:[{handle:"dev",registrationTimeSeconds:123}]})).mockResolvedValueOnce(Response.json({status:"OK",result:[]})).mockResolvedValueOnce(Response.json({status:"OK",result:rows})).mockResolvedValueOnce(Response.json({status:"OK",result:[{...row,id:1001,problem:{...problem,index:"B"}}]}));
  vi.stubGlobal("fetch",f);const result=await codeforcesStats("dev","registered:123:dev");expect(result.detailed).toMatchObject({complete:true,submissions:1001,solved:2});expect(result.sampleSize).toBe(1000);expect(f).toHaveBeenCalledTimes(4);
 });
});
