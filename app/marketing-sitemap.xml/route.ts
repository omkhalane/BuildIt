import {demoEnabled} from "../../lib/demo-mode";
import {indexablePages,marketingSitemapEntry} from "../../lib/seo";
export const dynamic="force-dynamic";
// Public marketing inventory is independent of the portfolio database.
export function GET(){const body=demoEnabled()?"":indexablePages.map(marketingSitemapEntry).join("");return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">'+body+"</urlset>",{headers:{"Content-Type":"application/xml; charset=utf-8","Cache-Control":"public, max-age=300","X-Content-Type-Options":"nosniff"}})}
