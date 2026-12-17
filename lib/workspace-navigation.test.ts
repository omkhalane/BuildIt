import {describe,it,expect} from "vitest";
import {workspaceGroups} from "./workspace-navigation";
describe("workspace navigation",()=>{
 const basic={admin:false,recruiter:false,campus:false};
 it("provides six core areas without inaccessible recruiter and placement links",()=>{const groups=workspaceGroups(basic);expect(groups.map(g=>g.title)).toEqual(["Overview","Portfolio","Activity","Career","Connections","Settings"]);const paths=groups.flatMap(g=>g.items.map(i=>i.href));expect(paths).toContain("/dashboard/campus");expect(paths).not.toContain("/dashboard/talent");expect(paths).not.toContain("/dashboard/campus/placements");expect(new Set(paths).size).toBe(paths.length)});
 it("exposes pilots only when relevant",()=>{const groups=workspaceGroups({...basic,recruiter:true,campus:true});const paths=groups.flatMap(g=>g.items.map(i=>i.href));expect(paths).toContain("/dashboard/talent");expect(paths).toContain("/dashboard/campus/placements");expect(paths).toContain("/dashboard/campus/leaderboard");expect(new Set(paths).size).toBe(paths.length)});
});
