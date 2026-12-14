export type ActivityDay={date:string;count:number};
export type ActivityWindow=7|30|60|90;
export const activityWindows=[7,30,60,90] as const;
export function activityWindow(value:unknown):ActivityWindow{return value===7||value===60||value===90?value:30}
function validDay(s:string){const d=new Date(s+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s}
export function alignedActivity(series:ActivityDay[][],range:ActivityWindow){const latest=series.flat().map(d=>d.date).filter(validDay).sort().at(-1);if(!latest)return {dates:[],rows:series.map(()=>[] as (number|null)[])};const end=Date.parse(latest+"T00:00:00Z");const dates=Array.from({length:range},(_,i)=>new Date(end-(range-1-i)*86400000).toISOString().slice(0,10));return {dates,rows:series.map(days=>{const map=new Map(days.filter(d=>validDay(d.date)&&Number.isSafeInteger(d.count)&&d.count>=0).map(d=>[d.date,d.count]));return dates.map(date=>map.get(date)??null)})}}
export function activitySummary(counts:(number|null)[]){return {total:counts.reduce<number>((n,c)=>n+(c??0),0),recorded:counts.filter(c=>c!==null).length,active:counts.filter(c=>c!==null&&c>0).length}}
