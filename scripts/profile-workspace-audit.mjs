import assert from "node:assert/strict";
import postgres from "postgres";
import {demoDb,demoId} from "./demo-fixture.mjs";

export async function inspectProfileWorkspace(page,go){
 if(process.env.DATABASE_URL!==demoDb||process.env.BUILDIT_DEMO_MODE!=="1")throw Error("Isolated demo only");
 const sql=postgres(demoDb,{max:1});
 const [before]=await sql`SELECT buildit_read_draft(portfolios) AS draft,published FROM portfolios WHERE github_id=${demoId}`;
 try{
  await page.setViewportSize({width:1440,height:900});
  await go("/dashboard?view=profile");
  const nav=page.getByRole("navigation",{name:"Profile sections"});
  await nav.getByRole("link",{name:"Basic details",exact:true}).waitFor();
  assert.equal(await page.getByRole("navigation",{name:"Workspace",exact:true}).count(),0);
  assert.equal(await nav.getByRole("link",{name:"Basic details",exact:true}).getAttribute("aria-current"),"page");
  assert.equal(await page.locator("main .career-editor").count(),0);
  await page.screenshot({path:"demo-browser-artifacts/profile-basic.png",animations:"disabled"});
  await page.getByLabel("Display name", {exact:false}).fill("QA profile name");
  await page.getByRole("button",{name:"Save changes",exact:true}).click();
  await page.getByText("Draft saved. Publish to update your portfolio.",{exact:true}).waitFor();
  const [basic]=await sql`SELECT buildit_read_draft(portfolios) AS draft,published FROM portfolios WHERE github_id=${demoId}`;
  assert.equal(basic.draft.name,"QA profile name");
  assert.deepEqual(basic.draft.skills,before.draft.skills);
  assert.deepEqual(basic.draft.experience,before.draft.experience);
  assert.deepEqual(basic.published,before.published);
  await nav.getByRole("link",{name:"Skills",exact:true}).click();
  await page.getByRole("heading",{name:"Skills",exact:true}).waitFor();
  assert.equal(await page.getByLabel("Display name",{exact:false}).count(),0);
  await page.getByLabel("Add a skill").fill("QA Skill");
  await page.getByRole("button",{name:"Add skill",exact:true}).click();
  await page.getByRole("button",{name:"Save changes",exact:true}).click();
  await page.getByText("Draft saved. Publish to update your portfolio.",{exact:true}).waitFor();
  const [skill]=await sql`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${demoId}`;
  assert.equal(skill.draft.name,"QA profile name");
  assert.ok(skill.draft.skills.includes("QA Skill"));
  await nav.getByRole("link",{name:"Work experience",exact:true}).click();
  await page.getByRole("heading",{name:"Work experience",exact:true}).waitFor();
  await page.getByRole("button",{name:"Add role",exact:true}).first().click();
  await page.getByRole("button",{name:"Save changes",exact:true}).click();
  await page.getByRole("alert").filter({hasText:"Check the highlighted fields"}).waitFor();
  await page.getByLabel("Job title",{exact:false}).fill("QA role");
  await page.getByLabel("Organization",{exact:true}).fill("Example company");
  await page.getByLabel("Employment type",{exact:true}).selectOption("Internship");
  await page.getByLabel("Start date",{exact:true}).fill("2025-01");
  await page.getByLabel("End date (or expected)",{exact:true}).fill("2024-12");
  await page.getByRole("button",{name:"Save changes",exact:true}).click();
  await page.getByText("End date must be on or after the start date.",{exact:true}).waitFor();
  await page.getByLabel("Currently working here",{exact:true}).check();
  assert.equal(await page.getByLabel("End date (or expected)",{exact:true}).isDisabled(),true);
  await page.screenshot({path:"demo-browser-artifacts/profile-experience.png",animations:"disabled"});
  await page.getByRole("button",{name:"Save changes",exact:true}).click();
  await page.getByText("Draft saved. Publish to update your portfolio.",{exact:true}).waitFor();
  const [experience]=await sql`SELECT buildit_read_draft(portfolios) AS draft,published FROM portfolios WHERE github_id=${demoId}`;
  assert.ok(experience.draft.experience.some(entry=>entry.title==="QA role"&&entry.current===true&&entry.endDate===""));
  assert.deepEqual(experience.published,before.published);
  // Two tabs loaded against the same section must not silently overwrite.
  const second=await page.context().newPage();
  try{
   await nav.getByRole("link",{name:"Basic details",exact:true}).click();
   await page.getByLabel("Display name",{exact:false}).waitFor();
   await second.goto(new URL("/dashboard?view=profile",page.url()).href,{waitUntil:"networkidle"});
   await second.getByLabel("Display name",{exact:false}).fill("Stale QA draft");
   await page.getByLabel("Display name",{exact:false}).fill("Newer QA draft");
   await page.getByRole("button",{name:"Save changes",exact:true}).click();
   await page.getByText("Draft saved. Publish to update your portfolio.",{exact:true}).waitFor();
   await second.getByRole("button",{name:"Save changes",exact:true}).click();
   await second.getByRole("alert").filter({hasText:"This section changed elsewhere"}).waitFor();
   assert.equal(await second.getByLabel("Display name",{exact:false}).inputValue(),"Stale QA draft");
   const [newer]=await sql`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${demoId}`;
   assert.equal(newer.draft.name,"Newer QA draft");
   await second.getByRole("button",{name:"Discard",exact:true}).click();
  }finally{await second.close()}
  // Exercise a typed extra section with a reversible, fixture-only CRUD test.
  await nav.getByRole("link",{name:"Courses",exact:true}).click();
  await page.getByRole("button",{name:"Add course",exact:true}).click();
  await page.getByRole("textbox",{name:"Course *",exact:true}).fill("QA temporary course");
  await page.getByLabel("Completion",{exact:true}).selectOption("Completed");
  await page.getByRole("button",{name:"Save changes",exact:true}).click();
  await page.getByText("Draft saved. Publish to update your portfolio.",{exact:true}).waitFor();
  await go("/dashboard?view=profile&section=courses");
  await page.getByRole("button",{name:/QA temporary course.*No additional details/}).waitFor();
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Remove QA temporary course",exact:true}).click();
  await page.getByRole("button",{name:"Save changes",exact:true}).click();
  await page.getByText("Draft saved. Publish to update your portfolio.",{exact:true}).waitFor();
  const [clean]=await sql`SELECT buildit_read_draft(portfolios) AS draft,published FROM portfolios WHERE github_id=${demoId}`;
  assert.ok(!clean.draft.additionalProfile?.courses?.some(entry=>entry.title==="QA temporary course"));
  assert.deepEqual(clean.published,before.published);
  await nav.getByRole("link",{name:"Projects",exact:true}).click();
  await page.getByRole("heading",{name:"Projects",exact:true}).waitFor();
  assert.equal(await nav.getByRole("link",{name:"Projects",exact:true}).getAttribute("aria-current"),"page");
  await nav.getByRole("link",{name:"Back to workspace",exact:true}).click();
  await page.getByRole("navigation",{name:"Workspace",exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});
  await go("/dashboard?view=profile&section=education");
  await page.getByRole("button",{name:"Education",exact:true}).click();
  await nav.getByRole("link",{name:"Education",exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth<=4));
  await page.screenshot({path:"demo-browser-artifacts/profile-mobile.png",animations:"disabled"});
 }finally{
  await sql`UPDATE portfolios SET draft=${JSON.stringify(before.draft)}::text::jsonb WHERE github_id=${demoId}`;
  await sql.end();
  await page.setViewportSize({width:1440,height:900});
 }
}
