import {validGithubSignature,githubEventOwner,enqueueGithubEvent} from "../../../../lib/github-webhook";
import {demoEnabled} from "../../../../lib/demo-mode";
export const runtime="nodejs";export const dynamic="force-dynamic";
const reply=(status:number)=>new Response(null,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request){
 const secret=process.env.GITHUB_APP_WEBHOOK_SECRET??"";
 if(process.env.GITHUB_APP_WEBHOOKS_ENABLED!=="true"||demoEnabled()||secret.length<32||!process.env.GITHUB_PUBLIC_API_TOKEN)return reply(404);
 const signature=request.headers.get("x-hub-signature-256"),delivery=request.headers.get("x-github-delivery"),event=request.headers.get("x-github-event")??"";
 if(!delivery||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(delivery)||!signature)return reply(400);
 if(!["push","repository","ping"].includes(event))return reply(204);
 const max=262144,length=request.headers.get("content-length");
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>max))return reply(413);
 const reader=request.body?.getReader();if(!reader)return reply(400);
 const chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel().catch(()=>{});return reply(413)}chunks.push(value)}}catch{return reply(400)}finally{reader.releaseLock()}
 const body=Buffer.concat(chunks,size);
 if(!validGithubSignature(body,signature,secret))return reply(401);
 if(event==="ping")return reply(204);
 let payload:unknown;try{payload=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(body))}catch{return reply(400)}
 const owner=githubEventOwner(event,payload);if(!owner)return reply(204);
 try{await enqueueGithubEvent(owner,delivery);return reply(204)}catch{return reply(503)}
}
