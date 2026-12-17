import {db} from "./db";
import {publicRepositoryPage} from "./github";
import {codeforces,devArticles,codewars,fetchJson} from "./integrations";
import {upcomingContests} from "./contests";
import {fetchTech} from "./tech-fetch";
import {safeServiceLog} from "./service-log";
const probes=[
 ["GitHub public repositories",()=>publicRepositoryPage("583231",1)],
 ["Codeforces profile",()=>codeforces("tourist")],
 ["Codeforces contests",()=>upcomingContests()],
 ["DEV Community",()=>devArticles("ben")],
 ["Codewars",()=>codewars("g964")],
 ["GitLab public API",()=>fetchJson(new URL("https://gitlab.com/api/v4/projects/gitlab-org%2Fgitlab"))],
 ["npm registry",()=>fetchTech("npm","react")],
 ["PyPI",()=>fetchTech("pypi","requests")],
 ["RubyGems",()=>fetchTech("rubygems","rails")],
 ["Packagist",()=>fetchTech("packagist","symfony/console")],
 ["Hugging Face",()=>fetchTech("huggingface","google-bert/bert-base-uncased")],
 ["pub.dev",()=>fetchTech("pubdev","http")],
 ["NuGet",()=>fetchTech("nuget","newtonsoft.json")],
 ["crates.io",()=>fetchTech("cratesio","serde")],
 ["Stack Exchange",()=>fetchTech("stackoverflow","22656")]
] as const;
export async function sampleStatus(now=Date.now()){
 const batch=Math.floor(now/1800000)%5;const selected=probes.slice(batch*3,batch*3+3);
 const results=await Promise.all(selected.map(async ([service,probe])=>{const start=Date.now();let healthy=false;try{await probe();healthy=true}catch(error){safeServiceLog("status-"+service.toLowerCase().replace(/[^a-z0-9]+/g,"-"),error)}await db()`INSERT INTO service_status_samples(service,healthy,latency_ms) VALUES (${service},${healthy},${Date.now()-start})`;return healthy}));
 await db()`DELETE FROM service_status_samples WHERE checked_at<now()-interval '30 days'`;
 return {attempted:selected.length,completed:results.filter(Boolean).length};
}
export async function statusHistory(){
 const latest=await db()`SELECT DISTINCT ON(service) service,checked_at,healthy,latency_ms FROM service_status_samples ORDER BY service,checked_at DESC`;
 const history=await db()`SELECT service,to_char(checked_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS day,count(*)::int AS total,count(*) FILTER (WHERE healthy)::int AS passed FROM service_status_samples WHERE checked_at>=now()-interval '30 days' GROUP BY service,day ORDER BY day`;
 return probes.map(([service])=>{const row=latest.find(r=>r.service===service);const fresh=row&&Date.now()-new Date(String(row.checked_at)).getTime()<180*60000;return {service,state:fresh?(row.healthy?"operational":"degraded"):"unknown",checkedAt:row?.checked_at??null,latencyMs:row?.latency_ms??null,days:history.filter(r=>r.service===service).map(r=>({day:r.day,total:r.total,passed:r.passed}))}});
}
