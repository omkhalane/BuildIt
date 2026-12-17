import {scheduledRefresh} from "../../../../lib/scheduled-refresh";
import {refreshDueLeetcode} from "../../../../lib/leetcode-connection";
export const runtime="nodejs";export const maxDuration=60;export const dynamic="force-dynamic";
export async function GET(request:Request){return scheduledRefresh(request,"leetcode",()=>refreshDueLeetcode())}
