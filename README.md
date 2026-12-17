# BuildIt

Current engineering plan: [Production architecture and roadmap](docs/PRODUCTION-ROADMAP.md). Historical notes below describe implementation history, not runtime certification.

GitHub-first developer identity and career platform.

## Local setup

Install Node.js 22+, Git and Docker. From the repository root:

```bash
./run.sh
```

On first run, the script initializes `.env.local`, generates missing secrets and prompts for GitHub OAuth credentials (create at https://github.com/settings/applications/new; homepage http://localhost:3000; redirect http://localhost:3000/api/auth/callback/github). Existing non-empty credentials are preserved; if only `.env` exists, it is copied. It starts or reuses the existing `buildit-postgres` container on 127.0.0.1:5433 and preserves the `buildit_pgdata` volume. Docker Compose is preferred; standalone Docker is the fallback. If Docker access requires sudo, the script handles it without running npm as root.

Each launch installs dependencies only if needed, applies pending migrations and starts Next.js at http://localhost:3000. Press Ctrl+C to stop the website. To stop PostgreSQL, run `docker stop buildit-postgres` (or `sudo docker stop buildit-postgres`). No data is deleted. Run `git pull --ff-only` before `./run.sh` when you want updates. The script refuses non-local database URLs. Databases manually migrated outside the migration ledger require operator reconciliation first.

For optional credentials, edit `.env.local` using `.env.example` as the reference. Set your own numeric GitHub ID for admin access. AI, payment and scheduled-sync features require separate configuration. Never commit actual secrets. For development checks use npm run typecheck, npm test and npm run build.

Implemented source: GitHub login, username, public repo import (up to 500), hidden-by-default new imports, project editing, public links, experience, education, credentials, draft preview, publish/unpublish, three styles, printable resume, opt-in contact inbox, data export/deletion. Refresh preserves existing project overrides and visibility for returned public repos, removes repositories not returned, and retains manual projects. No background sync or private repository imports. Public links are not verified. Contact rate limiting is per recipient; additional abuse controls required before production.

Release blocked on dependency lock, build/test verification, production DB/OAuth, deployment, abuse review and remaining roadmap milestones.

Additional implemented features: private application tracker and username-based Codeforces and DEV imports. Official public API references: https://codeforces.com/apiHelp/methods and https://developers.forem.com/api/v1. Ownership is not verified; refresh or remove in the dashboard and republish. No API credentials required.

Apply db/004_career_pass.sql after the other migrations. Optional Stripe test checkout: configure APP_URL, a test secret key, webhook secret, and one-time test price ID; register /api/stripe/webhook for checkout.session.completed and checkout.session.async_payment_succeeded. Live-mode billing is deliberately disabled. Refunds, disputes, tax and production billing operations are not implemented. Configure OPENAI_API_KEY and OPENAI_MODEL for opt-in bio suggestions. AI requests use only a subset of the published portfolio, require active test pass, and are limited to five attempts/day. Provider credentials must never be committed.

Apply db/005_discovery.sql. Explore is opt-in and only returns explicitly published profiles. Analytics stores daily aggregate counts, uses sessionStorage for best-effort session deduplication, and is opt-in. Counts are approximate; before scaling, add endpoint abuse prevention, retention, and load testing.

Apply db/006_campus.sql. Pilot campus: set BUILDIT_ADMIN_GITHUB_IDS to stable numeric GitHub IDs; authorized operators provision campus staff by existing BuildIt username. Staff can issue expiring hashed invite codes, revoke codes, and view consenting members' usernames and published status. Students may leave. Reports require a signed-in portfolio owner, and the operator console can dismiss or unpublish for review. This is a pilot, not a full campus procurement or recruiter solution. Moderation enforcement, audit logs, durable bans and additional security review remain necessary.

Apply db/007_safety_sync.sql. Publishing suspensions now persist until operator restoration, with moderation audit rows. Account deletion/re-registration controls still require hardening. Optional scheduler: set a strong CRON_SECRET and call GET /api/cron/github with Authorization: Bearer <secret>. It processes at most three opted-in portfolios per invocation, only private drafts, and does not auto-publish. Configure schedule and rate limits for your actual hosting plan; no cron scheduler is deployed. CI includes a PostgreSQL migration and snapshot/username integration test. TypeScript skips dependency declaration checking due to upstream Auth.js declaration errors, while application type checking remains enabled.

Apply db/008_json_integrity.sql and db/009_versions.sql. Added live appearance editor with section visibility/order, accent and project layout; version history keeps 20 published snapshots per user. Restore is draft-only and uses current GitHub/third-party source data. GitLab and Codewars public username imports are not ownership-verified. Reference: https://docs.gitlab.com/api/projects/ and https://dev.codewars.com/.

Apply db/010_talent_domains.sql. Operator-granted recruiter pilot access enables search of opted-in available developers and private shortlists; no recruiter payments or private candidate data access. Custom domain requests support DNS TXT verification; hosting attachment, TLS, routing and ongoing ownership checks are not implemented. The dashboard explicitly labels hosting pending.

Apply db/011_domain_activation.sql. New deployments should use npm run db:migrate (transactional migration ledger; do not use on manually migrated existing DB without reconciling ledger). Custom-domain root routing is implemented behind CUSTOM_DOMAINS_ENABLED, requires fresh TXT verification and operator activation after external hosting/TLS setup. CI runs migrations twice, then tests and compiled-server HTTP smoke tests. See docs/RELEASE.md for staging and deployment requirements.

Apply db/012_resumes.sql. Private role-specific resume variants use the latest published evidence, support selected projects/skills and print via a simple single-column layout. AI writing now offers biography, project case study and role-specific summary modes behind a configured test Career Pass. Outputs are suggestions and require review; no automatic publishing or ATS result guarantees.

Apply db/013_publication_suspensions.sql via the migration runner. GitHub refresh now resolves the stable numeric account ID and checks repository owner IDs, rather than relying on a potentially recycled username. On a successful refresh, missing GitHub projects are removed from both the draft and published snapshot (conservative privacy removal; only returned public repositories are retained). Manual projects remain. A scoped optional GITHUB_PUBLIC_API_TOKEN may help rate limits; never grant private repository access. Publication holds persist on the GitHub ID after account-data deletion for moderation; disclose this limited retention in the eventual privacy policy and provide an appeal process.

Dependency lock is committed; use npm ci rather than npm install for reproducible builds. The Vercel BuildIt project shell exists but has not been linked or deployed. Configure the production credentials and staging environment as described in docs/RELEASE.md.

## Updated product interface
BuildIt uses a shared dark graphite and lime brand system, custom vector logo, illustrated product preview, responsive workspace navigation, multi-step onboarding, live username availability, searchable project selection, integration status and pending/error feedback, career forms, and a live appearance editor. API-backed integrations are GitHub, GitLab, Codeforces, Codewars and DEV; other developer platforms are manual profile links. Provider adapter tests use mocked responses; actual live provider connectivity depends on credentials, availability, and rate limits.

## Ownership verification and profiles
Refresh existing integrations before requesting a challenge; older imports lack account identifiers. GitHub uses OAuth. Codeforces first name, Codewars name, GitLab public status and DEV bio use exact short-lived challenges read from documented public APIs. Codes expire after 30 minutes, checks are throttled, verified identities are unique, and badges expire after 30 days (7 days for Codewars, whose documented response lacks a stable ID). Change or disconnect removes verification; users may restore their profile field after success. This proves account control at the time of verification, not employment or legal identity. Avatar uploads are client-resized JPEGs stored in the draft, with GitHub-avatar and initials options; publish to share. Light/dark/system is a local application preference separate from portfolio theme. Codeforces stats use documented rating and status methods; accepted count is distinct contest problems from at most 1000 recent submissions, not lifetime total. Live provider verification requires testing with real accounts. Other platforms remain link-only until a supported fetch/verification route is available.

The developer card at /{username}/card renders only published content with XML escaping. Local avatar uploads require 256×256 JPEG frame dimensions. See docs/COMPETITORS.md for evidence and next priorities.

Competitive expansion: public GitHub event heatmap (30 days/300 events, not complete contributions), Codeforces sampled difficulty/streaks and Eventio-powered upcoming events, WakaTime public SVG chart embed, project case studies and bounded JPEG screenshots, consent-based campus Codeforces leaderboard, staff-attested campus membership, and GitHub-authenticated recommendations with recipient approval. Apply migrations 015–017 with run.sh. Attestations do not independently verify degrees or employment. LeetCode, CodeChef and AtCoder remain link-only pending supported access.

Optional full GitHub contribution calendar uses the existing GITHUB_PUBLIC_API_TOKEN and the official GraphQL API. Configure a dedicated public-only credential (no private repos/org scopes); never use a broad personal token. Import is opt-in, aggregate only, and published only by the user. Some counts may reflect private activity that GitHub exposes; users can remove the calendar immediately. Milestones derive from published content and active proofs, not inferred engineering ability.

WakaTime OAuth: create an app at https://wakatime.com/apps with redirect URI http://localhost:3000/api/wakatime/callback (or APP_URL equivalent). Set WAKATIME_CLIENT_ID and WAKATIME_CLIENT_SECRET in .env.local. The one-time import requests read_stats.languages and stores top-12 language durations for the last seven days, no project names or tokens. Tokens are revoked after import; on revocation failure the import is not saved and the user is instructed to revoke app access in WakaTime settings. Reauthorize to refresh. Live credential testing remains required.

LeetCode, CodeChef and AtCoder have dedicated validated manual cards under Coding activity, with official profile links and optional self-reported rating/solve counts. They never get verified badges or leaderboard eligibility. No unofficial scraping or unsupported API claims.

## Developer insights and rankings
The coding dashboard now has a compact identity sidebar, real-data metrics, contribution/activity heatmaps, rating trend, sampled rating-band distribution, milestone cards and platform ratings. Global rankings use explicit opt-in, published discoverable profiles, and current ownership verification; Codeforces rating and Codewars completed challenges are independent metrics. Campus rankings remain separate. Migration 020 adds the opt-in preference. Missing statistics are shown as unavailable, never fabricated.

## Local demo with fictional data
Run `./run.sh --demo` to start the existing application with an isolated `buildit_demo` PostgreSQL database. No OAuth credentials are required. Open http://localhost:3000/omkhalane for the populated public portfolio, or http://localhost:3000/login and choose Enter Om Khalane demo for the editable workspace. All statistics, verification badges, career claims, contacts, rankings and accounts are synthetic; a banner marks demo mode. The normal database and .env.local are preserved. The seed adds 24 fictional peers, projects, coding activity, articles, ratings, milestones, applications, analytics, inquiries, resume variants, history, testimonials, campuses, rankings, recruiter pilot access and moderation examples. Payments and external OAuth/API credentials are disabled. The demo login is gated to local development, exact demo database and localhost configuration, and a random launch secret. Stop with Ctrl+C; `./run.sh` starts the normal app. `./run.sh --demo-reset` deletes and reseeds the demo fixture accounts only; demo edits are lost, not real data. Do not deploy the demo database.

Codeforces submission insights include a 30/60/90-day activity calendar, current sampled streak and topic analysis based on distinct accepted contest problems and official problem tags. Multiple tags may describe the same problem; samples are not lifetime totals. Existing imports need a history refresh; reset the local demo to see the synthetic examples.

Workspace refinement: searchable navigation, denser responsive dashboards, collapsed data settings, public portfolio section navigation and compact identity header. Review real browser layouts on desktop/mobile before release.

Contest calendar uses the same public API as [Eventio's calendar](https://www.event-io.me/calendar): `GET https://www.event-io.me/api/v1/events?status=upcoming&sort=start_date&order=asc&page=1&limit=100`. BuildIt reads up to five pages (500 upcoming events), normalizes legacy Eventio categories, deduplicates by slug and caches successful results for five minutes per server isolate. No API key, user data transfer, additional database or scraper is needed. The dashboard supports platform filtering, search, local time-zone selection, original organizer links, and single-event or full-feed `.ics` exports (not just the currently filtered rows). Import into your calendar app and configure reminders there. Events with unknown end times are exported without a fabricated duration. Demo events are labeled fictional and never contact Eventio.

CI also runs a Chromium browser smoke test against the isolated demo (sign-in, coding analytics, navigation search, leaderboard, theme, contest calendar, public portfolio and mobile overflow). Screenshots are uploaded to the workflow as demo-browser-screenshots. The browser tool is installed only in CI, not required for ordinary app startup.

Visual builder: five template presets, drag reorder, keyboard-accessible arrow controls, undo, responsive preview and saved theme. Coding goals are private manually tracked targets with optional deadlines. Notifications show live unresolved inquiries, pending recommendations, renewals and goals. Migration 021 adds goal storage.

Developer comparison is available at /dashboard/compare. It uses published, discoverable profiles (or the signed-in owner's published profile), current verification, and separate platform metrics. Profile milestones now use illustrated vector emblems.

Automatic public provider summary refresh: opt in at /dashboard/sync and configure a trusted scheduler to call GET /api/cron/providers with Authorization: Bearer $CRON_SECRET. Up to two due accounts per invocation; no publication, no new provider claims, no OAuth token storage. Use periodic calls (e.g. every 10 minutes) according to provider rate limits. GitHub repository cron remains separate. Scheduler deployment is not automatic.

Cross-platform activity aligns sampled Codeforces submissions and Codewars completed kata by UTC date without equating them. Codewars history uses the documented completed challenges endpoint (two pages maximum). HackerRank, GeeksforGeeks and Code360 have validated manual profile cards; not automatic verified integrations. Refresh preferences are bound to provider identity (migration 023), and disconnect/change disables scheduling.

Credential evidence requests (/dashboard/credentials) are private, owner-withdrawable and manually reviewed by an authorized operator other than the requester. No server fetches or public verification badges are issued; independent employer/degree validation requires an issuer or authorized verification partner.

Reset the local demo to populate goal and credential-review fixtures and the Codewars completion activity chart. Browser CI now also visits the visual builder, goals, notification center, comparison, credential evidence and automatic refresh preferences. Independent provider and issuer tests remain release gates.

Release hardening: bounded byte-stream bodies for metrics and Stripe webhooks, publication suspension checks, basic browser security headers and /api/health database readiness probe. These are targeted controls, not a full independent security audit.

Production preparation: see docs/DEPLOYMENT.md. A production env preflight, unprivileged container build, Vercel cron configuration and standalone scheduler entry point are available. Production credentials, TLS, hosting attachment and real provider tests are required; no deployment is claimed by this commit.

Campus placement pilot: staff post roles, enrolled students explicitly consent to share their published profile and apply, staff update stage, students withdraw and leave. This does not submit external applications or implement institutional payments. Migration 025 adds placement records. Mobile analytics prioritizes metrics above the identity panel based on actual screenshot review.

Dependency upgrade: Next.js 16.5.1, Zod 4.6.7 and Drizzle ORM 0.45.4, with regenerated npm lockfile, Next.js proxy migration and Zod prefault compatibility. The isolated upgrade branch passed the high/critical production dependency audit and full browser CI. The combined main commit must pass its own CI.

## Competitive profile automation
All six additional competitive platforms support handle-bound fetch-now and scheduled refresh at /dashboard/sync. AtCoder Problems is an opt-in documented community data source (ATCODER_PROBLEMS_ENABLED=true). For the other platforms configure a licensed or otherwise authorized adapter using CODING_<PLATFORM>_API_URL and optional CODING_<PLATFORM>_API_TOKEN, never an untrusted scrape proxy. The HTTPS endpoint receives GET ?handle=NAME and returns {handle, rating: number|null, solved: number|null, difficulty?: [{label,count}]}. No token is sent to users; redirects are rejected and the JSON response is bounded and validated. Source labels are distinct from ownership verification. Fetch failures preserve previous values. Configure the scheduler to call /api/cron/coding. Demo mode uses only fictional local fixtures. LeetCode/CodeChef/HackerRank/GFG/Code360 live access is not bundled; authorized endpoint credentials are required.

Normal ./run.sh now starts a local refresh scheduler by default, checking due opted-in jobs every five minutes while the development server is running. Set LOCAL_AUTO_REFRESH=false to disable it. The per-account schedule remains daily (failed new adapter jobs retry after one hour); demo mode never calls external sources. Existing scheduled Codeforces/Codewars jobs now also retrieve histories; failed history imports preserve the previous snapshot.

When an authorized endpoint is configured, use Connect and fetch in the Automatic refresh page. Enter the public handle, confirm consent, and choose daily refresh. Existing values for an unchanged handle are preserved on fetch failure. Changing handles creates a fresh empty snapshot and cancels old account metrics.

GitHub public events and aggregate contribution calendar now have independent opt-in daily refresh switches under Automatic refresh. The calendar requires a public-only GitHub API token; removing a calendar also disables its automatic refresh. All updated activity remains in the draft until publication. The scheduler calls /api/cron/activity.

WakaTime now supports optional daily OAuth refresh. Configure WAKATIME_CLIENT_ID, WAKATIME_CLIENT_SECRET and a persistent 64-hex-character WAKATIME_TOKEN_KEY, then explicitly select recurring import on the coding dashboard. Tokens use owner-bound AES-256-GCM; they never enter portfolio snapshots or exports. Disconnect revokes the token and removes language data; if provider revocation fails local scheduling is stopped and the user should revoke the app directly in WakaTime. Account deletion attempts revocation and deletes local credentials even if the provider is unavailable. Do not rotate or lose the encryption key without disconnecting/re-authorizing accounts. The scheduler calls /api/cron/waka. Real OAuth testing remains required.

Integration reliability: failed scheduled refreshes appear in Notifications; WakaTime status is available in Automatic refresh; stale unconfigured adapters no longer block the configured queue. Database tests exercise draft-only fetches, cooldowns, error preservation, encrypted WakaTime refresh and revocation. Configuration preflight validates operator adapter endpoints without exposing secrets.

Sandbox billing reviews: Stripe test refund and dispute webhooks pause premium access, deduplicate events and prevent a reversed intent from granting a late pass. Operator review can expire the entire test pass or preserve its previous expiry. Subscribe to charge.refunded, charge.dispute.created, charge.dispute.closed and the two checkout success events. Only new payments with matching PaymentIntent metadata are supported; legacy sandbox payments must be reconciled manually. Live billing stays disabled; this is not a production refund or accounting ledger.

LeetCode now has its own expiring About Me challenge, verified detailed statistics card and daily refresh. See [LeetCode integration guide](docs/LEETCODE.md) for the authorized browser selector worker, adapter contract, setup and live-selector limitations. Generic unverified automatic LeetCode fetches are retired. The selector fixture and demo do not establish live profile compatibility.

LeetCode integration checks include the identity-only pre-verification gate, exact challenge matching, verified-only stats fetch, no bio persistence, draft isolation and disconnect. Renewal and failed imports are surfaced through the notification system. The browser worker enforces serial requests and a minimal request interval.

## UX regression checks
The public portfolio now has a restrained editorial layout, work-first defaults, compact identity header, consistent contact placement, and expandable technical metrics. Existing custom section ordering is retained. Workspace navigation groups, mobile sign-out, landing and login were simplified. Browser CI checks four portfolio widths, keyboard navigation, reduced-motion settings and WCAG-tagged axe-core rules, and saves screenshot and accessibility JSON artifacts. Automated accessibility tests are not a complete WCAG conformance review.

The first expanded Chromium audit covered 13 route/width/theme combinations with zero page-level horizontal overflow, one main landmark and one H1 in every case. Portfolio (six combinations), landing and login had zero detected WCAG-tagged violations in that run. The dashboard audit identified a low-contrast initials avatar and invalid aria-label attributes on chart cells. The new shared heatmap, semantic daily data table and avatar contrast correction address those findings; the broader regression suite now fails for those violations across all audited pages. See CI for the subsequent result.

### Local environment files
`node scripts/local-env.mjs init` creates `.env` (blank credential template) and `.env.local` (machine-specific config and generated secrets), preserving existing files. Both actual files are ignored by Git; `.env.example` and `.env.local.example` are tracked. Run `./run.sh` normally. Do not force-add populated dotenv files.
### LinkedIn import
Open `/dashboard/sources`, request your own LinkedIn export, extract the archive locally, and select Profile, Positions, Education, Skills and Certifications CSVs. English headers are supported. Only the selected career fields are retained, not raw files, emails, messages or contacts. Preview the imported section, opt into visibility and publish. Imports do not overwrite manually edited career fields. Remove clears the draft, public snapshot and saved versions of the LinkedIn section. This is not an OAuth-verified identity or live synchronization.

### Additional developer imports
Stack Overflow numeric user ID (reputation and badges), npm package (latest release), PyPI package (release metadata), RubyGems gem (release and total downloads), Packagist package (downloads and favorites), Hugging Face public model (downloads and likes). Fixed public API hosts, validated identifiers, bounded responses, explicit visibility and optional daily refresh. These are public data references, not verified ownership. New entries are private. Stack Exchange API key is optional; provider limits apply. Daily jobs are bounded pilot capacity and live provider access must be checked before launch.

The demo includes fictional LinkedIn career records and all six new developer source snapshots. Synthetic metadata does not link to real accounts. The main portfolio uses separate opt-in source sections.

API contract tests use mocked provider responses; the browser suite imports a synthetic CSV and tests draft-only persistence. Live third-party requests are not part of the CI suite.

Additional platforms without implemented API adapters can be linked through Profile → Career & links, including Codeberg, Bitbucket, crates.io, Docker Hub, pub.dev, NuGet, Replit, CodePen, StackBlitz, CodeSandbox, Figma, Dribbble, Behance, YouTube, Bluesky, Devpost, Devfolio, Product Hunt, Railway, Render, Netlify and Cloudflare Pages. Links are not automated imports or proof of ownership.

## Official LinkedIn connection and URL imports
Create a LinkedIn developer application, enable Sign In with LinkedIn using OpenID Connect, and register http://localhost:3000/api/linkedin/callback (use the exact production HTTPS origin when deployed). Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in .env.local. OAuth requests only openid/profile and imports name and approved photo URL into a private draft. Tokens and subject identifiers are not persisted; this is a one-time import, not continuous OAuth sync. Full work history/education/skills require approved broader access or the member's CSV export; LinkedIn prohibits unauthorized scraping. The URL importer detects supported registry and developer profile hosts and delegates to fixed API adapters or the LeetCode proof flow. GitHub uses the authenticated owner's import screen. LinkedIn URLs direct to authorization. Unsupported profiles are never fetched arbitrarily.

## Compact portfolio redesign
Public profiles now use a centered identity, highlights, two featured project cards and collapsible remaining work, four section groups, compact calendars and an on-demand contact form. Groups follow the first visible section in saved order. The demo has three original conceptual showcase illustrations; real projects use uploaded screenshots or a neutral technology tile. Career editor includes a searchable organization picker and local marks for common brands; other catalog logos use allowlisted HTTPS favicons with initials fallback. Unknown domains are not fetched. Favicon requests from browsers can reveal the visitor's IP to those known providers, so use local assets for stronger privacy. Browser tests cover grouped navigation, two-project initial gallery, URL detection and draft-only imports.

The automatic URL router also supports pub.dev and NuGet packages. Dart metadata uses the hosted package API; NuGet uses its service index and an allowlisted search endpoint, validating an exact package ID. GitHub profile URLs matching the authenticated user now trigger the existing public repository importer. These adapters have mocked contract tests; live API compatibility still needs confirmation.

### LinkedIn career OAuth export
An approved LinkedIn Member Data Portability (3rd Party) application enables career export in Dashboard → Sources. Configure LINKEDIN_PORTABILITY_CLIENT_ID and LINKEDIN_PORTABILITY_CLIENT_SECRET, and register APP_URL/api/linkedin/callback. This is distinct from basic OpenID Connect. It imports five career domains, privately, with explicit publication. LinkedIn restricts portability to eligible European and Swiss accounts; official CSV export remains available worldwide. Apply migration 035 and follow docs/DEPLOYMENT.md. No scraping or retained access tokens.

## Public demo portfolio
The normal app exposes a read-only, fictional portfolio at /showcase/demo, linked from the landing and sign-in pages. Visitors can switch among all five templates without login, OAuth or a seeded database. No real account is created, and publishing, contact and recommendation actions are disabled. The editable local demo remains available via ./run.sh --demo and /omkhalane. The public sample is not an actual resume or verified profile.

## Full platform QA
CI inventories every app page and route entry point, compares it to the route matrix, probes anonymous access, missing/private resources, unsupported methods and invalid request bodies in a disposable production-build database, and checks authenticated workspace pages and service endpoints in the isolated demo. The expanded browser pass captures viewport screenshots, layout overflow, landmarks, accessible names and axe findings; functional scenarios cover job and goal CRUD and suspended-candidate privacy. Reports: http-route-matrix.json and full-service-audit.json in demo-browser-screenshots. This is not live third-party integration testing: real OAuth, DNS, billing and AI require separate approved staging credentials. Automated accessibility checks are not a substitute for manual keyboard and assistive technology review.

Resume QA includes creation, private preview, deletion and invalid selection validation. Asset audit records local image/font sizes and enforces budgets of 32 KiB per SVG, 512 KiB total fonts and 768 KiB total visual assets; reports appear alongside screenshots.

### Bundled font performance
IBM Plex Mono uses the complete official IBM Plex WOFF2 webfont (upstream blob `8bdb4c4b3f8fae88cc2e3c9c744952dccf89b15a`, `IBM/plex/packages/plex-mono/fonts/complete/woff2/IBMPlexMono-Regular.woff2`). The existing identical SIL Open Font License is retained. This replaces the larger TTF, preserving full font coverage without subsetting.

## BuildIt Cloudflare deployment
For the cardless Cloudflare release candidate and one-command local deployment, see [docs/CLOUDFLARE.md](docs/CLOUDFLARE.md). Use the actual omkhalane/BuildIt checkout, not the old ScrapeHQ repository. Never commit populated environment files.

For a read-only check of the published site without accessing credentials, run `bash deploy.sh --doctor` from the BuildIt checkout.


