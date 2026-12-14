import type {Metadata} from "next";
import {notFound,permanentRedirect} from "next/navigation";
import {loadPublic} from "../../../lib/public-profile";
import {normalizeUsername} from "../../../lib/username";
import {PortfolioView} from "../../../components/portfolio-view";
import {ContactForm} from "../contact";
import {profileUrl} from "../../../lib/seo";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{username:string}>}):Promise<Metadata>{const {username}=await params;return {title:"Developer card",robots:{index:false,follow:false},alternates:{canonical:profileUrl(username)}}}
export default async function CardPage({params}:{params:Promise<{username:string}>}){const {username}=await params;const name=normalizeUsername(username);if(!name)notFound();if(name!==username)permanentRedirect("/"+name+"/card");const p=await loadPublic(name);return <PortfolioView p={p} username={name} cardOpen contact={p.contactEnabled?<ContactForm username={name}/>:undefined} report/>}
