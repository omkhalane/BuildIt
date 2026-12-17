import {sampleStatus} from "../../../../lib/service-status";
import {scheduledRefresh} from "../../../../lib/scheduled-refresh";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(request:Request){return scheduledRefresh(request,"status",()=>process.env.BUILDIT_CLOUDFLARE==="1"?sampleStatus():Promise.resolve({attempted:0,completed:0}))}
