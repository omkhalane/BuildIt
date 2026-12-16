import type {Portfolio} from "./portfolio";
type CF=NonNullable<Portfolio["external"]["codeforces"]>;
/** Imported identity fields and photo candidates stay private until deliberately selected. */
export function publicCodeforces(data:CF):CF{
 const p=data.profile;
 return {...data,profile:p?{maxRank:p.maxRank,contribution:p.contribution,friendOfCount:p.friendOfCount,registrationTimeSeconds:p.registrationTimeSeconds}:undefined};
}
