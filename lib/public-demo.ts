import {portfolioSchema,publicSnapshot,type Portfolio} from "./portfolio";
import {applyTemplate} from "./templates";
import type {TechProvider} from "./tech-schema";

// Read-only, deterministic sample. Never sync, verify, publish or store these records.
export const demoHandle="johndoe";
const date="2026-12-15T00:00:00.000Z";
const day=(offset:number)=>new Date(Date.parse(date)-offset*86400000).toISOString().slice(0,10);
const exampleUrl=(path:string)=>"https://example.invalid/"+path;
const location="Austin, Texas, United States";
const headline="Full-stack software engineer · Open-source contributor";
const bio="I build dependable web applications and developer tools, with a focus on thoughtful interfaces, distributed systems and accessible experiences. Outside work, I maintain open-source packages, write technical articles and solve competitive programming problems.";
const skills=["TypeScript","JavaScript","Python","C++","Rust","Go","React","Next.js","Node.js","FastAPI","PostgreSQL","Redis","Docker","Git","GitHub Actions","REST APIs","System design","Accessibility","Playwright"];
const projectSeeds=[
 {slug:"pulse-metrics",name:"Pulse Metrics",language:"TypeScript",stars:184,forks:23,description:"Real-time product analytics with privacy-conscious event ingestion, cohort filters and exports.",role:"Creator · full-stack engineer",problem:"Small teams needed a reliable way to understand product events without maintaining a separate analytics stack.",solution:"Built a typed event API, PostgreSQL aggregation jobs, responsive React dashboards and CSV exports. Added integration tests for ingestion and time-zone boundaries.",outcome:"Sample benchmark: 45 ms median cached dashboard response across 50,000 synthetic events.",topics:["analytics","nextjs","postgresql"]},
 {slug:"orbit-ui",name:"Orbit UI",language:"TypeScript",stars:267,forks:41,description:"Accessible React primitives, design tokens and motion-aware components for internal tools.",role:"Maintainer · frontend engineer",problem:"Inconsistent interaction patterns made product teams repeat accessibility work.",solution:"Created keyboard-accessible dialogs, composable form controls, theme tokens and documentation examples. Added visual and interaction regression tests.",outcome:"Sample result: 28 reusable components with documented keyboard behavior and light/dark variants.",topics:["react","design-system","accessibility"]},
 {slug:"queuekit",name:"QueueKit",language:"Python",stars:96,forks:14,description:"A lightweight Redis-backed job runner with retries, deadlines and structured logs.",role:"Backend engineer",problem:"Background jobs failed silently when dependent APIs became unavailable.",solution:"Implemented bounded exponential retries, idempotency keys, dead-letter queues and per-job timing metrics.",outcome:"Sample load test: 1,200 jobs/minute with bounded worker concurrency on a local container.",topics:["python","redis","workers"]},
 {slug:"campus-connect",name:"Campus Connect",language:"TypeScript",stars:71,forks:9,description:"Community event discovery with calendar views, saved events and organizer tools.",role:"Product engineer",problem:"Students had to search multiple channels to find relevant technical events.",solution:"Designed a searchable event catalogue, calendar exports, organizer moderation and mobile navigation.",outcome:"Sample usability study: 9 of 10 fictional participants completed the event discovery task.",topics:["nextjs","calendar","community"]},
 {slug:"dev-notes",name:"Dev Notes",language:"Go",stars:43,forks:5,description:"A small Markdown knowledge API with full-text search and versioned documents.",role:"Backend developer",problem:"Engineering notes were difficult to search across repositories.",solution:"Built a Go HTTP service, full-text indexes, Markdown parsing and revision history.",outcome:"Sample dataset: 5,000 notes with deterministic search fixtures.",topics:["go","search","markdown"]},
 {slug:"graph-explorer",name:"Graph Explorer",language:"Rust",stars:58,forks:8,description:"Interactive graph traversal examples backed by a compact WebAssembly engine.",role:"Creator",problem:"Graph algorithms were difficult to understand from static diagrams.",solution:"Implemented BFS, DFS and shortest-path visualizations with step controls and reproducible fixtures.",outcome:"Sample result: six interactive graph algorithms with 42 deterministic tests.",topics:["rust","wasm","algorithms"]},
];
const projects=projectSeeds.map((x,i)=>({id:"demo-project-"+i,name:x.name,language:x.language,description:x.description,url:exampleUrl("projects/"+x.slug),stars:x.stars,source:"github",visible:true,featured:i<2,github:{repoName:x.slug,forks:x.forks,topics:x.topics,license:"MIT",defaultBranch:"main"},showcase:{cover:"generated",role:x.role,problem:x.problem,solution:x.solution,outcome:x.outcome}}));
const experience=[
 {title:"Software Engineer",organization:"Northstar Systems (fictional)",period:"Jul 2024 – Present",description:"Developed typed APIs and React workflows for an internal operations platform. Led dashboard accessibility improvements, standardized error handling, and introduced component and API regression testing."},
 {title:"Associate Software Engineer",organization:"Harborline Digital (fictional)",period:"Aug 2022 – Jun 2024",description:"Built data ingestion services, PostgreSQL reporting queries and reusable frontend components. Collaborated with design on responsive interfaces and documented deployment runbooks."},
 {title:"Software Engineering Intern",organization:"Cedar Labs (fictional)",period:"May – Aug 2021",description:"Implemented REST endpoints, wrote unit tests and created a small dashboard for debugging asynchronous jobs."}
];
const education=[{title:"B.S. in Computer Science",organization:"Westbridge Institute of Technology (fictional)",period:"2018 – 2022",description:"Coursework in algorithms, database systems, operating systems, computer networks and distributed computing. Capstone: fault-tolerant task scheduling."}];
const credentials=[
 {title:"Cloud Architecture Fundamentals",organization:"Northstar Learning (fictional)",period:"2025",description:"Cloud networking, identity, compute and reliability patterns."},
 {title:"Advanced Data Structures & Algorithms",organization:"Westbridge Continuing Education (fictional)",period:"2024",description:"Graph algorithms, dynamic programming and complexity analysis."},
 {title:"Accessible Web Engineering",organization:"Cedar Learning (fictional)",period:"2023",description:"Keyboard interactions, semantic HTML, contrast and inclusive design."}
];
type RegistrySeed={provider:TechProvider;handle:string;title:string;description:string;version?:string;metrics:{label:string;value:number}[]};
const registry:RegistrySeed[]=[
 {provider:"stackoverflow",handle:"9000000000001",title:"John Doe · developer Q&A",description:"Answers about TypeScript, PostgreSQL indexing and pragmatic API design.",metrics:[{label:"Reputation",value:4820},{label:"Answers",value:76},{label:"Gold badges",value:2},{label:"Silver badges",value:14}]},
 {provider:"npm",handle:"@johndoe/orbit-ui",title:"@johndoe/orbit-ui",description:"Composable accessible React components and design tokens.",version:"2.4.1",metrics:[{label:"Weekly downloads",value:2840}]},
 {provider:"pypi",handle:"johndoe-queuekit",title:"johndoe-queuekit",description:"Async task runner primitives with Redis adapters.",version:"1.8.2",metrics:[]},
 {provider:"rubygems",handle:"johndoe-request-log",title:"johndoe-request-log",description:"Structured logging helpers for Ruby HTTP clients.",version:"0.9.4",metrics:[{label:"Total downloads",value:3120}]},
 {provider:"packagist",handle:"johndoe/api-contracts",title:"johndoe/api-contracts",description:"PHP request validation and API response contracts.",version:"1.3.0",metrics:[{label:"Installs",value:1840},{label:"Favorites",value:12}]},
 {provider:"huggingface",handle:"johndoe/code-embeddings",title:"johndoe/code-embeddings",description:"Compact code-search embedding model and illustrative evaluation set.",metrics:[{label:"Monthly downloads",value:680},{label:"Likes",value:34}]},
 {provider:"pubdev",handle:"johndoe_widgets",title:"johndoe_widgets",description:"Responsive Flutter widgets for application dashboards.",version:"0.7.2",metrics:[{label:"Likes",value:42},{label:"Pub points",value:140}]},
 {provider:"nuget",handle:"johndoe.httpkit",title:"johndoe.httpkit",description:"Typed .NET HTTP helpers with retry and timeout policies.",version:"1.1.0",metrics:[{label:"Total downloads",value:2140}]},
 {provider:"cratesio",handle:"johndoe-graph",title:"johndoe-graph",description:"Graph traversal and shortest-path algorithms for Rust.",version:"0.6.3",metrics:[{label:"Total downloads",value:4280}]}
];
const days=Array.from({length:365},(_,i)=>({date:day(364-i),count:i%7===0||i%11===0?0:(i*13+i*i)%10}));
const leetcodeDays=days.map((d,i)=>({date:d.date,count:i%3?Math.min(d.count,6):0}));
const cfRatings=[1298,1370,1418,1396,1492,1570,1532,1611,1698,1662,1741,1728];
const atRatings=[612,744,810,902,966,1018,1102,1164,1248,1286,1321,1394];
const cfStats={contests:38,history:cfRatings.map((rating,i)=>({rating,date:Math.floor(Date.parse(day((11-i)*14))/1000)})),sampleSize:420,accepted:286,difficulty:[{rating:800,count:48},{rating:1000,count:64},{rating:1200,count:76},{rating:1400,count:54},{rating:1600,count:33},{rating:1800,count:11}],topics:[{tag:"implementation",count:108},{tag:"graphs",count:48},{tag:"dp",count:62},{tag:"greedy",count:68}],syncedAt:date};
const atcoderHistory=atRatings.map((rating,i)=>({date:day((11-i)*14),contest:"Algorithm contest "+(i+1),rated:true,rating,oldRating:i?atRatings[i-1]:0,place:1700-i*89,performance:rating+120}));
const activityDays=days.slice(-30).map(d=>({...d,count:Math.min(d.count,6)}));
const profile=portfolioSchema.parse({
 name:"John Doe",githubLogin:demoHandle,headline,bio,location,theme:"minimal",available:false,searchIndexEnabled:false,contactEnabled:false,discoverable:false,analyticsEnabled:false,
 skills,projects,experience,education,certifications:credentials.map((c,i)=>({label:c.title,url:exampleUrl("credentials/"+i)})),
 linkedin:{url:"",headline,summary:bio,location,experience,education,skills,certifications:credentials,importedAt:date,visible:true},
 githubCalendar:{days,total:days.reduce((n,x)=>n+x.count,0),syncedAt:date},
 githubActivity:{days:activityDays,sample:activityDays.reduce((n,x)=>n+x.count,0),syncedAt:date},
 githubAchievementsVisible:true,githubAchievements:[{name:"Pull Shark",tier:"Silver",source:"manual"},{name:"Starstruck",source:"manual"},{name:"Quickdraw",source:"manual"}],
 wakaStats:{range:"last_7_days",syncedAt:date,languages:[{name:"TypeScript",seconds:39600},{name:"Python",seconds:25200},{name:"Rust",seconds:14400},{name:"SQL",seconds:10800},{name:"CSS",seconds:7200}]},
 leetcode:{source:"demo",syncedAt:date,verifiedAt:date,expiresAt:date,metrics:{handle:demoHandle,easy:{solved:168,total:910},medium:{solved:209,total:1960},hard:{solved:35,total:880},solved:{solved:412,total:3750},rating:1816,badges:["50 Days Badge","100 Days Badge","2026 Annual Badge"],days:leetcodeDays}},
 manualCoding:[
  {platform:"codechef",handle:demoHandle,rating:1694,solved:236,updatedAt:date,source:"demo",difficulty:[{label:"Beginner",count:92},{label:"Intermediate",count:112},{label:"Advanced",count:32}]},
  {platform:"atcoder",handle:demoHandle,rating:1394,solved:328,updatedAt:date,source:"demo",atcoder:{algorithm:{rating:1394,peak:1394,ratedContests:12,contests:12,bestPlace:721,history:atcoderHistory},solvedRank:18420,streakJst:31}},
  {platform:"hackerrank",handle:demoHandle,rating:null,solved:174,updatedAt:date,source:"demo",difficulty:[{label:"Algorithms",count:85},{label:"SQL",count:32},{label:"Data structures",count:57}]},
  {platform:"gfg",handle:demoHandle,rating:null,solved:192,updatedAt:date,source:"demo"},
  {platform:"code360",handle:demoHandle,rating:null,solved:143,updatedAt:date,source:"demo"}
 ],
 external:{
  codeforces:{handle:demoHandle,rating:1728,maxRating:1741,rank:"expert",syncedAt:date,stats:cfStats},
  codewars:{handle:demoHandle,rank:"3 kyu",honor:3476,completed:248,syncedAt:date},
  gitlab:{handle:demoHandle,syncedAt:date,projects:[{name:"release-workflows",url:exampleUrl("gitlab/release-workflows"),description:"Reusable CI templates for release automation and package publishing.",stars:28},{name:"infra-notes",url:exampleUrl("gitlab/infra-notes"),description:"Infrastructure examples for local services, backups and observability.",stars:17}]},
  dev:{handle:demoHandle,syncedAt:date,articles:[{title:"Designing retries that do not amplify outages",url:exampleUrl("articles/retries"),description:"A practical guide to retry budgets, jitter and idempotent background jobs.",published:"2026-11-20"},{title:"Building keyboard-friendly dashboard navigation",url:exampleUrl("articles/accessibility"),description:"How focus management, semantic markup and reduced motion make interfaces more usable.",published:"2026-10-12"},{title:"A practical approach to PostgreSQL indexing",url:exampleUrl("articles/indexing"),description:"Choosing indexes from query patterns, measuring execution plans and avoiding unnecessary writes.",published:"2026-08-28"}]}
 },
 techSources:registry.map(r=>({...r,syncedAt:date,visible:true,source:"demo"}))
});
export function publicDemo(template="studio"):Portfolio{return publicSnapshot(applyTemplate(profile,template))}
