import type {Portfolio} from "../lib/portfolio";
import {demoHandle} from "../lib/public-demo";
import {techLabels} from "../lib/tech-schema";
import {codingLabels} from "../lib/manual-coding";
import {DemoProviderMark} from "./demo-provider-mark";
import {Icon} from "./icon";

const fmt=(n:number)=>n.toLocaleString("en-US");
type Account={provider:string;label:string;metric:string;detail?:string};
export function DemoAccounts({p}:{p:Portfolio}){
 const registry=p.techSources;
 const groups:{title:string;accounts:Account[]}[]=[
  {title:"Code hosting",accounts:[
   {provider:"github",label:"GitHub",metric:fmt(p.githubCalendar?.total??0)+" contributions",detail:p.projects.length+" featured repositories"},
   {provider:"gitlab",label:"GitLab",metric:(p.external.gitlab?.projects.length??0)+" public projects",detail:"CI & infrastructure"}
  ]},
  {title:"Competitive programming",accounts:[
   {provider:"leetcode",label:"LeetCode",metric:fmt(p.leetcode?.metrics.solved.solved??0)+" solved",detail:"Rating "+p.leetcode?.metrics.rating},
   {provider:"codeforces",label:"Codeforces",metric:"Rating "+p.external.codeforces?.rating,detail:"Expert · peak "+p.external.codeforces?.maxRating},
   {provider:"codewars",label:"Codewars",metric:(p.external.codewars?.rank??"")+" · "+p.external.codewars?.completed+" kata",detail:fmt(p.external.codewars?.honor??0)+" honor"},
   ...p.manualCoding.map(x=>({provider:x.platform,label:codingLabels[x.platform],metric:(x.solved===null?"—":fmt(x.solved))+" solved",detail:x.rating===null?undefined:"Rating "+x.rating})),
   {provider:"atcoder-problems",label:"AtCoder Problems",metric:fmt(p.manualCoding.find(x=>x.platform==="atcoder")?.solved??0)+" accepted problems",detail:"Community analytics · same AtCoder account"}
  ]},
  {title:"Career, writing & time",accounts:[
   {provider:"linkedin",label:"LinkedIn",metric:p.experience.length+" career entries",detail:"Professional profile"},
   {provider:"wakatime",label:"WakaTime",metric:((p.wakaStats?.languages.reduce((sum,x)=>sum+x.seconds,0)??0)/3600).toFixed(1)+" h this week",detail:"Language activity"},
   {provider:"dev",label:"DEV Community",metric:(p.external.dev?.articles.length??0)+" articles",detail:"Engineering notes"}
  ]},
  {title:"Developer communities & package registries",accounts:registry.map(x=>({provider:x.provider,label:techLabels[x.provider],metric:x.metrics[0]?fmt(x.metrics[0].value)+" "+x.metrics[0].label.toLowerCase():x.version?"Version "+x.version:"Package metadata",detail:x.provider==="stackoverflow"?"Illustrative numeric account ID":x.handle}))}
 ];
 const count=groups.reduce((n,g)=>n+g.accounts.length,0);
 return <div className="demo-accounts"><div className="demo-accounts-heading"><h3>Accounts & integrations</h3><span className="demo-account-count">{count} sample sources</span></div><p>One fictional developer identity. Every account uses <strong>@{demoHandle}</strong>; registry packages have format-specific identifiers. No source is linked or verified.</p>{groups.map(group=><section key={group.title} aria-label={group.title} className="demo-account-group"><h4>{group.title}</h4><div className="demo-account-grid">{group.accounts.map(account=><article key={account.provider} className="demo-account"><div className="demo-account-top"><span className="demo-provider-icon"><DemoProviderMark provider={account.provider}/></span><div><strong>{account.label}</strong><small>@{demoHandle}</small></div></div><p className="demo-account-metric">{account.metric}</p>{account.detail&&<p className="demo-account-detail">{account.detail}</p>}</article>)}</div></section>)}<aside className="demo-public-feed"><span className="demo-provider-icon"><Icon name="clock" width="24" height="24"/></span><div><strong>Eventio contest calendar</strong><p>Public contest discovery feed, not a personal account. This example does not request live events.</p></div></aside></div>
}
