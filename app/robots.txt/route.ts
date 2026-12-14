import {siteOrigin} from "../../lib/seo";
export const dynamic="force-dynamic";
export function GET(){return new Response("User-agent: *\nDisallow: /dashboard\nDisallow: /api/\nDisallow: /login\nDisallow: /domain-view\nDisallow: /showcase/demo\nDisallow: /*/report\n\nSitemap: "+siteOrigin()+"/sitemap.xml\n",{headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"public, max-age=3600"}})}
