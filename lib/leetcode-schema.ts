import {z} from "zod";
import {leetcodeExportSchema} from "./leetcode-export-schema";
export const leetcodeHandle=z.string().regex(/^[A-Za-z0-9_-]{1,50}$/).transform(s=>s.toLowerCase());
const count=z.number().int().min(0).max(1000000);
const pair=z.object({solved:count,total:count}).refine(x=>x.solved<=x.total);
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(x=>{const d=new Date(x+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===x});
export const leetcodeIdentity=z.object({handle:leetcodeHandle,bio:z.string().max(10000)});
export const leetcodeMetrics=z.object({details:leetcodeExportSchema.optional(),handle:leetcodeHandle,solved:pair,easy:pair,medium:pair,hard:pair,rating:z.number().finite().min(0).max(100000).nullable(),badges:z.array(z.string().trim().min(1).max(160)).max(100),days:z.array(z.object({date:day,count})).max(366)}).refine(x=>x.solved.solved===x.easy.solved+x.medium.solved+x.hard.solved&&x.solved.total===x.easy.total+x.medium.total+x.hard.total,"Inconsistent solved counts").refine(x=>new Set(x.days.map(d=>d.date)).size===x.days.length,"Duplicate dates").refine(x=>!x.details||x.details.handle===x.handle,"Detail identity mismatch");
export const leetcodeSnapshot=z.object({metrics:leetcodeMetrics,verifiedAt:z.string().datetime(),expiresAt:z.string().datetime(),syncedAt:z.string().datetime(),source:z.enum(["selector","authorized-api","authorized-graphql","demo"])});
export type LeetcodeSnapshot=z.infer<typeof leetcodeSnapshot>;
export function hasProof(bio:string,token:string){return bio.split(/\s+/).includes(token)}
