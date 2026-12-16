import {z} from "zod";
import {projectSchema,type Project} from "./portfolio";
export class GithubImportError extends Error {
 constructor(public readonly code:string,message:string){super(message);this.name="GithubImportError"}
}
export function importErrorCode(error:unknown,fallback:string){
 if(error instanceof Error&&"code" in error&&typeof error.code==="string"&&/^[A-Z0-9_]{1,64}$/.test(error.code))return error.code;
 return fallback;
}
const positiveId=z.number().int().positive().refine(Number.isSafeInteger);
const envelope=z.object({id:positiveId,private:z.boolean(),fork:z.boolean(),owner:z.object({id:positiveId})});
const details=z.object({name:z.string().trim().min(1).max(150),description:z.string().nullish(),html_url:z.string().url(),language:z.string().nullish(),stargazers_count:z.number().int().nonnegative()});
export function repositoryEntries(raw:unknown):unknown[]{
 if(!Array.isArray(raw)||raw.length>100)throw new GithubImportError("GITHUB_REPO_SCHEMA","Unexpected GitHub repository page. Existing projects are unchanged.");
 return raw;
}
export function normalizeRepository(raw:unknown,accountId:string,seen:Set<number>):Project|null{
 const e=envelope.safeParse(raw);
 if(!e.success)throw new GithubImportError("GITHUB_REPO_SCHEMA","GitHub repository identity or visibility was missing. Existing projects are unchanged.");
 const {id,owner}=e.data;
 if(seen.has(id))return null;
 seen.add(id);
 if(e.data.private||e.data.fork||String(owner.id)!==accountId)return null;
 const d=details.safeParse(raw);
 if(!d.success)throw new GithubImportError("GITHUB_REPO_SCHEMA","GitHub returned an unsupported public repository record. Existing projects are unchanged.");
 const r=d.data;
 const url=new URL(r.html_url);
 if(url.origin!=="https://github.com"||url.username||url.password||url.hash||url.search)throw new GithubImportError("GITHUB_REPO_SCHEMA","GitHub returned an invalid repository URL.");
 const p=projectSchema.safeParse({id:String(id),name:r.name,description:(r.description??"").slice(0,2000),url:r.html_url,language:(r.language??"").slice(0,100),stars:r.stargazers_count,source:"github",visible:false});
 if(!p.success)throw new GithubImportError("GITHUB_PROJECT_SCHEMA","Repository could not be normalized. Existing projects are unchanged.");
 return p.data;
}
