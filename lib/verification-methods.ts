import type {Provider} from "./integrations";
export const verificationMethods:Record<Provider,{field:string;settings:string;days:number}>={codeforces:{field:"First Name (English)",settings:"https://codeforces.com/settings/social",days:30},codewars:{field:"Name",settings:"https://www.codewars.com/users/edit",days:7},gitlab:{field:"Public status message",settings:"https://gitlab.com/-/profile",days:30},dev:{field:"Bio / Summary",settings:"https://dev.to/settings",days:30}};
export function hasChallenge(text:string|null|undefined,code:string){return typeof text==="string"&&text.trim()===code}
