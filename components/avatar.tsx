import type {Portfolio} from "../lib/portfolio";
export function Avatar({p}:{p:Pick<Portfolio,"avatar"|"name">}){return <div className="profile-avatar">{p.avatar?<img src={p.avatar} alt={p.name+" profile photo"} width={68} height={68} referrerPolicy="no-referrer"/>:p.name.trim().split(/\s+/).map(n=>n[0]).slice(0,2).join("").toUpperCase()}</div>}
