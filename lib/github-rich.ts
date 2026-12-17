import {z} from "zod";
import {fetchWithoutRedirect} from "./provider-http";
import {boundedText} from "./bounded-body";
import {demoEnabled} from "./demo-mode";
import {githubRepoMetadata,githubInsightsSchema,githubImageUrl,githubHomepage,type GithubRepoMetadata} from "./github-rich-schema";
import type {Project} from "./portfolio";
import {GithubImportError} from "./github-import-data";
const safeCount=z.number().int().nonnegative().refine(Number.isSafeInteger);
const repoName=/^[A-Za-z0-9_.-]{1,100}$/;
const loginPattern=/^[A-Za-z0-9-]{1,39}$/;
export async function publicGithubGraphql(query:string,variables:Record<string,unknown>){
 if(demoEnabled())throw new GithubImportError("GITHUB_DEMO","Live requests are unavailable in demo mode.");
 const token=process.env.GITHUB_PUBLIC_API_TOKEN;
 if(!token)throw new GithubImportError("GITHUB_TOKEN_REQUIRED","The operator must configure the public API token.");
 const r=await fetchWithoutRedirect("https://api.github.com/graphql",{method:"POST",headers:{Authorization:"Bearer "+token,Accept:"application/json","Content-Type":"application/json","User-Agent":"BuildIt"},body:JSON.stringify({query,variables}),cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw new GithubImportError("GITHUB_GRAPHQL_HTTP","GitHub GraphQL is unavailable or rate limited.");
 if((r.headers.get("x-oauth-scopes")??"").split(",").some(s=>/^(repo($|:)|read:org$|admin:org$)/.test(s.trim())))throw new GithubImportError("GITHUB_TOKEN_SCOPE","Use a public-only API credential.");
 const payload=z.object({data:z.record(z.string(),z.unknown()).optional(),errors:z.array(z.unknown()).optional()}).parse(JSON.parse(await boundedText(r,2*1024*1024)));
 if(!payload.data||payload.errors?.length)throw new GithubImportError("GITHUB_GRAPHQL_DATA","GitHub returned incomplete metadata. Existing data was preserved.");
 return payload.data;
}
const repository=z.object({databaseId:z.number().nullable(),name:z.string(),isPrivate:z.boolean(),isFork:z.boolean(),isArchived:z.boolean(),owner:z.object({login:z.string(),databaseId:z.number().nullable().optional()}),forkCount:safeCount,stargazerCount:safeCount,watchers:z.object({totalCount:safeCount}),homepageUrl:z.string().nullable(),openGraphImageUrl:z.string(),usesCustomOpenGraphImage:z.boolean(),defaultBranchRef:z.object({name:z.string()}).nullable(),licenseInfo:z.object({spdxId:z.string().nullable(),name:z.string()}).nullable(),repositoryTopics:z.object({nodes:z.array(z.object({topic:z.object({name:z.string()})}).nullable())}),languages:z.object({totalSize:safeCount,edges:z.array(z.object({size:safeCount,node:z.object({name:z.string()})}))}).nullable(),createdAt:z.string(),pushedAt:z.string().nullable(),refs:z.object({totalCount:safeCount,nodes:z.array(z.object({name:z.string()}).nullable()).max(20)}).nullable().optional(),latestRelease:z.object({name:z.string().nullable(),tagName:z.string(),publishedAt:z.string().nullable(),isDraft:z.boolean()}).nullable().optional()});
const repoFields=`databaseId name isPrivate isFork isArchived owner{login ... on User{databaseId}} forkCount stargazerCount watchers{totalCount} homepageUrl openGraphImageUrl usesCustomOpenGraphImage defaultBranchRef{name} licenseInfo{spdxId name} repositoryTopics(first:30){nodes{topic{name}}} languages(first:100,orderBy:{field:SIZE,direction:DESC}){totalSize edges{size node{name}}} createdAt pushedAt refs(refPrefix:"refs/tags/",first:20){totalCount nodes{name}} latestRelease{name tagName publishedAt isDraft}`;
export function sourceRepoName(p:Project,login:string){
 if(p.source!=="github")return null;
 if(p.github?.repoName&&repoName.test(p.github.repoName))return p.github.repoName;
 try{const u=new URL(p.sourceFields?.url??p.url);const parts=u.pathname.split("/").filter(Boolean);return u.origin==="https://github.com"&&parts.length===2&&parts[0].toLowerCase()===login.toLowerCase()&&repoName.test(parts[1])?parts[1]:null}catch{return null}
}
export async function enrichGithubProjects(owner:string,login:string,projects:Project[]){
 if(!/^\d{1,20}$/.test(owner)||!loginPattern.test(login)||projects.length>10)throw new Error("Invalid enrichment batch");
 const chosen=projects.map(p=>({p,name:sourceRepoName(p,login)})).filter((x):x is {p:Project;name:string}=>x.name!==null);
 if(!chosen.length)return [];
 const vars:Record<string,unknown>={owner:login};chosen.forEach((x,i)=>vars["r"+i]=x.name);
 const query="query BuildItRepositories($owner:String!,"+chosen.map((_,i)=>"$r"+i+":String!").join(",")+"){"+chosen.map((_,i)=>"r"+i+":repository(owner:$owner,name:$r"+i+"){"+repoFields+"}").join(" ")+"}";
 const data=await publicGithubGraphql(query,vars);const result:{id:string;stars:number;github:GithubRepoMetadata}[]=[];
 chosen.forEach(({p},i)=>{const r=repository.safeParse(data["r"+i]);if(!r.success)return;const d=r.data;if(d.isPrivate||d.isFork||String(d.databaseId)!==p.id||String(d.owner.databaseId)!==owner||d.owner.login.toLowerCase()!==login.toLowerCase())return;
 const image=githubImageUrl.safeParse(d.openGraphImageUrl),home=githubHomepage.safeParse(d.homepageUrl);
 const m=githubRepoMetadata.safeParse({...p.github,repoName:d.name,gitTags:d.refs?.nodes.flatMap(n=>n?[n.name.slice(0,200)]:[]),tagCount:d.refs?.totalCount,latestRelease:d.latestRelease&&!d.latestRelease.isDraft?{name:(d.latestRelease.name??d.latestRelease.tagName).slice(0,200),tag:d.latestRelease.tagName.slice(0,200),publishedAt:d.latestRelease.publishedAt??undefined}:undefined,websiteImage:home.success&&home.data===p.github?.homepage?p.github?.websiteImage:undefined,forks:d.forkCount,watchers:d.watchers.totalCount,topics:d.repositoryTopics.nodes.flatMap(n=>n?[n.topic.name.slice(0,100)]:[]),homepage:home.success?home.data:undefined,socialImage:image.success?image.data:undefined,customSocialImage:d.usesCustomOpenGraphImage,defaultBranch:d.defaultBranchRef?.name,license:d.licenseInfo?.spdxId??d.licenseInfo?.name,archived:d.isArchived,createdAt:d.createdAt,pushedAt:d.pushedAt??undefined,languages:d.languages?.edges.map(e=>({name:e.node.name.slice(0,100),bytes:e.size})),languageTotalBytes:d.languages?.totalSize,detailedAt:new Date().toISOString()});
 if(m.success)result.push({id:p.id,stars:d.stargazerCount,github:m.data});
 });
 return result;
}
const pull=z.object({number:safeCount,title:z.string(),url:z.string(),mergedAt:z.string().nullable(),author:z.object({login:z.string(),databaseId:z.number().nullable().optional()}).nullable(),repository:z.object({nameWithOwner:z.string(),isPrivate:z.boolean(),owner:z.object({login:z.string()})})});
export async function fetchGithubInsights(owner:string,login:string){
 if(!/^\d{1,20}$/.test(owner)||!loginPattern.test(login))throw new Error("Invalid identity");
 const data=await publicGithubGraphql(`query BuildItInsights($login:String!,$q:String!){user(login:$login){databaseId login followers{totalCount} following{totalCount} repositories(privacy:PUBLIC,ownerAffiliations:[OWNER]){totalCount}} search(query:$q,type:ISSUE,first:50){issueCount nodes{... on PullRequest{number title url mergedAt author{login ... on User{databaseId}} repository{nameWithOwner isPrivate owner{login}}}}}}`,{login,q:"is:pr is:merged is:public author:"+login+" sort:updated-desc"});
 const user=z.object({databaseId:z.number(),login:z.string(),followers:z.object({totalCount:safeCount}),following:z.object({totalCount:safeCount}),repositories:z.object({totalCount:safeCount})}).parse(data.user);
 if(String(user.databaseId)!==owner||user.login.toLowerCase()!==login.toLowerCase())throw new Error("Identity mismatch");
 const search=z.object({issueCount:safeCount,nodes:z.array(z.unknown()).max(50)}).parse(data.search);
 const merged=search.nodes.flatMap(node=>{const p=pull.safeParse(node);if(!p.success)return [];const r=p.data;if(!r.mergedAt||r.repository.isPrivate||String(r.author?.databaseId)!==owner||r.author?.login.toLowerCase()!==login.toLowerCase())return [];return [{number:r.number,title:r.title.slice(0,300),url:r.url,mergedAt:r.mergedAt,repository:r.repository.nameWithOwner,own:r.repository.owner.login.toLowerCase()===login.toLowerCase()}]}).sort((a,b)=>b.mergedAt.localeCompare(a.mergedAt));
 return githubInsightsSchema.parse({syncedAt:new Date().toISOString(),merged,totalMerged:search.issueCount,followers:user.followers.totalCount,following:user.following.totalCount,publicRepositories:user.repositories.totalCount,visible:false});
}
