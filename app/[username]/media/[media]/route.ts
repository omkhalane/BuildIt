import {readPublicMedia} from "../../../../lib/public-media";
import {safeServiceLog} from "../../../../lib/service-log";
export const dynamic="force-dynamic";
const fail=(status:number)=>new Response(null,{status,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"}});
export async function GET(_request:Request,{params}:{params:Promise<{username:string;media:string}>}){const {username,media}=await params;try{
 const record=await readPublicMedia(username,media);if(!record)return fail(404);
 const data=Buffer.from(record.image.slice("data:image/jpeg;base64,".length),"base64");
 return new Response(new Uint8Array(data),{headers:{"Content-Type":"image/jpeg","Content-Length":String(data.length),"X-Content-Type-Options":"nosniff","Cache-Control":"no-store","X-Robots-Tag":record.indexable?"all":"noindex","Content-Disposition":"inline"}})
 }catch(error){safeServiceLog("portfolio-media",error);return fail(503)}
}
