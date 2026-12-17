import {db} from "./db";
import {codingPlatforms} from "./manual-coding";
import {codingAvailable} from "./coding-fetch";
import {wakaConfig} from "./wakatime";
import {leetcodeAvailable} from "./leetcode-fetch";
import {vaultKey} from "./token-vault";
// Return only adapter names, never account identifiers, tokens or payloads.
export async function refreshPlan(){
 const configured=codingPlatforms.filter(p=>p!=="leetcode"&&codingAvailable(p));
 const [r]=await db()`SELECT
 EXISTS(SELECT 1 FROM buildit_refresh_candidates WHERE adapter='github') AS github,
 EXISTS(SELECT 1 FROM buildit_refresh_candidates WHERE adapter='providers') AS providers,
 EXISTS(SELECT 1 FROM buildit_refresh_candidates WHERE adapter='coding' AND subject IN (SELECT jsonb_array_elements_text(${JSON.stringify(configured)}::jsonb))) AS coding,
 EXISTS(SELECT 1 FROM buildit_refresh_candidates WHERE adapter='activity' AND (subject='events' OR ${Boolean(process.env.GITHUB_PUBLIC_API_TOKEN)})) AS activity,
 (${Boolean(wakaConfig()&&vaultKey())} AND EXISTS(SELECT 1 FROM buildit_refresh_candidates WHERE adapter='waka')) AS waka,
 EXISTS(SELECT 1 FROM buildit_refresh_candidates WHERE adapter='tech') AS tech,
 (${Boolean(leetcodeAvailable())} AND EXISTS(SELECT 1 FROM buildit_refresh_candidates WHERE adapter='leetcode')) AS leetcode`;
 const keys=["github","providers","coding","activity","waka","tech","leetcode"] as const;
 return keys.filter(key=>r?.[key]===true);
}
