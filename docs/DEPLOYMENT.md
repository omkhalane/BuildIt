# Buildit production release guide

The Vercel project named buildit exists, but creation of a project is not a deployment. This guide is for an operator with a real HTTPS domain, a dedicated PostgreSQL database and GitHub OAuth credentials.

## Before deployment
- Run CI on the exact commit. Review dependency audit, browser screenshots and security findings; do not promote failing builds.
- Use an isolated staging database first. Never upload local .env.local, demo data, broad personal GitHub tokens or live Stripe credentials.
- Set DATABASE_URL, AUTH_URL and APP_URL (matching canonical HTTPS origins), AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET and CRON_SECRET directly in the hosting secret manager. Generate independent random 32-byte secrets. Set the GitHub callback to APP_URL/api/auth/callback/github.
- Optional WakaTime OAuth callback: APP_URL/api/wakatime/callback. Configure both credentials. Configure AI key/model only if ready. Stripe remains test-only. Use operator GitHub IDs explicitly.
- Run node scripts/production-env.mjs in the target environment. It reports names of invalid/missing variables, not values.
- Back up the database and run npm ci and npm run db:migrate in a trusted operator environment with the target DATABASE_URL. The migration runner locks and checks migration checksums. Do not put database credentials in build logs.

## Vercel
Import omkhalane/BuildIt into the intended Buildit project; configure environment variables separately for Preview and Production. Set deployment checks and verify preview first. Apply migrations before promoting the tested deployment. vercel.json includes once-daily cron jobs; the endpoints process only small batches (three GitHub accounts, one existing external account with history and up to three additional coding accounts per invocation), so this schedule is suitable for smoke testing, not a large user base. For larger deployments configure a trusted external scheduler or a plan that supports more frequent cron, and enforce provider quotas. Cron requires the CRON_SECRET bearer header. Do not schedule both native and external jobs unnecessarily.

## Container alternative
Build: docker build -t buildit:release .
Migrate using the same reviewed image, with a secure production env file: docker run --rm --env-file /secure/buildit.env buildit:release node scripts/migrate.mjs
Run: docker run -d --name buildit-app --restart unless-stopped --env-file /secure/buildit.env -p 127.0.0.1:3000:3000 buildit:release
Terminate HTTPS at a trusted reverse proxy, forward only canonical host/origin, configure request/time limits and expose no database port. Run node scripts/scheduler.mjs from a trusted scheduler with the production secret environment. The container runs unprivileged. Do not use the local compose.yaml credentials in production.

## Acceptance
- GET /api/health returns 200 only when the required migration is present.
- Verify actual GitHub sign-in, publish/unpublish, public/private access, manual provider imports and challenge proofs using consenting test accounts, WakaTime OAuth/revocation and Stripe test-mode webhooks.
- Confirm domain ownership, attachment and TLS before enabling custom domains. Validate quota behavior and monitoring.
- Configure backups, restore rehearsal, abuse prevention, alerting, and rollback. Never automatically reverse SQL migrations; restore only from a tested backup with an approved recovery plan.

## Remaining external prerequisites
Authorized provider access, issuer verification agreements, real hosting credentials, production security review and commercial billing operations. No live payment or unsupported scraping is enabled.

Additional competitive accounts use /api/cron/coding and operator-supplied authorized adapter URLs. See README for the response contract. Do not provide a generic proxy that scrapes restricted services or accepts user-supplied upstream URLs. Review data licensing, per-provider quotas and privacy before enabling endpoints.

For optional recurring WakaTime authorization, set a persistent random WAKATIME_TOKEN_KEY (64 hex characters) in the secret manager. Back it up separately from PostgreSQL. Never print it or rotate it without disconnecting/re-authorizing users. Test token refresh, revocation and account deletion in staging. The daily cron is a bounded pilot scheduler; increase capacity deliberately.

Optional STACKEXCHANGE_API_KEY improves the public API quota for Stack Overflow data. No npm, PyPI, RubyGems, Packagist or Hugging Face credentials are required for these public metadata imports. Run migration 031 and schedule /api/cron/tech using CRON_SECRET; each invocation processes at most two eligible entries, so production capacity needs deliberate scaling. Source removal deletes corresponding historical snapshots. LinkedIn CSV imports are user-supplied and not independently verified.

## Phase 4 release gate
Apply migration 034 before serving this release. crates.io uses its public registry API with a fixed endpoint, identifying user agent and a shared database request-admission interval; monitor provider limits and use the registry's bulk data dump rather than scaling this importer for bulk ingestion. See https://crates.io/data-access. Review the deployed commit, check /api/health, and verify real OAuth and scheduler configuration in staging. A successful Vercel build alone does not verify database migrations or live sign-in.

## LinkedIn career portability (migration 035)
Apply 035 before deployment. Request the Member Data Portability API (3rd Party) product in the LinkedIn Developer Portal, verify the company page and business, and obtain approval. Set LINKEDIN_PORTABILITY_CLIENT_ID and LINKEDIN_PORTABILITY_CLIENT_SECRET in the hosting secret manager; register APP_URL/api/linkedin/callback as a redirect URI. Basic OAuth can use separate credentials. Portability requests r_dma_portability_3rd_party and reads only PROFILE, POSITIONS, EDUCATION, SKILLS, CERTIFICATIONS via memberSnapshotData (Linkedin-Version 202312). Eligibility is limited to EU/EEA and Switzerland. Verify live consent and responses in staging. No tokens are persisted; reconnect for each import. Review https://learn.microsoft.com/en-us/linkedin/dma/member-data-portability/member-data-portability-3rd-party/ and https://www.linkedin.com/legal/l/portability-api-terms. Removal clears draft, published and version history LinkedIn sections; configure backup deletion handling under your data retention policy.

### Unconfigured preview behavior
The public sample at /showcase/demo is intentionally database-independent. When DATABASE_URL is missing, discovery displays an explicit unavailable state; /api/health remains HTTP 503 and public cards return 503. Sign-in is disabled unless GitHub credentials, AUTH_SECRET and DATABASE_URL are present. The root and workspace error boundaries provide recovery links. This is not a substitute for provisioning and migrating a dedicated database; monitor /api/health and do not promote an unready deployment.
