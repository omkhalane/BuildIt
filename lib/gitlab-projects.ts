import {createHash} from "node:crypto";
import {z} from "zod";
import {projectSchema,type Portfolio,type Project} from "./portfolio";

export const gitlabRepositorySchema=z.object({id:z.number().int().positive().optional(),name:z.string(),web_url:z.string().url(),description:z.string().nullable(),star_count:z.number().int().nonnegative(),visibility:z.string(),topics:z.array(z.string()).optional(),avatar_url:z.string().nullable().optional()});
export function publicGitlabRepositories(raw:unknown){return z.array(gitlabRepositorySchema).parse(raw).filter(p=>p.visibility==="public"&&p.web_url.startsWith("https://gitlab.com/")).map(p=>({id:p.id===undefined?undefined:String(p.id),name:p.name.slice(0,150),url:p.web_url,description:(p.description??"").slice(0,2000),stars:p.star_count,tags:p.topics?.map(t=>t.slice(0,60)).filter(Boolean).slice(0,30),image:p.avatar_url?.startsWith("https://gitlab.com/")?p.avatar_url:undefined}))}
type GitLab=NonNullable<Portfolio["external"]["gitlab"]>;
function idFor(p:GitLab["projects"][number]){return "gitlab-"+(p.id??createHash("sha256").update(p.url).digest("hex").slice(0,32))}
export function mergeGitlabProjects(old:Project[],data:GitLab):Project[]{
 const incoming=new Map(data.projects.map(p=>[idFor(p),p]));
 const result=old.flatMap(project=>{
  if(project.source!=="gitlab")return [project];
  const item=incoming.get(project.id);
  if(!item)return project.gitlabAccountKey===data.accountKey&&data.projectsComplete?[]:[project];
  incoming.delete(project.id);
  return [{...project,stars:item.stars,name:project.custom?project.name:item.name,description:project.custom?project.description:item.description,url:project.custom?project.url:item.url,tags:project.tags??item.tags,socialPreview:project.socialPreview??item.image}];
 });
 const known=new Set(result.map(p=>p.id));
 for(const [id,item] of incoming){if(known.has(id)||result.length>=500)continue;result.push(projectSchema.parse({id,name:item.name,description:item.description,url:item.url,language:"",stars:item.stars,visible:false,source:"gitlab",gitlabAccountKey:data.accountKey,tags:item.tags,socialPreview:item.image}));}
 return result;
}
