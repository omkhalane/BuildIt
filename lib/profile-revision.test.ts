import {describe,it,expect} from "vitest";
import {initialPortfolio,portfolioSchema,publicSnapshot} from "./portfolio";
import {profileRevision} from "./profile-revision";
import {duplicateProfileEntries,validateProfileEntries} from "./profile-validation";
import {additionalKeys} from "./profile-details";
describe("profile revision and typed entry validation",()=>{
 const draft=initialPortfolio("Dev","dev");
 it("detects stale same-section changes including reorder / delete",()=>{
  const entries=[{title:"A"},{title:"B"}];
  const p=portfolioSchema.parse({...draft,additionalProfile:{courses:entries}});
  expect(profileRevision(p,"courses")).not.toBe(profileRevision({...p,additionalProfile:{courses:[...entries].reverse()}},"courses"));
  expect(profileRevision(p,"courses")).not.toBe(profileRevision({...p,additionalProfile:{courses:[entries[0]]}},"courses"));
  expect(profileRevision(p,"courses")).toBe(profileRevision({...p,name:"Updated"},"courses"));
  expect(profileRevision(p,"basic")).not.toBe(profileRevision({...p,name:"Updated"},"basic"));
 });
 it("normalizes absent section and object-key ordering",()=>{
  expect(profileRevision(draft,"courses")).toBe(profileRevision({...draft,additionalProfile:{courses:[]}},"courses"));
  const a={...draft,additionalProfile:{courses:[{title:"A",organization:"B"}]}};
  const b={...draft,additionalProfile:{courses:[{organization:"B",title:"A"}]}};
  expect(profileRevision(a,"courses")).toBe(profileRevision(b,"courses"));
 });
 it("covers every editable additional section",()=>{
  for(const section of additionalKeys){expect(profileRevision(draft,section)).toMatch(/^[a-f0-9]{64}$/);expect(validateProfileEntries(section,[{title:"Sample"}])).toEqual([])}
 });
 it("validates score bounds, numeric input and recommendation permission",()=>{
  expect(validateProfileEntries("testScores",[{title:"Exam",score:"99",maxScore:"100"}])).toEqual([]);
  expect(validateProfileEntries("testScores",[{title:"Exam",score:"101",maxScore:"100"}])[0].field).toBe("score");
  expect(validateProfileEntries("testScores",[{title:"Exam",score:"NaN"}])[0].field).toBe("score");
  expect(validateProfileEntries("recommendations",[{title:"Mentor",permissionConfirmed:false}])[0].field).toBe("permissionConfirmed");
  expect(validateProfileEntries("recommendations",[{title:"Legacy"}])).toEqual([]);
 });
 it("warns about duplicate links without blocking legitimate legacy entries",()=>{
  expect(duplicateProfileEntries("links",[{label:"Site",url:"https://example.com/"},{label:"Homepage",url:"https://EXAMPLE.com/#about"}])).toEqual([1]);
  expect(duplicateProfileEntries("experience",[{title:"Engineer",organization:"A",startDate:"2020-01"},{title:"Engineer",organization:"A",startDate:"2024-01"}])).toEqual([]);
 });
 it("retains legacy and typed fields through schema/public snapshots",()=>{
  const p=portfolioSchema.parse({...draft,additionalProfile:{testScores:[{title:"Exam",detail:"Legacy grade",score:"90",maxScore:"100"}],patents:[{title:"Patent",jurisdiction:"India",status:"Granted"}]}});
  expect(publicSnapshot(p).additionalProfile?.testScores?.[0]).toMatchObject({detail:"Legacy grade",score:"90",maxScore:"100"});
  expect(publicSnapshot(p).additionalProfile?.patents?.[0].status).toBe("Granted");
 });
});
