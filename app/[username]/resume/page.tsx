import {ViewCounter} from "../../../components/view-counter";
import {loadPublic} from "../../../lib/public-profile";import {PortfolioView} from "../../../components/portfolio-view";import {PrintButton} from "./print";
export const dynamic="force-dynamic";
export default async function Resume({params}:{params:Promise<{username:string}>}){const {username}=await params;const p=await loadPublic(username);return <>{p.analyticsEnabled&&<ViewCounter username={username} kind="resume_view"/>}<div className="print-control"><PrintButton/></div><PortfolioView p={p} username={username} resume/></>}