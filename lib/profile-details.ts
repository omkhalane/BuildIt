import {z} from "zod";

const text=z.string().trim().max(160);
const long=z.string().trim().max(2000);
export const optionalPublicUrl=z.union([z.literal(""),z.string().max(2048).url().refine(v=>{try{const u=new URL(v);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password}catch{return false}})]);
const month=z.union([z.literal(""),z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)]);
export const entryMediaSchema=z.string().max(120000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/);
const media=z.array(entryMediaSchema).max(3).optional();
const skills=z.string().max(600).optional();
export const careerDetails={
 organizationUrl:optionalPublicUrl.optional(), location:text.optional(), locationType:text.optional(), employmentType:text.optional(), jobSource:text.optional(),
 startDate:month.optional(),endDate:month.optional(),current:z.boolean().optional(),fieldOfStudy:text.optional(),grade:text.optional(),activities:long.optional(),
 skills,media,mediaUrl:optionalPublicUrl.optional()
};
export const credentialDetails={organization:text.optional(),organizationUrl:optionalPublicUrl.optional(),startDate:month.optional(),endDate:month.optional(),credentialId:text.optional(),noExpiry:z.boolean().optional(),skills,media,mediaUrl:optionalPublicUrl.optional()};
export const additionalSections={
 services:"Services",careerBreaks:"Career breaks",featured:"Featured work & links",courses:"Courses",recommendations:"Recommendations (self-reported)",volunteering:"Volunteer experience",publications:"Publications",patents:"Patents",awards:"Honors & awards",testScores:"Test scores",languages:"Languages",influences:"Influences",organizations:"Organizations",causes:"Causes"
} as const;
export type AdditionalSection=keyof typeof additionalSections;
export const additionalKeys=Object.keys(additionalSections) as AdditionalSection[];
export const additionalEntrySchema=z.object({title:text.min(1),organization:text.optional(),date:month.optional(),endDate:month.optional(),detail:text.optional(),description:long.optional(),url:optionalPublicUrl.optional(),score:z.string().max(32).optional(),maxScore:z.string().max(32).optional(),status:text.optional(),jurisdiction:text.optional(),identifier:text.optional(),current:z.boolean().optional(),permissionConfirmed:z.boolean().optional()});
export const additionalProfileSchema=z.partialRecord(z.enum(additionalKeys as [AdditionalSection,...AdditionalSection[]]),z.array(additionalEntrySchema).max(30));
export type AdditionalEntry=z.infer<typeof additionalEntrySchema>;
export type AdditionalProfile=z.infer<typeof additionalProfileSchema>;
export function dateRange(entry:{startDate?:string;endDate?:string;current?:boolean;period?:string}){return entry.startDate||entry.endDate?[entry.startDate,entry.current?"Present":entry.endDate].filter(Boolean).join(" – "):entry.period??""}
