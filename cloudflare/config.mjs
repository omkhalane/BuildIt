import {validateProduction} from "../scripts/production-env.mjs";
import {canonicalOrigin} from "./policy.mjs";
const required=["AUTH_SECRET","AUTH_GITHUB_ID","AUTH_GITHUB_SECRET","CRON_SECRET"];
const optional=["GITHUB_PUBLIC_API_TOKEN","GITHUB_WEBHOOK_SECRET","GITHUB_APP_ID","GITHUB_APP_SLUG","GITHUB_APP_PRIVATE_KEY_BASE64","LINKEDIN_CLIENT_ID","LINKEDIN_CLIENT_SECRET","WAKATIME_CLIENT_ID","WAKATIME_CLIENT_SECRET","WAKATIME_TOKEN_KEY","STACKEXCHANGE_API_KEY","CODEFORCES_API_KEY","CODEFORCES_API_SECRET","DEV_API_KEY","GITLAB_CLIENT_ID","GITLAB_CLIENT_SECRET"];
const hex=/^[0-9a-f]{32}$/i;
export function deploymentConfig(raw,commit){
 const env={...raw,APP_URL:raw.APP_URL?.replace(/\/$/,""),AUTH_URL:raw.AUTH_URL?.replace(/\/$/,"")};
 const errors=validateProduction(env);
 if(env.APP_URL!==canonicalOrigin||env.AUTH_URL!==canonicalOrigin)errors.push("Expected getbuildit.pages.dev canonical origin");
 for(const key of ["CLOUDFLARE_HYPERDRIVE_ID","CLOUDFLARE_KV_NAMESPACE_ID"])if(!hex.test(env[key]??""))errors.push(key+" must be a 32-character resource ID");
 if(env.CLOUDFLARE_ACCOUNT_ID&&!hex.test(env.CLOUDFLARE_ACCOUNT_ID))errors.push("Invalid Cloudflare account ID");
 if(env.BUILDIT_ADMIN_GITHUB_IDS&&!/^\d{1,20}(,\d{1,20})*$/.test(env.BUILDIT_ADMIN_GITHUB_IDS))errors.push("Admin IDs must be comma-separated numeric GitHub IDs");
 for(const key of ["STRIPE_SECRET_KEY","STRIPE_WEBHOOK_SECRET","STRIPE_CAREER_PRICE_ID","OPENAI_API_KEY","OPENAI_MODEL","LINKEDIN_PORTABILITY_CLIENT_ID","LINKEDIN_PORTABILITY_CLIENT_SECRET","LEETCODE_PROFILE_ENDPOINT","LEETCODE_PROFILE_TOKEN"])if(env[key]?.trim())errors.push(key+" must be blank for this cardless release");
 if(env.GITHUB_WEBHOOK_SECRET&&(env.GITHUB_WEBHOOK_SECRET.length<32||!env.GITHUB_PUBLIC_API_TOKEN||[env.AUTH_SECRET,env.CRON_SECRET].includes(env.GITHUB_WEBHOOK_SECRET)))errors.push("GitHub webhook requires a distinct >=32-character secret and public API token");
 const appKeys=["GITHUB_APP_ID","GITHUB_APP_SLUG","GITHUB_APP_PRIVATE_KEY_BASE64"];if(appKeys.some(k=>env[k]?.trim())&&(!appKeys.every(k=>env[k]?.trim())||!/^\d{1,20}$/.test(env.GITHUB_APP_ID)||!(/^[a-z0-9-]{1,80}$/).test(env.GITHUB_APP_SLUG)||!(/^[A-Za-z0-9+/]+={0,2}$/).test(env.GITHUB_APP_PRIVATE_KEY_BASE64)||env.GITHUB_APP_PRIVATE_KEY_BASE64.length<100||env.GITHUB_APP_PRIVATE_KEY_BASE64.length>24000))errors.push("Configure valid GitHub App ID, slug and Base64 RSA key together");
 if(!/^[a-f0-9]{40}$/.test(commit))errors.push("Expected a Git commit SHA");
 if(errors.length)throw new Error(errors.join("\n"));
 const name="getbuildit-api-"+commit.slice(0,10);
 const vars={BUILDIT_CLOUDFLARE:"1",BUILDIT_DEMO_MODE:"0",APP_URL:canonicalOrigin,AUTH_URL:canonicalOrigin,AUTH_TRUST_HOST:"true",DATABASE_URL:"hyperdrive",CUSTOM_DOMAINS_ENABLED:"false",LOCAL_AUTO_REFRESH:"false",ATCODER_PROBLEMS_ENABLED:env.ATCODER_PROBLEMS_ENABLED==="true"?"true":"false",BUILDIT_ADMIN_GITHUB_IDS:env.BUILDIT_ADMIN_GITHUB_IDS??"",BUILDIT_RELEASE:commit};
 const secrets=Object.fromEntries([...required,...optional].filter(k=>env[k]?.trim()).map(k=>[k,env[k]]));
 const common={compatibility_date:"2026-12-14",compatibility_flags:["nodejs_compat","global_fetch_strictly_public"],...(env.CLOUDFLARE_ACCOUNT_ID?{account_id:env.CLOUDFLARE_ACCOUNT_ID}:{})};
 const worker={...common,name,main:"cloudflare/worker.mjs",workers_dev:false,preview_urls:false,assets:{directory:".open-next/assets",binding:"ASSETS"},services:[{binding:"WORKER_SELF_REFERENCE",service:name}],hyperdrive:[{binding:"HYPERDRIVE",id:env.CLOUDFLARE_HYPERDRIVE_ID}],kv_namespaces:[{binding:"PORTFOLIO_CACHE",id:env.CLOUDFLARE_KV_NAMESPACE_ID}],ai:{binding:"AI"},vars};
 const services=[{binding:"BUILDIT_API",service:name}];
 const pages={name:"getbuildit",compatibility_date:common.compatibility_date,pages_build_output_dir:"./dist",services,env:{preview:{services}}};
 const scheduler={...common,name:"getbuildit-scheduler",main:"cloudflare/scheduler.mjs",workers_dev:false,preview_urls:false,services,triggers:{crons:["2,12,22,32,42,52 * * * *"]}};
 return {env,name,worker,pages,scheduler,secrets};
}
