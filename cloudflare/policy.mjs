export const canonicalOrigin="https://getbuildit.pages.dev";
export const cronPaths=["/api/cron/github","/api/cron/providers","/api/cron/coding","/api/cron/activity","/api/cron/waka","/api/cron/tech"];
export function cronPath(timestamp){return cronPaths[Math.floor(new Date(timestamp).getUTCMinutes()/10)%cronPaths.length]}
export function previewAllowed(request){return ["GET","HEAD"].includes(request.method)&&["/","/login","/showcase/demo","/api/health"].includes(new URL(request.url).pathname)}
export function forwardedRequest(request){const url=new URL(request.url);const preview=url.origin!==canonicalOrigin;if(preview&&(!url.hostname.endsWith(".getbuildit.pages.dev")||!previewAllowed(request)))return null;const target=new URL(url.pathname+url.search,canonicalOrigin);if(target.origin!==canonicalOrigin)return null;const headers=new Headers(request.headers);headers.delete("host");headers.delete("x-forwarded-host");headers.delete("x-forwarded-proto");headers.delete("forwarded");headers.set("host",new URL(canonicalOrigin).host);headers.set("x-forwarded-port","443");headers.set("x-forwarded-host",new URL(canonicalOrigin).host);headers.set("x-forwarded-proto","https");if(preview){headers.delete("cookie");headers.delete("authorization")}return new Request(target,{method:request.method,headers,body:["GET","HEAD"].includes(request.method)?undefined:request.body,redirect:"manual",duplex:"half"})}

// Synthetic monitoring is lower priority than user refresh: UTC :02 and :32.
export function shouldSampleStatus(timestamp){return new Date(timestamp).getUTCMinutes()%30===2}

// Spend an idle primary slot on one next provider; every provider keeps its primary slot.
export function fallbackCronPath(timestamp){return cronPaths[(Math.floor(new Date(timestamp).getUTCMinutes()/10)+1)%cronPaths.length]}
