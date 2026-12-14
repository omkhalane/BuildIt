export const ranges=[7,30,90] as const;
export type Range=typeof ranges[number];
export function analyticsRange(value:unknown):Range{return value==="7"?7:value==="90"?90:30}
export type DailyMetric={day:string;kind:string;count:number|string};
export type DailyActivity={day:string;profile:number;resume:number};
export function dailyActivity(today:string,range:Range,rows:DailyMetric[]):DailyActivity[]{const end=new Date(today+"T00:00:00Z");if(!Number.isFinite(end.getTime())||end.toISOString().slice(0,10)!==today)throw Error("Invalid report date");const days=new Map<string,DailyActivity>();for(let i=range-1;i>=0;i--){const day=new Date(end.getTime()-i*86400000).toISOString().slice(0,10);days.set(day,{day,profile:0,resume:0})}for(const r of rows){const d=days.get(r.day),n=Number(r.count);if(!d||!Number.isSafeInteger(n)||n<0||n>100000)continue;if(r.kind==="profile_view")d.profile+=n;if(r.kind==="resume_view")d.resume+=n}return [...days.values()]}
export function analyticsCsv(days:DailyActivity[]){return ["Date,Portfolio views,Resume views",...days.map(d=>[d.day,d.profile,d.resume].join(","))].join("\r\n")+"\r\n"}
