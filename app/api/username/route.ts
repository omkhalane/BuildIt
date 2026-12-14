import {auth} from "../../../auth";import {db} from "../../../lib/db";import {validateUsername,usernameMessages} from "../../../lib/username";import {safeServiceLog} from "../../../lib/service-log";
export const dynamic="force-dynamic";
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req:Request){try{const s=await auth();if(!s?.user.githubId)return reply({error:"unauthorized",message:"Sign in to check a username."},401);
 const params=new URL(req.url).searchParams;if(params.getAll("name").length!==1)return reply({available:false,error:"invalid",message:"Provide one username."},400);
 const {name,issue}=validateUsername(params.get("name")??"");if(issue)return reply({available:false,name,error:issue,message:usernameMessages[issue]},400);
 const [row]=await db()`SELECT 1 FROM portfolios WHERE username=${name}`;
 return reply({name,available:!row});
}catch(error){safeServiceLog("username-check",error);return reply({error:"unavailable",message:"Availability cannot be checked right now. Retry shortly."},503)}}
