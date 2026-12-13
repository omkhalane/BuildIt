type Submission={creationTimeSeconds?:number;verdict?:string;problem:{contestId?:number;index:string;tags?:string[]}};
export function submissionInsights(recent:Submission[],now=new Date()){
 const tags=new Map<string,Set<string>>(),counts=new Map<number,number>();const today=Math.floor(now.getTime()/86400000);
 for(const s of recent){if(s.creationTimeSeconds!==undefined){const day=Math.floor(s.creationTimeSeconds/86400);if(day<=today)counts.set(day,(counts.get(day)??0)+1)}if(s.verdict!=="OK"||s.problem.contestId===undefined)continue;const key=s.problem.contestId+":"+s.problem.index;for(const raw of s.problem.tags??[]){const tag=raw.trim().toLowerCase().slice(0,80);if(!tag)continue;const set=tags.get(tag)??new Set<string>();set.add(key);tags.set(tag,set)}}
 let currentStreak=0;for(let d=counts.has(today)?today:today-1;counts.has(d);d--)currentStreak++;
 return {topics:[...tags].map(([tag,keys])=>({tag,count:keys.size})).sort((a,b)=>b.count-a.count||a.tag.localeCompare(b.tag)).slice(0,30),submissionDays:Array.from({length:90},(_,i)=>{const d=today-89+i;return {date:new Date(d*86400000).toISOString().slice(0,10),count:counts.get(d)??0}}),currentStreak}
}
