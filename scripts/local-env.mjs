import {existsSync,readFileSync,writeFileSync,chmodSync,copyFileSync} from "node:fs";
import {parseEnv} from "node:util";
import {randomBytes} from "node:crypto";
import {resolve} from "node:path";
const file=resolve(".env.local");
const localDb="postgresql://buildit:buildit_local@localhost:5433/buildit";
const defaults={LINKEDIN_PORTABILITY_CLIENT_ID:"",LINKEDIN_PORTABILITY_CLIENT_SECRET:"",LINKEDIN_CLIENT_ID:"",LINKEDIN_CLIENT_SECRET:"",STACKEXCHANGE_API_KEY:"",DATABASE_URL:localDb,AUTH_URL:"http://localhost:3000",APP_URL:"http://localhost:3000",AUTH_SECRET:randomBytes(32).toString("base64"),AUTH_GITHUB_ID:"",AUTH_GITHUB_SECRET:"",GITHUB_PUBLIC_API_TOKEN:"",OPENAI_API_KEY:"",OPENAI_MODEL:"",STRIPE_SECRET_KEY:"",STRIPE_WEBHOOK_SECRET:"",STRIPE_CAREER_PRICE_ID:"",BUILDIT_ADMIN_GITHUB_IDS:"",CRON_SECRET:randomBytes(32).toString("hex"),CUSTOM_DOMAINS_ENABLED:"false",WAKATIME_CLIENT_ID:"",WAKATIME_CLIENT_SECRET:"",WAKATIME_TOKEN_KEY:randomBytes(32).toString("hex"),LEETCODE_PROFILE_ENDPOINT:"",LEETCODE_PROFILE_TOKEN:randomBytes(32).toString("hex"),LEETCODE_PROFILE_SOURCE:"authorized-api",LEETCODE_SELECTOR_PERMISSION:"false",LEETCODE_SELECTOR_CONFIG:"",LOCAL_AUTO_REFRESH:"true",ATCODER_PROBLEMS_ENABLED:"false",CODING_LEETCODE_API_URL:"",CODING_LEETCODE_API_TOKEN:"",CODING_CODECHEF_API_URL:"",CODING_CODECHEF_API_TOKEN:"",CODING_ATCODER_API_URL:"",CODING_ATCODER_API_TOKEN:"",CODING_HACKERRANK_API_URL:"",CODING_HACKERRANK_API_TOKEN:"",CODING_GFG_API_URL:"",CODING_GFG_API_TOKEN:"",CODING_CODE360_API_URL:"",CODING_CODE360_API_TOKEN:""};
const generated=new Set(["AUTH_SECRET","CRON_SECRET","DATABASE_URL","AUTH_URL","APP_URL","CUSTOM_DOMAINS_ENABLED","WAKATIME_TOKEN_KEY","LEETCODE_PROFILE_TOKEN"]);
const mode=process.argv[2]??"init";
function load(){return existsSync(file)?readFileSync(file,"utf8"):""}
function save(text){writeFileSync(file,text,{mode:0o600});chmodSync(file,0o600)}
function add(text,key,value,replaceBlank=false){const env=parseEnv(text);if(Object.hasOwn(env,key)&&(!replaceBlank||env[key]))return text;
 if(Object.hasOwn(env,key)){
   const lines=text.split("\n");const indexes=lines.flatMap((line,i)=>new RegExp("^\\s*(?:export\\s+)?"+key+"\\s*=").test(line)?[i]:[]);
   if(indexes.length!==1||!/^\s*(?:export\s+)?[A-Z_]+\s*=\s*(?:""|'')?\s*(?:#.*)?\r?$/.test(lines[indexes[0]]))throw new Error("Edit the empty "+key+" assignment manually in .env.local");
   lines[indexes[0]]=key+"="+value;return lines.join("\n");
 }
 return text+(text&&!text.endsWith("\n")?"\n":"")+key+"="+value+"\n";
}
if(mode==="init"){if(!existsSync(".env")){const template=resolve(".env.example");const safe=existsSync(template)?readFileSync(template,"utf8"):Object.entries(defaults).map(([key,value])=>key+"="+(generated.has(key)&&!["DATABASE_URL","APP_URL","AUTH_URL","CUSTOM_DOMAINS_ENABLED"].includes(key)?"":value)).join("\n")+"\n";writeFileSync(".env",safe,{mode:0o600,flag:"wx"});}if(!existsSync(file)&&existsSync(".env")){copyFileSync(".env",file,1);chmodSync(file,0o600);console.log("Copied existing .env to .env.local; original preserved.")}let text=load();for(const [key,value] of Object.entries(defaults))text=add(text,key,value,generated.has(key));const config=parseEnv(text);if(config.DATABASE_URL!==localDb)throw new Error("Refusing to use a non-local DATABASE_URL. Review .env.local; no migrations ran.");if(config.AUTH_URL!==defaults.AUTH_URL||config.APP_URL!==defaults.APP_URL||config.CUSTOM_DOMAINS_ENABLED!=="false")throw new Error("Local startup requires AUTH_URL and APP_URL http://localhost:3000 and CUSTOM_DOMAINS_ENABLED=false. Review .env.local.");save(text);console.log(".env and .env.local ready. Existing non-empty values preserved.")}
else if(mode==="needs"){const key=process.argv[3];if(!["AUTH_GITHUB_ID","AUTH_GITHUB_SECRET"].includes(key))throw new Error("Unknown credential");process.exitCode=parseEnv(load())[key]?1:0}
else if(mode==="oauth"){let text=load();for(const [key,envKey] of [["AUTH_GITHUB_ID","BUILDIT_INPUT_ID"],["AUTH_GITHUB_SECRET","BUILDIT_INPUT_SECRET"]]){const current=parseEnv(text)[key];if(current)continue;const value=process.env[envKey]??"";if(!/^[A-Za-z0-9_-]{1,512}$/.test(value))throw new Error("Missing or invalid "+key);text=add(text,key,value,true)}save(text)}
else throw new Error("Unknown local environment command");
