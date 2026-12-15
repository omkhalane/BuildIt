import {getToken} from "next-auth/jwt";
import {headers} from "next/headers";
// Called only after auth() validates owner and current session generation.
// Never copy this credential into the public Auth.js session or provider snapshots.
export async function githubSessionToken(owner:{githubId:string;sessionGeneration:string}):Promise<string|undefined>{
 if(!process.env.AUTH_SECRET||!/^\d{1,20}$/.test(owner.githubId))return undefined;
 const secureCookie=(process.env.AUTH_URL??process.env.APP_URL??"").startsWith("https:");
 const salt=(secureCookie?"__Secure-":"")+"authjs.session-token";
 try{const cookie=(await headers()).get("cookie");if(!cookie)return undefined;const token=await getToken({req:{headers:new Headers({cookie})},secret:process.env.AUTH_SECRET,secureCookie,salt});return token?.githubId===owner.githubId&&token.sessionGeneration===owner.sessionGeneration&&typeof token.githubAccessToken==="string"?token.githubAccessToken:undefined}catch{return undefined}
}
