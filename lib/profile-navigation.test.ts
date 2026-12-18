import {describe,it,expect} from "vitest";
import {profileGroups,profileItems,profileHref,profileSection,isProfileView,coreCareerSections} from "./profile-navigation";
import {additionalKeys} from "./profile-details";
describe("focused profile workspace",()=>{
 it("covers all editable profile sections once",()=>{
  const keys=profileItems.map(item=>item.key);
  expect(new Set(keys).size).toBe(keys.length);
  expect(keys.sort()).toEqual(["basic","skills","visibility","projects",...coreCareerSections,...additionalKeys].sort());
  expect(profileGroups.map(group=>group.label)).toEqual(["Identity","Career","Additional"]);
 });
 it("keeps only profile and projects in focused mode",()=>{
  expect(isProfileView("/dashboard","profile")).toBe(true);
  expect(isProfileView("/dashboard","projects")).toBe(true);
  expect(isProfileView("/dashboard","integrations")).toBe(false);
  expect(isProfileView("/dashboard/sync","profile")).toBe(false);
 });
 it("resolves direct links and safely defaults unknown sections",()=>{
  expect(profileHref("projects")).toBe("/dashboard?view=projects");
  expect(profileHref("education")).toBe("/dashboard?view=profile&section=education");
  expect(profileSection(undefined).key).toBe("basic");
  expect(profileSection("not-a-real-section").key).toBe("basic");
 });
});
