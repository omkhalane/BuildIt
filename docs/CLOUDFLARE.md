# BuildIt: cardless Cloudflare deployment
Canonical public origin: https://getbuildit.pages.dev. Existing resources only; no paid plan, R2, paid model, payment method, or new domain is needed. Stay on Workers Free. The repository has a Node.js path and an experimental OpenNext Workers path. The latter must pass the exact revision's Cloudflare CI before production use. Deploy from the reviewed, current main branch, not the archived infra/cloudflare branch. Worker CPU, provider and database quotas are finite.

## First deployment from the correct repository
Do not reuse a ScrapeHQ/portfolio checkout. Its branches and lockfile differ. Preserve your old directory and saved credentials.
```bash
git clone -b main git@github.com:omkhalane/BuildIt.git ~/BuildIt
cd ~/BuildIt
bash deploy.sh --prepare
# Only after preparation and independent review, and with the intended database backed up:
bash deploy.sh --production
```
The second command reuses ~/.config/getbuildit/production.env. Wrangler interactive login from another directory is sufficient. If it expired, run `npx wrangler@4.173.1 login`. Both modes refuse dirty checkouts, unexpected repository remotes, insecure dotenv permissions, wrong origins, invalid resource IDs and billing credentials. Do not run npm audit fix --force. The build uses the existing lockfile and installs pinned adapter/CLI versions without modifying the checked-in dependency manifest; their transitive resolution is not yet committed as a lockfile.

The required saved file contains DATABASE_URL, AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET, CRON_SECRET, APP_URL and AUTH_URL (the canonical origin), CLOUDFLARE_HYPERDRIVE_ID and CLOUDFLARE_KV_NAMESPACE_ID. Optional existing GitHub public API, LinkedIn basic OAuth, WakaTime and Stack Exchange credentials are used automatically. Administrator ID and AtCoder opt-in become plain Worker vars. The Cloudflare account ID and restricted deployment token are optional for the local CLI. Use the actual values; never paste them in chat, commit them, or execute the env file as a shell script. LinkedIn portability and LeetCode authorized adapter are intentionally off. Workers AI uses a native binding; the REST token is not used. Database URL remains on your workstation for migrations; the runtime uses Hyperdrive (automatic SQL caching should remain disabled). KV is reserved for future safe caching; no user-specific stale cache is enabled.

## What the production script does
1. Validates the local environment, builds and dry-runs the adapter with no application credentials, and packages immutable Next.js assets for Pages.
2. Checks the existing getbuildit Pages project. Uses its production branch if returned by Wrangler, otherwise CLOUDFLARE_PAGES_PRODUCTION_BRANCH or main; if the final domain is not serving the expected release the script fails.
3. Applies additive migrations to the saved Neon database. This is a real production migration; no demo data is inserted. Back up first. Do not run against staging or a local database by mistake.
4. Deploys a private version-named backend Worker with a request-scoped Hyperdrive connection, native AI and KV bindings. Secrets are allowlisted in a temporary owner-only directory outside Git and removed in a finally block. No application secrets are sent to Pages.
5. Deploys a read-only Pages preview that permits only landing, login, public fictional showcase and health reads, discards authentication headers and cookies and checks the expected release. All previews deny actions and private routes. This is a connectivity smoke check against the production binding, not an independent staging environment.
6. Promotes the Pages router to the existing production branch, checks the canonical origin and then installs a single ten-minute scheduler, rotating six bounded existing cron routes (each receives one guaranteed hourly slot; one adjacent route may run when a primary batch is empty). LeetCode stays disabled. Synthetic status probes run twice per hour.
7. Prints success only after canonical health and page checks pass. Existing backend versions remain for rollback; no other Pages project is modified. Existing sessions must sign in again after the session-generation migration. Manual live OAuth, publishing, authorized provider access, free-plan CPU and independent security testing remain required before inviting real users.

Native AI uses Gemma 4 26B A4B IT (the prior Llama model was retired November 20, 2026) and has 2 attempts per user per rolling day and 20 globally per UTC day, bounded published evidence, and no paid fallback. No Stripe checkout is exposed on Cloudflare. Quota exhaustion and provider failures are shown without upgrading. The application does not enforce a full account-wide request/Hyperdrive quota; Cloudflare Free and Neon limits remain the hard ceiling. Keep the account free and never enable automatic billing. Review quota and CPU errors.

## Recovery
If a preparation step fails, no production deployment or database migration has occurred. If the Worker/preview step fails, the prior Pages deployment is not promoted, but an additive database migration and private Worker may already exist. If a production smoke check fails after Pages promotion, use the Pages dashboard's Deployments > previous production deployment > Rollback. Do not roll back database migrations automatically. Keep prior backend Workers until rollback is no longer needed. If only the scheduler fails, Pages may already be live; review its deployment and rerun the command after addressing the reported error.

When the script reports success, open https://getbuildit.pages.dev/login and sign in with your own GitHub account. Verify published/unpublished profile behavior, mobile UI, LinkedIn and WakaTime authorization, deletion and admin access. Do not enable billing.

## Production discoverability and validation
The crawler routes are /robots.txt, /sitemap.xml, /rss.xml and /llms.txt. A portfolio is included only after explicit published indexing opt-in; private, suspended and synthetic profiles are excluded. Public image URLs recheck publication on every request. The sitemap is limited to 2,000 profiles in this free-tier release; introduce sharded sitemaps before exceeding that limit. RSS lists up to 25 recently published, index-enabled profiles. Search engines may retain previously public copies. The operator must review the provisional privacy/terms pages and provide real contact/retention information before general launch. No Search Console registration or off-site backlinks have been performed. Branding uses a cropped, optimized WebP of the supplied violet layered mark and a matching vector favicon and share artwork. The source wordmark is represented by accessible text. New Worker checks cover existing-account views, username availability, published/unpublished media and card responses. These are fixture checks, not live external-provider validation or a full production performance certification.

## Read-only production diagnosis
Run `bash deploy.sh --doctor` to test the canonical public domain without installing packages, accessing the saved secrets, changing the database, or deploying. It reports HTTP status, elapsed wall-clock time and route-level failures for public pages, crawl endpoints, media, protected workspace redirects and guest API authorization. It is not a load test and does not establish Workers CPU usage. Real account actions still need a signed-in browser. The production deployment also runs the public checks and validates the release header before declaring success.

### Resume after Pages promotion
If the deployment uploaded and promoted Pages, but stopped at the final diagnostics or OAuth/scheduler check, use the same clean deployment checkout with the pinned Wrangler already installed and the exact deployed release SHA. After updating to a reviewed version containing the resume fix, run:
```bash
bash deploy.sh --resume "$HOME/.config/getbuildit/production.env" FULL_DEPLOYED_COMMIT_SHA
```
This does not rebuild, migrate, upload or promote the app again. It checks the expected canonical release and rendered page markers, verifies OAuth initiation, deploys the existing scheduler configuration, and runs full read-only diagnostics. It refuses an unknown or non-ancestor release and does not skip genuine error screens. If the canonical release is unhealthy, investigate or roll back Pages rather than force the resume.
