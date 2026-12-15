import {scheduledRefresh} from "../../../../lib/scheduled-refresh";
import {refreshDueTech} from "../../../../lib/tech-refresh";
export const runtime="nodejs";export const maxDuration=60;export const dynamic="force-dynamic";
export async function GET(request:Request){return scheduledRefresh(request,"tech",()=>refreshDueTech())}
