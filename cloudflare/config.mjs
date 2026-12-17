import {validateProduction} from "../scripts/production-env.mjs";
import {canonicalOrigin} from "./policy.mjs";
const required=["AUTH_SECRET","AUTH_GITHUB_ID","AUTH_GITHUB_SECRET","CRON_SECRET"];
const optional=["GITHUB_PUBLIC_API_TOKEN","LINKEDIN_CLIENT_ID","LINKEDIN_CLIENT_SECRET","WAKATIME_CLIENT_ID","WAKATIME_CLIENT_SECRET","WAKATIME_TOKEN_KEY","STACKEXCHANGE_API_KEY","CODEFORCES_API_KEY","CODEFORCES_API_SECRET","DEV_API_KEY","GITLAB_CLIENT_ID","GITLAB_CLIENT_SECRET"];
const appKeys=["GITHUB_APP_ID","GITHUB_APP_CLIENT_ID","GITHUB_APP_CLIENT_SECRET","GITHUB_APP_SLUG"];
const hex=/^[0-9a-f]{32}$/i;
export function deploymentConfig(raw,commit){
 const env={...raw,APP_URL:raw.APP_URL?.replace(/\/$/,""),AUTH_URL:raw.AUTH_URL?.replace(/\/$/,"")};
 const errors=validateProduction(env);
 if(env.APP_URL!==canonicalOrigin||env.AUTH_URL!==canonicalOrigin)errors.push("Expected getbuildit.pages.dev canonical origin");
 for(const key of ["CLOUDFLARE_HYPERDRIVE_ID","CLOUDFLARE_KV_NAMESPACE_ID"])if(!hex.test(env[key]??""))errors.push(key+" must be a 32-character resource ID");
 if(env.CLOUDFLARE_ACCOUNT_ID&&!hex.test(env.CLOUDFLARE_ACCOUNT_ID))errors.push("Invalid Cloudflare account ID");
 if(env.BUILDIT_ADMIN_GITHUB_IDS&&!/^\d{1,20}(,\d{1,20})*$/.test(env.BUILDIT_ADMIN_GITHUB_IDS))errors.push("Admin IDs must be comma-separated numeric GitHub IDs");
 for(const key of ["STRIPE_SECRET_KEY","STRIPE_WEBHOOK_SECRET","STRIPE_CAREER_PRICE_ID","OPENAI_API_KEY","OPENAI_MODEL","LINKEDIN_PORTABILITY_CLIENT_ID","LINKEDIN_PORTABILITY_CLIENT_SECRET","LEETCODE_PROFILE_ENDPOINT","LEETCODE_PROFILE_TOKEN"])if(env[key]?.trim())errors.push(key+" must be blank for this cardless release");
 if(env.GITHUB_APP_ENABLED==="true"){for(const key of appKeys)if(!env[key]?.trim())errors.push(key+" required when GitHub App is enabled");if(!/^\d{1,20}$/.test(env.GITHUB_APP_ID??""))errors.push("Invalid GitHub App ID");if(!/^[a-z0-9-]{1,100}$/.test(env.GITHUB_APP_SLUG??""))errors.push("Invalid GitHub App slug");}
 if(env.GITHUB_APP_PRIVATE_IMPORT_ENABLED==="true")errors.push("Private GitHub App imports are not implemented");
 if(env.GITHUB_APP_INSTALLATION_IMPORT_ENABLED==="true"&&(env.GITHUB_APP_ENABLED!=="true"||!(/^[A-Za-z0-9+/]+={0,2}$/).test(env.GITHUB_APP_PRIVATE_KEY_BASE64??"")||env.GITHUB_APP_PRIVATE_KEY_BASE64.length<100||env.GITHUB_APP_PRIVATE_KEY_BASE64.length>24000))errors.push("Installation metadata import requires enabled GitHub App and bounded Base64 RSA key");
 if(env.GITHUB_APP_WEBHOOKS_ENABLED==="true"&&(env.GITHUB_APP_ENABLED!=="true"||!env.GITHUB_PUBLIC_API_TOKEN||!env.GITHUB_APP_WEBHOOK_SECRET||env.GITHUB_APP_WEBHOOK_SECRET.length<32||[env.AUTH_SECRET,env.CRON_SECRET].includes(env.GITHUB_APP_WEBHOOK_SECRET)))errors.push("GitHub webhook requires enabled GitHub App, public API token and distinct >=32-character secret");
 if(!/^[a-f0-9]{40}$/.test(commit))errors.push("Expected a Git commit SHA");
 if(errors.length)throw new Error(errors.join("\n"));
 const name="getbuildit-api-"+commit.slice(0,10);
 const vars={BUILDIT_CLOUDFLARE:"1",BUILDIT_DEMO_MODE:"0",APP_URL:canonicalOrigin,AUTH_URL:canonicalOrigin,AUTH_TRUST_HOST:"true",DATABASE_URL:"hyperdrive",CUSTOM_DOMAINS_ENABLED:"false",LOCAL_AUTO_REFRESH:"false",LEETCODE_GRAPHQL_PERMISSION:env.LEETCODE_GRAPHQL_PERMISSION==="true"?"true":"false",ATCODER_PROBLEMS_ENABLED:env.ATCODER_PROBLEMS_ENABLED==="true"?"true":"false",BUILDIT_ADMIN_GITHUB_IDS:env.BUILDIT_ADMIN_GITHUB_IDS??"",BUILDIT_RELEASE:commit,GITHUB_APP_ENABLED:env.GITHUB_APP_ENABLED==="true"?"true":"false",GITHUB_APP_INSTALLATION_IMPORT_ENABLED:env.GITHUB_APP_INSTALLATION_IMPORT_ENABLED==="true"?"true":"false",GITHUB_APP_WEBHOOKS_ENABLED:env.GITHUB_APP_WEBHOOKS_ENABLED==="true"?"true":"false"};
 const secrets=Object.fromEntries([...required,...optional,...(env.GITHUB_APP_ENABLED==="true"?appKeys:[]),...(env.GITHUB_APP_INSTALLATION_IMPORT_ENABLED==="true"?["GITHUB_APP_PRIVATE_KEY_BASE64"]:[]),...(env.GITHUB_APP_WEBHOOKS_ENABLED==="true"?["GITHUB_APP_WEBHOOK_SECRET"]:[])].filter(k=>env[k]?.trim()).map(k=>[k,env[k]]));
 const common={compatibility_date:"2026-12-14",compatibility_flags:["nodejs_compat","global_fetch_strictly_public"],...(env.CLOUDFLARE_ACCOUNT_ID?{account_id:env.CLOUDFLARE_ACCOUNT_ID}:{})};
 const worker={...common,name,main:"cloudflare/worker.mjs",workers_dev:false,preview_urls:false,assets:{directory:".open-next/assets",binding:"ASSETS"},services:[{binding:"WORKER_SELF_REFERENCE",service:name}],hyperdrive:[{binding:"HYPERDRIVE",id:env.CLOUDFLARE_HYPERDRIVE_ID}],kv_namespaces:[{binding:"PORTFOLIO_CACHE",id:env.CLOUDFLARE_KV_NAMESPACE_ID}],ai:{binding:"AI"},vars};
 const services=[{binding:"BUILDIT_API",service:name}];
 const pages={name:"getbuildit",compatibility_date:common.compatibility_date,pages_build_output_dir:"./dist",services,env:{preview:{services}}};
 const scheduler={...common,name:"getbuildit-scheduler",main:"cloudflare/scheduler.mjs",workers_dev:false,preview_urls:false,services,triggers:{crons:["2,32 * * * *"]}};
 return {env,name,worker,pages,scheduler,secrets};
}
