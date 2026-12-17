import {describe,expect,it} from "vitest";
import {publicDemo,demoHandle} from "./public-demo";
import {portfolioSchema} from "./portfolio";
import {templates} from "./templates";
import {techProviders} from "./tech-schema";
import {codingPlatforms} from "./manual-coding";

describe("fictional public portfolio",()=>{
 it("uses the same fictional identity in every template without publication or contact permissions",()=>{
  for(const template of templates){
   const p=publicDemo(template.id);
   expect(portfolioSchema.safeParse(p).success).toBe(true);
   expect(p.name).toBe("John Doe");
   expect(p.githubLogin).toBe(demoHandle);
   expect(p.appearance.composition).toBe(template.id);
   expect(p.searchIndexEnabled).toBe(false);
   expect(p.discoverable).toBe(false);
   expect(p.contactEnabled).toBe(false);
   expect(p.analyticsEnabled).toBe(false);
   expect(p.linkedin?.url).toBe("");
   expect(p.waka).toBeNull();
   expect(p.avatar).toBe("");
  }
 });
 it("covers every supported coding and registry provider with format-correct demo records",()=>{
  const p=publicDemo();
  expect([...(p.leetcode?["leetcode"]:[]),...p.manualCoding.map(x=>x.platform)].sort()).toEqual([...codingPlatforms].sort());
  expect(p.leetcode?.metrics.handle).toBe(demoHandle);
  expect(p.leetcode?.source).toBe("demo");
  expect(p.manualCoding.every(x=>x.handle===demoHandle&&x.source==="demo")).toBe(true);
  expect(p.manualCoding.find(x=>x.platform==="atcoder")?.atcoder?.algorithm?.history.length).toBeGreaterThan(0);
  expect(Object.values(p.external).every(x=>x?.handle===demoHandle)).toBe(true);
  expect(p.techSources.map(x=>x.provider).sort()).toEqual([...techProviders].sort());
  expect(p.techSources.every(x=>x.source==="demo")).toBe(true);
  expect(p.wakaStats?.languages.length).toBeGreaterThan(0);
 });
 it("keeps example projects and article destinations non-routable and charts internally consistent",()=>{
  const p=publicDemo(),m=p.leetcode!.metrics;
  const urls=[...p.projects.map(x=>x.url),...p.certifications.map(x=>x.url),...(p.external.dev?.articles??[]).map(x=>x.url),...(p.external.gitlab?.projects??[]).map(x=>x.url)];
  expect(urls.every(url=>new URL(url).hostname==="example.invalid")).toBe(true);
  expect(p.projects.every(x=>Boolean(x.showcase.problem&&x.showcase.solution&&x.showcase.outcome))).toBe(true);
  expect(p.githubCalendar?.total).toBe(p.githubCalendar?.days.reduce((n,d)=>n+d.count,0));
  expect(m.solved.solved).toBe(m.easy.solved+m.medium.solved+m.hard.solved);
  expect(m.solved.total).toBe(m.easy.total+m.medium.total+m.hard.total);
  expect(p.external.codeforces?.rating).toBe(p.external.codeforces?.stats?.history.at(-1)?.rating);
 });
});
