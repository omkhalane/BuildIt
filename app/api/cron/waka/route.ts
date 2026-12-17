import {scheduledRefresh} from "../../../../lib/scheduled-refresh";
import {refreshWaka} from "../../../../lib/waka-refresh";
export const runtime="nodejs";export const maxDuration=60;export const dynamic="force-dynamic";
export async function GET(request:Request){return scheduledRefresh(request,"waka",()=>refreshWaka())}
