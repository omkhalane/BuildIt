import {portfolioSchema,publicSnapshot} from "./portfolio";
import {applyTemplate} from "./templates";
// Read-only public example. Never insert this data into accounts or the database.
const date="2026-01-01T00:00:00.000Z";
const day=(i:number)=>new Date(Date.UTC(2026,0,1-i)).toISOString().slice(0,10);
const projects=[
 ["Pulse Metrics","TypeScript","An illustrative dashboard for product metrics."],
 ["Orbit UI","React","Accessible component library and design system."],
 ["QueueKit","Python","Background task runner with retry handling."],
 ["Campus Connect","Next.js","Sample student events and placement portal."],
 ["Dev Notes","Go","Markdown notes API and documentation."],
 ["Graph Explorer","Rust","Interactive graph algorithm examples."],
 ["API Observatory","Java","Prototype API monitoring application."],
 ["Data Atlas","SQL","Analytics and reporting examples."]
].map(([name,language,description],i)=>({id:"demo-project-"+i,name,language,description,url:"https://example.invalid/projects/"+i,stars:35+i*13,source:"github",visible:true,showcase:{role:i===0?"Prototype developer":"",problem:i===0?"Make event metrics easy to explore.":"",solution:i===0?"Built a sample dashboard with filters and a typed API.":"",outcome:i===0?"Fictional example; no measured business impact.":""}}));
export function publicDemo(template="studio"){
 const days=Array.from({length:365},(_,i)=>({date:day(364-i),count:i%7===0?0:(i*7+i*i)%9}));
 const profile=portfolioSchema.parse({name:"Jordan Lee — Demo",githubLogin:"buildit-demo-jordan",headline:"Full-stack developer · Competitive programming",bio:"An illustrative developer portfolio showing projects, experience, technical skills and coding activity. All career records and metrics on this page are fictional.",location:"Example location",theme:"minimal",available:false,searchIndexEnabled:false,contactEnabled:false,discoverable:false,analyticsEnabled:false,skills:["TypeScript","Python","C++","React","Next.js","Node.js","PostgreSQL","Docker","Git","Rust","System design","REST APIs"],projects,experience:[{title:"Software Engineering Intern (example)",organization:"Example Labs",period:"Jun – Aug 2025",description:"Illustrative API and dashboard prototype with automated tests."},{title:"Open Source Contributor (example)",organization:"Example Open Source",period:"2024 – 2025",description:"Sample documentation and component contributions."}],education:[{title:"Computer Engineering (example)",organization:"Example Institute",period:"2023 – 2027",description:"Fictional academic record."}],certifications:[{label:"Cloud fundamentals (example)",url:"https://example.invalid/cert/cloud"},{label:"Data structures and algorithms (example)",url:"https://example.invalid/cert/dsa"}],linkedin:{url:"",headline:"Software developer (example)",summary:"Illustrative imported career records.",location:"",experience:[],education:[],skills:["TypeScript","Python"],certifications:[],importedAt:date,visible:true},githubCalendar:{days,total:days.reduce((n,x)=>n+x.count,0),syncedAt:date},manualCoding:[{platform:"leetcode",handle:"buildit-demo-jordan",rating:1620,solved:263,updatedAt:date,source:"demo",difficulty:[{label:"Easy",count:150},{label:"Medium",count:100},{label:"Hard",count:13}]},{platform:"codechef",handle:"buildit-demo-jordan",rating:1450,solved:112,updatedAt:date,source:"demo"}],external:{codeforces:{handle:"buildit-demo-jordan",rating:1542,maxRating:1668,rank:"specialist",syncedAt:date}},techSources:[{provider:"npm",handle:"buildit-example",title:"Example UI package",description:"Fictional package registry metadata.",version:"1.2.0",metrics:[{label:"Total downloads",value:1250}],syncedAt:date,visible:true,source:"demo"},{provider:"cratesio",handle:"buildit-example",title:"Example Rust crate",description:"Fictional Rust package metadata.",version:"0.3.0",metrics:[{label:"Total downloads",value:380}],syncedAt:date,visible:true,source:"demo"}]});
 return publicSnapshot(applyTemplate(profile,template));
}
