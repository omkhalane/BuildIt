# BuildIt brand and launch media

**BuildIt** — Build more. Show what matters. Official product: https://getbuildit.pages.dev/

Use these supplied, ready-to-upload assets for an open-source launch. All illustrations, identities and metrics are fictional examples, not authenticated screenshots or claims of adoption. Check actual product availability and platform-specific cropping before publishing.

## Brand

- [Scalable logo](../public/brand.svg)
- [App icon, 512×512](../public/app-icon-512.png)
- [Social profile avatar, 1024×1024](brand/social-avatar-1024x1024.png)
- [Open Graph / general landscape, 1200×630](../public/social-card.png) — high-contrast “Create your portfolio” call-to-action. Regenerate only this card with `scripts/render-brand-media.py --social-only` and the local Inter font options.
- Accent: #4122ED and #7046F5; deep ink #19152B; lavender #F0EAFF. Inter typography.

## Product Hunt

Use the [static thumbnail](product-hunt/product-hunt-thumbnail-240x240.png) or [animated GIF](product-hunt/product-hunt-thumbnail-animated-240x240.gif). Upload the following 1270×760 gallery in order.

1. [Cover](product-hunt/01-cover.png)
2. [Portfolio](product-hunt/02-portfolio.png)
3. [GitHub projects](product-hunt/03-projects.png)
4. [Coding insights](product-hunt/04-coding-insights.png)
5. [Customization](product-hunt/05-customization.png)
6. [Career workspace](product-hunt/06-career.png)
7. [Contests](product-hunt/07-contests.png)
8. [Get started](product-hunt/08-get-started.png)

## Social media

| Asset | Platform / format |
| --- | --- |
| [X header](social/x-header-1500x500.png) | 1500×500 |
| [LinkedIn personal cover](social/linkedin-personal-cover-1584x396.png) | 1584×396 |
| [LinkedIn company cover](social/linkedin-company-cover-1128x191.png) | 1128×191 |
| [Instagram square](social/instagram-square-1080x1080.png) | 1080×1080 |
| [Instagram portrait](social/instagram-portrait-1080x1350.png) | 1080×1350 |
| [Story](social/story-1080x1920.png) | 1080×1920 |
| [Launch teaser](video/buildit-launch-teaser.mp4) | 1920×1080, silent 24-second video |

**Tagline:** Turn your developer work into one shareable portfolio.

**Description:** BuildIt is an open-source, GitHub-first developer identity and career workspace. Curate projects, showcase coding activity and skills, personalize a portfolio, and publish a link you control. Self-host, contribute or try the hosted experience.

The production share image and icon set live under `public/`. The rest of this folder is repository-only to keep the runtime asset budget small. Source/generator files and contact sheets remain in the original launch-kit archive; the repository contains the finished distributable exports. See [notices](../NOTICE.md).


## Signal campaign

New ink-and-lavender campaign exports (the original launch kit above is retained):

- [X header](signal/x-header-1500x500.png)
- [LinkedIn personal cover](signal/linkedin-personal-cover-1584x396.png)
- [Product Hunt cover](signal/product-hunt-cover-1270x760.png)
- [Instagram square](signal/instagram-square-1080x1080.png)
- [Crawlable 12-second illustrated walkthrough](../public/media/buildit-walkthrough.mp4)
- [Updated 1200×630 social share card](../public/social-card.png)
- [Workspace illustration](../public/media/buildit-workspace.webp)
- [Portfolio illustration](../public/media/buildit-portfolio.webp)
- [Visual builder illustration](../public/media/buildit-visual-builder.webp)

The original product mark and existing icon set are preserved. Generate the new assets offline with `scripts/render-brand-media.py` (Pillow, Inter TTF and FFmpeg; no paid service). All data shown is fictional, and should be described as an illustrative product preview.
