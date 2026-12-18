import {describe,it,expect} from "vitest";
import {validateProfileEntries} from "./profile-validation";
describe("profile entry validation",()=>{
 const role={title:"Engineer",organization:"Example",period:"",description:"",startDate:"2025-09"};
 it("validates required fields and URLs before writing",()=>{
  expect(validateProfileEntries("experience",[{...role,title:" "}])[0].field).toBe("title");
  expect(validateProfileEntries("links",[{label:"Site",url:"javascript:alert(1)"}])[0].field).toBe("url");
  expect(validateProfileEntries("links",[{label:"Site",url:"https://user:pass@example.com"}]).length).toBeGreaterThan(0);
  expect(validateProfileEntries("links",[{label:"Site",url:"https://example.com"}])).toEqual([]);
 });
 it("rejects reversed dates or current roles with an end date",()=>{
  expect(validateProfileEntries("experience",[{...role,endDate:"2025-08"}])[0].field).toBe("endDate");
  expect(validateProfileEntries("education",[{...role,current:true,endDate:"2026-02"}])[0].field).toBe("endDate");
  expect(validateProfileEntries("experience",[{...role,current:true,endDate:""}])).toEqual([]);
  expect(validateProfileEntries("certifications",[{label:"Credential",url:"",startDate:"2026-01",endDate:"2025-01"}])[0].field).toBe("endDate");
 });
 it("validates all entries and optional profile sections",()=>{
  expect(validateProfileEntries("languages",[{title:"English",detail:"Professional working"}])).toEqual([]);
  expect(validateProfileEntries("publications",[{title:"Paper",date:"2026-01",endDate:"2025-01"}])[0].index).toBe(0);
  expect(validateProfileEntries("links",Array.from({length:31},()=>({label:"Site",url:"https://example.com"})))[0].index).toBe(-1);
  expect(validateProfileEntries("invalid",[])[0].index).toBe(-1);
 });
});
