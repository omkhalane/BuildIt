/**
 * Worker-compatible outbound transport: reject redirects without forwarding credentials.
 * Workers before the fetch_redirect_error compatibility flag/default date do not
 * support RequestInit.redirect="error" and reject before any network request.
 * manual is supported on both Node and Workers; reject the response ourselves.
 */
export async function fetchWithoutRedirect(input:string|URL,init:RequestInit={}):Promise<Response>{
 const response=await fetch(input,{...init,redirect:"manual"});
 if(response.type==="opaqueredirect"||response.redirected||[301,302,303,307,308].includes(response.status)){
  await response.body?.cancel().catch(()=>{});
  throw new Error("Unexpected upstream redirect");
 }
 return response;
}
