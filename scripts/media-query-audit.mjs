// Prevent new app queries from accidentally consuming internal media references.
import {readdirSync,readFileSync} from "node:fs";
import {join} from "node:path";
const failures=[];
function scan(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const path=join(dir,e.name);if(e.isDirectory()){scan(path);continue}if(!/\.tsx?$/.test(path)||/\.test\./.test(path))continue;
 const source=readFileSync(path,"utf8");
 for(const m of source.matchAll(/`([^`]*)`/g)){
  const sql=m[1];if(!/\bportfolios\b/i.test(sql))continue;
  for(const projection of sql.matchAll(/\b(?:SELECT|RETURNING)\s+([\s\S]*?)(?:\bFROM\b|$)/gi)){
   if(/(?:^|,)\s*(?:\w+\.)?(?:draft|published)\s*(?=,|$)/i.test(projection[1])||/^\s*(?:\w+\.)?\*\s*$/.test(projection[1])&&/\bFROM\s+portfolios\b/i.test(sql))failures.push(path+": "+projection[0].slice(0,150));
  }
 }
}}
scan("app");scan("lib");
if(failures.length){console.error(failures.join("\n"));process.exitCode=1}else console.log("Full snapshot SQL reads use the media-aware projection");
