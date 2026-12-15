import {z} from "zod";
export const freeAIModel="@cf/google/gemma-4-26b-a4b-it";
export const freeAIDailyLimit=20;
export const freeAIUserLimit=2;
export function writingInput(input:{targetRole:string;headline:string;bio:string;skills:string[];projects:{name:string;description:string;language:string}[]}){return JSON.stringify({targetRole:input.targetRole.slice(0,160),headline:input.headline.slice(0,160),bio:input.bio.slice(0,1000),skills:input.skills.slice(0,15).map(s=>s.slice(0,60)),projects:input.projects.slice(0,4).map(p=>({name:p.name.slice(0,100),description:p.description.slice(0,300),language:p.language.slice(0,60)}))})}

const chatResult=z.object({choices:z.array(z.object({message:z.object({content:z.string().max(12000).nullable().optional()})})).min(1)});
export function freeAIText(raw:unknown){const parsed=chatResult.safeParse(raw);return parsed.success?(parsed.data.choices[0].message.content??"").trim():""}
