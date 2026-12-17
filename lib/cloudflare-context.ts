import {AsyncLocalStorage} from "node:async_hooks";
import type postgres from "postgres";
export type WorkerAI={run(model:string,input:{messages:{role:string;content:string}[];max_tokens?:number;max_completion_tokens?:number;chat_template_kwargs?:{enable_thinking:boolean}}):Promise<unknown>};
export type CloudflareScope={connectionString:string;client?:ReturnType<typeof postgres>;ai?:WorkerAI};
const shared=globalThis as typeof globalThis & {__builditCloudflareScope?:AsyncLocalStorage<CloudflareScope>};
const storage=shared.__builditCloudflareScope??=new AsyncLocalStorage<CloudflareScope>();
export function cloudflareScope(){return storage.getStore()}
export function runCloudflareScope<T>(scope:CloudflareScope,run:()=>T):T{return storage.run(scope,run)}
