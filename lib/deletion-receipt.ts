import {createHmac,timingSafeEqual,randomBytes} from "node:crypto";
export const deletionReceiptCookie="buildit-deletion-receipt";
type Result="yes"|"waka";
function signature(value:string){const secret=process.env.AUTH_SECRET;if(!secret)throw new Error("Missing session secret");return createHmac("sha256",secret).update("buildit-delete:"+value).digest("hex")}
export function makeDeletionReceipt(result:Result){const payload=result+"."+String(Date.now()+120000)+"."+randomBytes(16).toString("hex");return payload+"."+signature(payload)}
export function readDeletionReceipt(value?:string):Result|null{if(!value||value.length>180)return null;const [result,expiry,nonce,sig,...extra]=value.split(".");if(extra.length||!["yes","waka"].includes(result)||!/^\d{13}$/.test(expiry)||Number(expiry)<Date.now()||Number(expiry)>Date.now()+120000||!/^[a-f0-9]{32}$/.test(nonce)||!/^[a-f0-9]{64}$/.test(sig))return null;try{return timingSafeEqual(Buffer.from(sig,"hex"),Buffer.from(signature([result,expiry,nonce].join(".")),"hex"))?result as Result:null}catch{return null}}
