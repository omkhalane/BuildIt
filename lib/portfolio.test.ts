import {describe,it,expect} from "vitest";import {initialPortfolio,mergeProjects,projectSchema,showcaseSchema,publicSnapshot,httpUrl,projectOverrides,restoreProjectSource,pendingProjectOverrides,acknowledgeProjectSource} from "./portfolio";
const project=projectSchema.parse({id:"1",name:"Original",description:"",url:"https://github.com/a/b",language:"TS",stars:1});
describe("portfolio privacy and sync",()=>{it("preserves manual overrides and visibility",()=>{const old={...project,name:"Curated",custom:true,visible:false};expect(mergeProjects([old],[{...project,stars:4}])[0]).toMatchObject({name:"Curated",visible:false,stars:4})});it("hides new imports",()=>expect(mergeProjects([],[project])[0].visible).toBe(false));it("removes no-longer-public repos",()=>expect(mergeProjects([project],[])).toEqual([]));it("publishes visible projects only",()=>expect(publicSnapshot({...initialPortfolio("A","abc"),projects:[{...project,visible:false}]}).projects).toEqual([]));it("rejects unsafe schemes",()=>expect(httpUrl.safeParse("javascript:alert(1)").success).toBe(false));it("preserves manual projects",()=>expect(mergeProjects([{...project,source:"manual"}],[])).toHaveLength(1))})
it("publishes only explicitly selected developer sources",()=>{const p=initialPortfolio("Test","test");p.techSources=[{provider:"npm",handle:"sample",title:"Sample",description:"",metrics:[],syncedAt:new Date().toISOString(),visible:false,source:"public-api"}];expect(publicSnapshot(p).techSources).toEqual([]);p.techSources[0].visible=true;expect(publicSnapshot(p).techSources).toHaveLength(1);p.appearance.hidden=["developer"];expect(publicSnapshot(p).techSources).toEqual([])});

it("refreshes untouched fields and preserves edited fields independently",()=>{const imported=mergeProjects([],[project])[0];const curated={...imported,name:"My curated project",custom:true,visible:true};const next=mergeProjects([curated],[{...project,name:"Renamed upstream",description:"New description",language:"Rust",stars:5}])[0];expect(next).toMatchObject({name:"My curated project",description:"New description",language:"Rust",stars:5,visible:true});expect(next.sourceFields?.name).toBe("Renamed upstream");expect(publicSnapshot({...initialPortfolio("A","abc"),projects:[next]}).projects[0].sourceFields).toBeUndefined()});
it("keeps legacy custom fields on the first refresh",()=>{const legacy={...project,name:"Local",description:"Local detail",custom:true};const next=mergeProjects([legacy],[{...project,description:"Upstream"}])[0];expect(next.description).toBe("Local detail");expect(next.sourceFields?.description).toBe("Upstream")});
it("new portfolios default to search indexing disabled",()=>{expect(initialPortfolio("A","abc").searchIndexEnabled).toBe(false)});

it("reviews and restores individual source fields without losing curated media or accepting stale edits",()=>{const [imported]=mergeProjects([], [project]);const edited={...imported,name:"My curated name",description:"My curated description",custom:true,visible:true};const [refreshed]=mergeProjects([edited],[{...project,name:"New source name"}]);expect(projectOverrides(refreshed)).toEqual(["name","description"]);expect(restoreProjectSource(refreshed,"name","Old source","My curated name")).toBeNull();const restored=restoreProjectSource(refreshed,"name","New source name","My curated name");expect(restored).toMatchObject({name:"New source name",description:"My curated description",showcase:edited.showcase,visible:true});expect(projectOverrides(restored!)).toEqual(["description"])});

it("validates optional screenshot descriptions and keeps legacy media readable",()=>{expect(showcaseSchema.safeParse({}).success).toBe(true);expect(showcaseSchema.safeParse({screenshots:[],screenshotAlt:["Extra text"]}).success).toBe(false);expect(showcaseSchema.safeParse({screenshots:["data:image/jpeg;base64,/9j/AAAA"],screenshotAlt:["A project dashboard"]}).success).toBe(true);expect(showcaseSchema.safeParse({screenshots:["data:image/jpeg;base64,/9j/AAAA"],screenshotAlt:["x".repeat(241)]}).success).toBe(false)});

it("acknowledges exact draft/source pairs, reopens changed pairs and strips private review data",()=>{
 const [initial]=mergeProjects([], [project]);
 const curated={...initial,name:"Curated",custom:true,visible:true};
 expect(pendingProjectOverrides(curated)).toEqual(["name"]);
 expect(acknowledgeProjectSource(curated,"name","stale","Curated")).toBeNull();
 const kept=acknowledgeProjectSource(curated,"name","Original","Curated")!;
 expect(pendingProjectOverrides(kept)).toEqual([]);
 expect(pendingProjectOverrides({...kept,name:"Changed draft"})).toEqual(["name"]);
 const [same]=mergeProjects([kept],[project]);expect(pendingProjectOverrides(same)).toEqual([]);
 const [changed]=mergeProjects([same],[{...project,name:"New upstream"}]);expect(pendingProjectOverrides(changed)).toEqual(["name"]);
 expect(changed.name).toBe("Curated");
 expect(publicSnapshot({...initialPortfolio("A","abc"),projects:[kept]}).projects[0].sourceReview).toBeUndefined();
 expect(pendingProjectOverrides(restoreProjectSource(changed,"name","New upstream","Curated")!)).toEqual([]);
});
