import {createCipheriv,createDecipheriv,randomBytes} from "node:crypto";
import {z} from "zod";
const payload=z.object({access:z.string().min(1).max(4000),refresh:z.string().min(1).max(4000)});
export type OAuthTokens=z.infer<typeof payload>;
export function vaultKey(raw=process.env.WAKATIME_TOKEN_KEY){if(!raw||! /^[a-fA-F0-9]{64}$/.test(raw))return null;return Buffer.from(raw,"hex")}
export function sealTokens(owner:string,tokens:OAuthTokens,key:Buffer){const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key,iv);cipher.setAAD(Buffer.from("buildit:wakatime:v1:"+owner));const encrypted=Buffer.concat([cipher.update(JSON.stringify(payload.parse(tokens)),"utf8"),cipher.final()]);return ["v1",iv.toString("base64url"),cipher.getAuthTag().toString("base64url"),encrypted.toString("base64url")].join(".")}
export function openTokens(owner:string,value:string,key:Buffer):OAuthTokens{const [version,iv,tag,encrypted,...extra]=value.split(".");if(version!=="v1"||!iv||!tag||!encrypted||extra.length||value.length>24000)throw new Error("Invalid vault record");const cipher=createDecipheriv("aes-256-gcm",key,Buffer.from(iv,"base64url"));cipher.setAAD(Buffer.from("buildit:wakatime:v1:"+owner));cipher.setAuthTag(Buffer.from(tag,"base64url"));return payload.parse(JSON.parse(Buffer.concat([cipher.update(Buffer.from(encrypted,"base64url")),cipher.final()]).toString("utf8")))}
