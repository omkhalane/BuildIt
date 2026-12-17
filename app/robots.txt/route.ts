import {siteOrigin} from "../../lib/seo";
import {demoEnabled} from "../../lib/demo-mode";
export const dynamic="force-dynamic";
export function GET(){const body=demoEnabled()?"User-agent: *\nDisallow: /\n":"User-agent: *\nDisallow: /dashboard\nDisallow: /api/\n\nSitemap: "+siteOrigin()+"/sitemap.xml\nSitemap: "+siteOrigin()+"/marketing-sitemap.xml\n";return new Response(body,{headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"public, max-age=300"}})}

