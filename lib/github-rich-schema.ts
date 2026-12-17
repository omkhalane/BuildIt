import {z} from "zod";
const count=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const githubImageUrl=z.string().max(2048).url().refine(v=>{try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&["opengraph.githubassets.com","repository-images.githubusercontent.com","avatars.githubusercontent.com"].includes(u.hostname)}catch{return false}});
export function managedPreviewHost(url:URL){return url.protocol==="https:"&&!url.username&&!url.password&&!url.port&&!url.search&&!url.hash&&["pages.dev","workers.dev","vercel.app","netlify.app","github.io"].some(host=>url.hostname.endsWith("."+host)&&url.hostname.length>host.length+1)}
export const websitePreviewUrl=z.string().max(2048).url().refine(v=>{try{return managedPreviewHost(new URL(v))}catch{return false}});
export const githubHomepage=z.string().max(2048).url().refine(v=>{try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port}catch{return false}});
export const githubRepoMetadata=z.object({
 repoName:z.string().regex(/^[A-Za-z0-9_.-]{1,100}$/),
 forks:count.optional(),watchers:count.optional(),openIssuesAndPrs:count.optional(),sizeKb:count.optional(),
 topics:z.array(z.string().max(100)).max(30).optional(),gitTags:z.array(z.string().max(200)).max(20).optional(),tagCount:count.optional(),latestRelease:z.object({name:z.string().max(200),tag:z.string().max(200),publishedAt:z.string().max(40).optional()}).optional(),homepage:githubHomepage.optional(),
 defaultBranch:z.string().max(200).optional(),license:z.string().max(100).optional(),archived:z.boolean().optional(),
 createdAt:z.string().max(40).optional(),pushedAt:z.string().max(40).optional(),
 languages:z.array(z.object({name:z.string().min(1).max(100),bytes:count})).max(100).optional(),
 languageTotalBytes:count.optional(),socialImage:githubImageUrl.optional(),websiteImage:websitePreviewUrl.optional(),customSocialImage:z.boolean().optional(),
 detailedAt:z.string().max(40).optional()
});
export const githubPullRequest=z.object({url:z.string().max(2048).url().refine(v=>/^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+\/pull\/\d+$/.test(v)),title:z.string().max(300),repository:z.string().max(160),mergedAt:z.string().max(40),own:z.boolean(),number:count});
export const githubInsightsSchema=z.object({syncedAt:z.string().max(40),merged:z.array(githubPullRequest).max(50),totalMerged:count,followers:count.optional(),following:count.optional(),publicRepositories:count.optional(),visible:z.boolean().default(false)});
export const githubAchievementSchema=z.object({name:z.enum(["Pull Shark","Pair Extraordinaire","YOLO","Quickdraw","Starstruck","Galaxy Brain","Public Sponsor","Arctic Code Vault Contributor","Mars 2020 Contributor","Heart On Your Sleeve","Open Sourcerer"]),tier:z.string().max(30).optional(),source:z.enum(["manual","public-profile"]).optional(),image:z.string().url().max(2048).refine(v=>{try{const u=new URL(v);return u.origin==="https://github.githubassets.com"&&u.pathname.startsWith("/assets/")&&!u.search&&!u.hash&&!u.username&&!u.password}catch{return false}}).optional()});
export type GithubRepoMetadata=z.infer<typeof githubRepoMetadata>;
export type GithubInsights=z.infer<typeof githubInsightsSchema>;
export function languagePercent(bytes:number,total:number){return total>0?Math.round(bytes/total*1000)/10:0}
