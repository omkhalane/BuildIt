# Discoverability and webmaster setup

Canonical hosted origin: https://getbuildit.pages.dev/ (URL-prefix property, not the whole pages.dev domain). Set APP_URL and AUTH_URL to the canonical HTTPS origin on production.

## Ownership verification after deployment

The exact supplied files are preserved in `verification/`. Next.js route handlers return their original bytes at the required root paths without redirect or authentication. This avoids Pages' pretty-URL HTML redirection. CI checks byte equality on the compiled Node app and the isolated Cloudflare Worker.

1. Open [Google Search Console](https://search.google.com/search-console), add/select the URL-prefix property `https://getbuildit.pages.dev/`, choose HTML file verification, and verify the exact [Google proof](https://getbuildit.pages.dev/google4c8d5f6513525d5c.html).
2. Open [Bing Webmaster Tools](https://www.bing.com/webmasters/), add/select the same site, choose XML verification, and verify [BingSiteAuth.xml](https://getbuildit.pages.dev/BingSiteAuth.xml). Alternatively, import an already verified Google property.
3. Submit `https://getbuildit.pages.dev/sitemap.xml` in both consoles. Inspect the root, sitemap, canonical tags and any reported excluded pages. Keep both proof files in place.
4. Request indexing for the canonical home after checking production metadata. Neither submission nor verification guarantees indexing or ranking.

Console ownership confirmation and sitemap submission must happen in the authorized search-console accounts; deploying the proof does not itself complete those external actions.

## SEO policy

- Static marketing/legal/status pages and explicitly index-enabled, published, non-suspended real portfolios are eligible for the sitemap. Above 2,000 eligible profiles, the sitemap uses numbered 2,000-profile shards under the same canonical origin. It emits no fabricated freshness dates and does not list private drafts, login, workspace, fictional demo or alternate hosts.
- Public directory discovery is a distinct choice from search-engine indexing, so /explore and filtered directories are noindex, follow. Login, account pages, fictional examples, report forms, resume copies and custom-host duplicate views remain non-indexable. Authentication and publication checks, not robots.txt, enforce privacy.
- Robots rules block workspace/API crawling; sitemap discovery remains public. Noindex pages that are publicly accessible may be fetched so crawlers can read their noindex directive. Preview hosts send noindex; local demo mode disallows all crawling.
- Home has a descriptive title, canonical, WebSite/Organization/SoftwareApplication JSON-LD and a 1200×630 PNG share image. Public profiles use only published data in their title, description, canonical, profile schema and Open Graph/Twitter preview (published avatar if present; otherwise the brand share card). The existing published-only SVG developer card remains embeddable at `/{username}/card`.
- Responsive icon set, Apple icon, favicon and manifest use the official layered mark. No service-worker caching or offline-workspace claim. RSS is an opt-in recent portfolio feed; llms.txt documents safe public resources, not private data. Neither replaces the sitemap.
- Third-party profile providers and social services may cache formerly public previews; use their removal/refresh tools where needed.

## Checks

```bash
bash deploy.sh --doctor
curl -fsS https://getbuildit.pages.dev/robots.txt
curl -fsS https://getbuildit.pages.dev/sitemap.xml
curl -fsS https://getbuildit.pages.dev/google4c8d5f6513525d5c.html | cmp - verification/google4c8d5f6513525d5c.html
curl -fsS https://getbuildit.pages.dev/BingSiteAuth.xml | cmp - verification/BingSiteAuth.xml
```

Check HTTP 200 with no redirect for each proof path, correct MIME type, canonical URLs, index permissions, large image preview, mobile layout and image dimensions. Preview actual link shares in [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/), messaging apps and social sites. Monitor crawl/indexing, coverage and Core Web Vitals; do not simulate fake traffic, reviews or ratings.

Official guidance: [Google ownership verification](https://support.google.com/webmasters/answer/9008080), [Google sitemap best practices](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Bing verification](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b), [Next.js Metadata](https://nextjs.org/docs/app/getting-started/metadata-and-og-images).
