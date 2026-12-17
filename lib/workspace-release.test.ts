import {describe,it,expect} from "vitest";
import {plannedFeatures,plannedFeatureForPath,isComingSoon,contributionGuide,contributionIssues} from "./workspace-release";
describe("workspace release availability",()=>{
 it("pauses every planned feature in the hosted workspace while keeping isolated prototypes available",()=>{for(const [key,feature] of Object.entries(plannedFeatures)){expect(plannedFeatureForPath(feature.href)).toBe(key);expect(isComingSoon(feature.href)).toBe(true);expect(isComingSoon(feature.href,true)).toBe(false)}});
 it("matches nested and query routes without matching unrelated paths",()=>{expect(plannedFeatureForPath("/dashboard/resumes/demo")).toBe("resumes");expect(plannedFeatureForPath("/dashboard/campus/placements?tab=all")).toBe("placements");expect(plannedFeatureForPath("/dashboard/campus/leaderboard/")).toBe("campusLeaderboard");expect(plannedFeatureForPath("/dashboard/campus-other")).toBeUndefined()});
 it("keeps core portfolio flows available",()=>{for(const route of ["/dashboard","/dashboard?view=profile","/dashboard?view=projects","/dashboard/preview","/dashboard/appearance","/dashboard/activity","/dashboard/contests","/dashboard/analytics","/dashboard/sync","/dashboard/sources","/dashboard/export","/dashboard/history","/dashboard/notifications"])expect(isComingSoon(route)).toBe(false)});
 it("uses official contribution destinations",()=>{expect(contributionGuide).toBe("https://github.com/omkhalane/BuildIt/blob/main/CONTRIBUTING.md");expect(contributionIssues).toBe("https://github.com/omkhalane/BuildIt/issues/new/choose")});
});
