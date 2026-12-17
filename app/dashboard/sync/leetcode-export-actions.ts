"use server";
import {auth} from "../../../auth";
import {db} from "../../../lib/db";
import {parseLeetcodeExport} from "../../../lib/leetcode-export";
import {portfolioSchema} from "../../../lib/portfolio";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {demoEnabled} from "../../../lib/demo-mode";

function finish(status:string){revalidatePath("/dashboard","layout");revalidatePath("/[username]","layout");redirect("/dashboard/sync?lc="+status+"#leetcode")}
export async function importLeetcodeExport(f:FormData){
 const s=await auth();if(!s?.user.githubId)redirect("/login");const owner=s.user.githubId;
 if(demoEnabled()||f.get("consent")!=="yes")finish("export-invalid");
 const file=f.get("export");if(!(file instanceof File)||file.size<=0||file.size>768*1024)finish("export-invalid");
 let saved=false;
 try{
  if(!(file instanceof File))throw Error("Invalid file");
  const data=parseLeetcodeExport(JSON.parse(await file.text()));
  saved=await db().begin(async tx=>{
   const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${s.user.sessionGeneration} FOR UPDATE`;if(!session)return false;
   const [row]=await tx`SELECT buildit_read_draft(portfolios) AS draft FROM portfolios WHERE github_id=${owner} AND suspended_at IS NULL FOR UPDATE`;if(!row)return false;
   const p=portfolioSchema.parse(row.draft);
   if(p.leetcode&&p.leetcode.metrics.handle!==data.handle)return false;
   const draft=portfolioSchema.parse({...p,leetcodeExport:data});
   await tx`UPDATE portfolios SET draft=${JSON.stringify(draft)}::text::jsonb,updated_at=now() WHERE github_id=${owner}`;return true;
  });
 }catch{finish("export-invalid")}
 finish(saved?"export-success":"export-invalid");
}
export async function removeLeetcodeExport(){
 const s=await auth();if(!s?.user.githubId)redirect("/login");const owner=s.user.githubId;
 await db().begin(async tx=>{
  const [session]=await tx`SELECT 1 FROM account_sessions WHERE github_id=${owner} AND generation::text=${s.user.sessionGeneration} FOR UPDATE`;if(!session)return;
  const [row]=await tx`SELECT buildit_read_draft(portfolios) AS draft,buildit_read_published(portfolios) AS published FROM portfolios WHERE github_id=${owner} AND suspended_at IS NULL FOR UPDATE`;if(!row)return;
  const p=portfolioSchema.parse(row.draft),photo=p.leetcodeExport?.profile?.avatar;
  const strip=(value:unknown)=>{const x=portfolioSchema.parse(value);return {...x,leetcodeExport:null,avatar:photo&&x.avatar===photo?"":x.avatar}};
  await tx`UPDATE portfolios SET draft=${JSON.stringify(strip(p))}::text::jsonb,published=${row.published?JSON.stringify(strip(row.published)):null}::text::jsonb,updated_at=now() WHERE github_id=${owner}`;
 });
 finish("export-removed");
}
