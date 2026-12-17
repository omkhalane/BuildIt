import {scheduledRefresh} from "../../../../lib/scheduled-refresh";
import {refreshDueCoding} from "../../../../lib/coding-refresh";
export const runtime="nodejs";export const maxDuration=60;export const dynamic="force-dynamic";
export async function GET(request:Request){return scheduledRefresh(request,"coding",()=>refreshDueCoding())}
