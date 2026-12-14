import Link from "next/link";
import {pendingProjectOverrides,projectOverrides,projectReviewBatch,type Project} from "../../../lib/portfolio";
import {resolveProjectDifference,resolveProjectDifferences} from "../actions";
const labels={name:"Name",description:"Description",language:"Technology",url:"Repository URL"};
export function ProjectReview({projects,status}:{projects:Project[];status?:string}){
 const entries=projects.map(project=>({project,keys:pendingProjectOverrides(project)})).filter(x=>x.keys.length);
 const pending=entries.reduce((n,x)=>n+x.keys.length,0);
 const acknowledged=projects.reduce((n,p)=>n+projectOverrides(p).length,0)-pending;
 return <section className="panel sync-review" id="project-review" aria-labelledby="project-review-title">
  <h2 id="project-review-title">Review GitHub project changes</h2>
  <p>Imported changes never overwrite curated fields. Choose which values to keep in your private draft. Publishing is a separate step.</p>
  {status&&<p role="status" className="notice">{status==="saved"?"Choice saved to your draft.":status==="stale"?"This project changed since you opened it. Review the latest values below.":"Invalid review request."}</p>}
  <p><strong>{pending}</strong> fields to review across <strong>{entries.length}</strong> projects · {acknowledged} previously acknowledged</p>
  {!pending&&<p>No pending differences. Your curated project details are up to date.</p>}
  {entries.map(({project,keys})=><details className="source-review" key={project.id} open={entries.length===1}><summary>{project.name} · {keys.length} {keys.length===1?"field":"fields"}</summary>
   {keys.length>1&&<form action={resolveProjectDifferences} className="sync-review-field"><input type="hidden" name="id" value={project.id}/><input type="hidden" name="expected" value={JSON.stringify(projectReviewBatch(project))}/><p>Resolve all {keys.length} listed differences together. If any value changed, nothing is saved.</p><div className="button-row"><button type="submit" name="decision" value="keep" className="secondary compact">Keep all my values</button><button type="submit" name="decision" value="import" className="secondary compact">Use all listed GitHub values</button></div></form>}
   {keys.map(key=><form action={resolveProjectDifference} key={key} className="sync-review-field">
    <input type="hidden" name="id" value={project.id}/><input type="hidden" name="field" value={key}/><input type="hidden" name="source" value={project.sourceFields![key]}/><input type="hidden" name="draft" value={project[key]}/>
    <h3>{labels[key]}</h3><dl className="source-comparison"><div><dt>Your draft</dt><dd>{project[key]||"(empty)"}</dd></div><div><dt>Latest GitHub value</dt><dd>{project.sourceFields![key]||"(empty)"}</dd></div></dl>
    <div className="button-row"><button type="submit" name="decision" value="keep" className="secondary compact">Keep my {labels[key].toLowerCase()}</button><button type="submit" name="decision" value="import" className="secondary compact">Use GitHub {labels[key].toLowerCase()}</button></div>
   </form>)}
  </details>)}
  <Link href="/dashboard?view=projects">Manage all projects</Link>
 </section>;
}
