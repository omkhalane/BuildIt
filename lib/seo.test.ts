import {expect,it} from "vitest";import {initialPortfolio} from "./portfolio";import {eligibleUsername,indexable,jsonLd,sitemapEntry,profileSchemaData,publicImagePath,sitemapPageNumber,sitemapIndexEntry,indexablePages,publicPageMetadata} from "./seo";it("requires explicit indexing permission and excludes demo accounts",()=>{const p=initialPortfolio("User","real-user");expect(indexable(p)).toBe(false);expect(indexable({...p,searchIndexEnabled:true})).toBe(true);expect(indexable({...p,searchIndexEnabled:true,githubLogin:"buildit-demo-om"})).toBe(false);expect(eligibleUsername("ADMIN")).toBeNull()});it("escapes XML and JSON-LD, and builds bounded media paths",()=>{expect(sitemapEntry("https://example.com/a?x=1&y=2")).toContain("&amp;");expect(jsonLd({text:"</script><script>"})).not.toContain("<");expect(profileSchemaData("user",initialPortfolio("User","real-user")).mainEntity.name).toBe("User");expect(publicImagePath("User","project-ab-0")).toBe("/user/media/project-ab-0")});

it("validates sitemap shard numbers and canonical public URLs",()=>{expect(sitemapPageNumber(null)).toBeNull();expect(sitemapPageNumber("2")).toBe(2);for(const bad of ["0","-1","1e2","01","99999999"])expect(sitemapPageNumber(bad)).toBe(-1);expect(sitemapIndexEntry("https://example.com/sitemap.xml?page=2&x=1")).toContain("&amp;");expect(indexablePages).not.toContain("/dashboard");expect(indexablePages).not.toContain("/explore");expect(publicPageMetadata("Privacy","Data handling","/privacy").openGraph.url).toBe("/privacy")});


import {marketingMedia,marketingSitemapEntry,videoSchemaData,walkthrough} from "./seo";
it("lists useful marketing pages, real media and the dedicated video watch page",()=>{
 expect(indexablePages).toContain("/features");expect(indexablePages).toContain("/showcase");expect(indexablePages).not.toContain("/showcase/demo");
 expect(marketingSitemapEntry("/features")).toContain(marketingMedia.portfolio);
 const watch=marketingSitemapEntry("/showcase");expect(watch).toContain("<video:video>");expect(watch).toContain(marketingMedia.video);expect(watch).toContain("<video:duration>12</video:duration>");
 expect(marketingSitemapEntry("/")).not.toContain("<video:video>");
 expect(videoSchemaData().name).toBe(walkthrough.title);expect(videoSchemaData().duration).toBe("PT12S");
});
