import {describe,it,expect,afterAll} from "vitest";
import {db} from "./db";
import {initialPortfolio,projectSchema} from "./portfolio";
import {publishPortfolio} from "./publication";
import {readPublicMedia} from "./public-media";
const run=process.env.TEST_DATABASE==="1"?describe:describe.skip;
const jpeg=(w:number,h:number)=>"data:image/jpeg;base64,"+Buffer.from([255,216,255,192,0,8,8,h>>8,h&255,w>>8,w&255,1,255,217]).toString("base64");
if(process.env.TEST_DATABASE==="1")afterAll(async()=>{await db().end()});
run("normalized live media",()=>{it("deduplicates live and history, enforces owner scope and public visibility, and deletes data",async()=>{
 const owner="ci-normalized-media",other="ci-other-media",avatar=jpeg(256,256),cover=jpeg(640,360);
 const project=projectSchema.parse({id:"one",name:"Visible",description:"",url:"https://github.com/example/one",language:"TS",stars:0,source:"manual",visible:true,showcase:{screenshots:[cover]}});
 const p={...initialPortfolio("Media fixture","mediafixture"),avatar,searchIndexEnabled:true,experience:[{title:"Engineer",organization:"Test",period:"2026",description:"",media:[cover]}],education:[{title:"Degree",organization:"Test",period:"2026",description:"",media:[cover]}],certifications:[{label:"Credential",url:"",media:[cover]}],projects:[project,{...project,id:"two",visible:false}]};
 try{
  const [cfg]=await db()`SELECT normalized FROM portfolio_storage_config WHERE singleton`;
  // CI explicitly enables normalization; ordinary local test runs may exercise inline mode.
  if(!cfg.normalized)return;
  await db()`INSERT INTO portfolios(github_id,username,draft,onboarding_step) VALUES(${owner},${owner},${JSON.stringify(p)}::text::jsonb,4)`;
  expect(await readPublicMedia(owner,"avatar")).toBeNull();
  await publishPortfolio(owner);
  const [raw]=await db()`SELECT draft,published,buildit_read_draft(portfolios) AS full_draft,buildit_read_published(portfolios) AS full_published FROM portfolios WHERE github_id=${owner}`;
  expect(raw.draft.avatar).toMatch(/^buildit-history-media:/);
  expect(raw.published.avatar).toBe(raw.draft.avatar);
  expect(raw.draft.experience[0].media[0]).toMatch(/^buildit-history-media:/);expect(raw.full_draft.experience[0].media).toEqual([cover]);expect(raw.full_published.education[0].media).toEqual([cover]);expect(raw.full_published.certifications[0].media).toEqual([cover]);expect(raw.full_draft.avatar).toBe(avatar);expect(raw.full_published.avatar).toBe(avatar);
  expect(await db()`SELECT hash FROM portfolio_history_media WHERE github_id=${owner}`).toHaveLength(2);
  expect(await readPublicMedia(owner,"avatar")).toEqual({image:avatar,indexable:true});
  expect(await readPublicMedia(owner,"project-one-0")).toEqual({image:cover,indexable:true});
  expect(await readPublicMedia(owner,"project-two-0")).toBeNull();
  await expect(db()`INSERT INTO portfolios(github_id,username,draft) VALUES(${other},${other},${JSON.stringify({...p,avatar:raw.draft.avatar,projects:[]})}::text::jsonb)`).rejects.toThrow();
  await db()`UPDATE portfolios SET published=jsonb_set(published,'{appearance,hidden}','["projects"]'::jsonb) WHERE github_id=${owner}`;
  expect(await readPublicMedia(owner,"project-one-0")).toBeNull();
  await db()`UPDATE portfolios SET suspended_at=now() WHERE github_id=${owner}`;
  expect(await readPublicMedia(owner,"avatar")).toBeNull();
  await db()`DELETE FROM portfolios WHERE github_id=${owner}`;
  expect(await db()`SELECT hash FROM portfolio_history_media WHERE github_id=${owner}`).toHaveLength(0);
 }finally{await db()`DELETE FROM portfolios WHERE github_id IN (${owner},${other})`}
})});

