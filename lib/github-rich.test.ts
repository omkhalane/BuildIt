import {afterEach,describe,expect,it,vi} from "vitest";
import {initialPortfolio,mergeProjects,projectSchema,publicSnapshot} from "./portfolio";
import {normalizeRepository} from "./github-import-data";
import {enrichGithubProjects,fetchGithubInsights,sourceRepoName} from "./github-rich";
import {extractWebsitePreview,extractPublicAchievements,fetchWebsitePreview} from "./github-preview";
import {languagePercent} from "./github-rich-schema";
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()});
const project=projectSchema.parse({id:"11",name:"Demo",url:"https://github.com/dev/demo",description:"",language:"TypeScript",stars:1,source:"github",visible:false});
const repo={databaseId:11,name:"demo",isPrivate:false,isFork:false,isArchived:false,owner:{login:"dev",databaseId:123},forkCount:3,stargazerCount:8,watchers:{totalCount:2},homepageUrl:"https://demo.pages.dev",openGraphImageUrl:"https://opengraph.githubassets.com/hash/dev/demo",usesCustomOpenGraphImage:true,defaultBranchRef:{name:"main"},licenseInfo:{spdxId:"MIT",name:"MIT"},repositoryTopics:{nodes:[{topic:{name:"typescript"}}]},languages:{totalSize:100,edges:[{size:75,node:{name:"TypeScript"}},{size:25,node:{name:"CSS"}}]},createdAt:"2026-01-01T00:00:00Z",pushedAt:"2026-12-01T00:00:00Z",refs:{totalCount:1,nodes:[{name:"v1"}]},latestRelease:{name:"First release",tagName:"v1",publishedAt:"2026-12-01T00:00:00Z",isDraft:false}};
describe("rich repository data",()=>{
 it("imports basic metadata without confusing legacy watchers_count with true subscribers",()=>{
  const p=normalizeRepository({id:11,name:"demo",description:null,language:"TS",html_url:"https://github.com/dev/demo",private:false,fork:false,owner:{id:123},stargazers_count:8,forks_count:3,watchers_count:8,topics:["typescript"],homepage:"https://demo.pages.dev"}, "123",new Set());
  expect(p?.github).toMatchObject({repoName:"demo",forks:3,topics:["typescript"],homepage:"https://demo.pages.dev"});
  expect(p?.github?.watchers).toBeUndefined();
 });
 it("retrieves real language byte shares, watcher totals, release and safe social image and rejects private/foreign repos",async()=>{
  vi.stubEnv("GITHUB_PUBLIC_API_TOKEN","fixture");const f=vi.fn().mockResolvedValue(Response.json({data:{r0:repo,r1:{...repo,databaseId:12,isPrivate:true},r2:{...repo,databaseId:13,owner:{login:"other",databaseId:999}}}}));vi.stubGlobal("fetch",f);
  const result=await enrichGithubProjects("123","dev",[project,{...project,id:"12",url:"https://github.com/dev/private"},{...project,id:"13",url:"https://github.com/dev/foreign"}]);
  expect(result).toHaveLength(1);expect(result[0]).toMatchObject({id:"11",stars:8,github:{forks:3,watchers:2,gitTags:["v1"],latestRelease:{tag:"v1"},languageTotalBytes:100}});
  expect(languagePercent(result[0].github.languages![0].bytes,100)).toBe(75);expect(f).toHaveBeenCalledTimes(1);
  expect(sourceRepoName({...project,url:"https://example.org/custom",sourceFields:{name:"Demo",description:"",language:"TS",url:"https://github.com/dev/demo"}},"dev")).toBe("demo");
 });
 it("preserves enriched data, selected cover and manual project curation on ordinary repository refresh",()=>{
  const existing={...project,visible:true,github:{repoName:"demo",watchers:3,socialImage:"https://opengraph.githubassets.com/a/dev/demo"},showcase:{...project.showcase,cover:"github" as const}};
  const [updated]=mergeProjects([existing],[{...project,github:{repoName:"demo",forks:4,watchers:undefined}}]);
  expect(updated).toMatchObject({visible:true,github:{watchers:3,forks:4},showcase:{cover:"github"}});
 });
});
describe("preview boundaries",()=>{
 it("extracts same-origin OG URLs from a managed HTTPS site and refuses untrusted sources",()=>{
  const html='<head><meta content="/cover.png" property="og:image"></head>';
  expect(extractWebsitePreview(html,"https://demo.pages.dev")).toBe("https://demo.pages.dev/cover.png");
  expect(extractWebsitePreview(html,"https://example.com")).toBeNull();
  expect(extractWebsitePreview('<meta property="og:image" content="http://127.0.0.1/private">',"https://demo.pages.dev")).toBeNull();
  expect(extractWebsitePreview('<meta property="og:image" content="https://other.pages.dev/cover.png">',"https://demo.pages.dev")).toBeNull();
 });
 it("does not request arbitrary homepages",async()=>{const f=vi.fn();vi.stubGlobal("fetch",f);expect(await fetchWebsitePreview("https://127.0.0.1")).toBeNull();expect(f).not.toHaveBeenCalled()});
 it("recognizes only known public achievement images and never invents a tier",()=>{
  const html='<img alt="Achievement: Pull Shark" src="https://github.githubassets.com/assets/pull-shark-silver-123.png"><img alt="Achievement: YOLO" src="https://evil.example/assets/yolo.png"><img alt="Achievement: Quickdraw" src="https://github.githubassets.com/assets/quickdraw-default-123.png">';
  expect(extractPublicAchievements(html)).toMatchObject([{name:"Pull Shark",tier:"silver",source:"public-profile"},{name:"Quickdraw",source:"public-profile"}]);
  expect(extractPublicAchievements(html)[1].tier).toBeUndefined();
 });
});
it("imports only authored public merged PRs, distinguishes own/external, and defaults to private publication",async()=>{
 vi.stubEnv("GITHUB_PUBLIC_API_TOKEN","fixture");
 const pr={number:1,title:"Fix",url:"https://github.com/dev/demo/pull/1",mergedAt:"2026-12-10T00:00:00Z",author:{login:"dev",databaseId:123},repository:{nameWithOwner:"dev/demo",isPrivate:false,owner:{login:"dev"}}};
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({data:{user:{databaseId:123,login:"dev",followers:{totalCount:13},following:{totalCount:14},repositories:{totalCount:24}},search:{issueCount:2,nodes:[pr,{...pr,number:2,url:"https://github.com/other/demo/pull/2",repository:{nameWithOwner:"other/demo",isPrivate:false,owner:{login:"other"}}},{...pr,repository:{...pr.repository,isPrivate:true}},{...pr,author:{login:"other",databaseId:999}}]}}})));
 const data=await fetchGithubInsights("123","dev");expect(data.merged.map(x=>x.own)).toEqual([true,false]);expect(data.visible).toBe(false);
 const p={...initialPortfolio("Dev","dev"),githubInsights:data,githubAchievements:[{name:"Pull Shark" as const}],githubAchievementsVisible:false};
 expect(publicSnapshot(p).githubInsights).toBeNull();expect(publicSnapshot(p).githubAchievements).toEqual([]);
 expect(publicSnapshot({...p,githubInsights:{...data,visible:true},githubAchievementsVisible:true}).githubInsights?.merged).toHaveLength(2);
});
