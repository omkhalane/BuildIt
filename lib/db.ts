import postgres from "postgres";
import {cloudflareScope} from "./cloudflare-context";
let client:ReturnType<typeof postgres>|undefined;
export function db(){const scope=cloudflareScope();if(scope)return scope.client??=postgres(scope.connectionString,{max:2,prepare:false,connect_timeout:10,fetch_types:false});if(process.env.BUILDIT_CLOUDFLARE==="1")throw new Error("Worker request database context unavailable");if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required");return client??=postgres(process.env.DATABASE_URL,{max:3,prepare:false})}
