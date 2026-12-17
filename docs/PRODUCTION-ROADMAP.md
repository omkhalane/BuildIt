# BuildIt: production-first architecture
Baseline main 2448b33b1a8368ebc3061592346c9d67d537eb99; provider research checked 2026-12-15. Not runtime certification.
Product BuildIt; canonical domain getbuildit.pages.dev. Keep Next.js/React/TypeScript, Auth.js, Neon PostgreSQL, Hyperdrive and existing Pages route. Static exclusions already exist. Service bindings under Standard pricing do not add request fees; profile combined CPU. No paid plan/card, R2 activation, or secret collection.

```mermaid
flowchart TD
 U[Users and visitors] --> P[Pages static assets and router]
 P --> W[OpenNext Worker]
 W --> A[Auth and ownership]
 W --> S[Public read model]
 A --> M[Portfolio and career modules]
 S --> D[(Postgres via Hyperdrive)]
 M --> D
 H[Signed events or manual refresh] --> Q[Durable due jobs]
 C[Bounded cron] --> Q
 Q --> I[Provider adapters and rate admission]
 I --> D
```
## Confirmed gaps
GitHub cron selects 4/hour (96 attempts/day), other provider route 1/hour (24/day). Six rotating routes, duplicated orchestration. Draft/published JSONB plus 20 full versions and base64 screenshots can exhaust storage. Public reads resolve proofs and social data; session generation checks must retain deletion revocation. Notification aggregate on layout. 28 nav entries. This batch reduces synthetic monitoring from 432 to 144 samples/day and fixes retired Llama model using documented Gemma chat response; live AI testing pending.

## Execution gates, in order
0. Measure: docs/capacity-audit.sql read-only, 7-day Workers requests/CPU, Hyperdrive statements, Neon storage/compute/egress, API quotas and queue lag. No production data in CI.
1. Stabilize: CI typecheck/migrations twice/unit/browser/OpenNext smoke; real OAuth, public import, edit, publish, unpublish, export, account deletion; cross-account denial and provider failure UX. Fix before feature expansion. Brand BuildIt everywhere, preserve domain.
2. Simplify: six developer areas Overview, Portfolio, Activity, Career, Connections, Settings; campus/recruiter/billing separately role-gated. Preserve routes/data until parity tests. Core login/portfolio/resume/activity first; no fake statistics.
3. Performance: compact public read projection, request-local read dedup only, reduce layout aggregate queries, measure CPU p95 <8ms and SQL/egress by route. Keep publication revocation authoritative; no KV for authorization. Do not remove session checks from mutations.
4. Storage: benchmark small/typical/large synthetic accounts. Separate deduplicated media by owner/hash; bounded version history, normalized facts as justified. Additive migration/backfill, consent and deletion tests, rollback and backup before cleanup. D1 is optional public read-model candidate, not immediate migration.
5. Sync: durable due-job table owner/generation/provider/identity/priority/due/lease/attempt/idempotency. SKIP LOCKED, bounded concurrency, provider-wide admission, Retry-After/jitter, manual precedence, dormant pause, stale writes rejected after disconnect/deletion. GitHub App signed webhook delivery dedup and reconciliation; least permissions. Optional Queues, retain scheduling in Postgres.
6. Load: 100/1k/10k synthetic accounts and realistic read/write/sync workloads; measure p50/p95/error/storage/CPU/SQL. 30% headroom, degrade AI/background first. Backup/restore drill. No capacity guarantee until measured or at hard quota. Upgrades only revenue-funded and explicitly approved.

## Integration admission
GitHub OAuth identity, public-only repos, optional GitHub App webhooks/conditional GET. GitLab one-time authorized import. Codeforces official 1 request/2s; shared admission and batched profile lookup where possible. Codewars bounded public API. WakaTime aggregate-only opt-in OAuth, encrypted recurring token, revoke on disconnect. DEV/Stack Exchange documented public API. npm/PyPI/RubyGems/Packagist/Hugging Face/pub.dev/NuGet/crates.io package-level public metadata and attribution, no full mirror. LinkedIn OIDC basic identity; portability separately approved. AtCoder optional community API with provenance. LeetCode/CodeChef/HackerRank/GFG/Code360 manual or authorized only. Each integration requires real authorized smoke, fixture, failure/429 test, freshness/provenance, stable identity, disconnect/delete test.

## Free constraints
Workers Free 100k requests/day, 10ms HTTP CPU; true static bypass unlimited. Hyperdrive 100k statements/day. Neon 1GB/project, 100 CU-hours/month, 5GB egress, 5-min idle suspension; 0.25 CU * 400h = 100 CUh. KV eventual consistency and limited writes. D1 5GB account storage plus row quotas; migration not justified until measured. Queues Free 24h retention. Turnstile abuse prevention, browser print/compression. Workers AI 20 global/2 user attempts/day, no paid fallback; verify model availability and usage. Do not enable billing.

Sources:
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/platform/pricing/#service-bindings
- https://developers.cloudflare.com/pages/functions/routing/
- https://developers.cloudflare.com/hyperdrive/platform/pricing/
- https://developers.cloudflare.com/kv/concepts/how-kv-works/
- https://developers.cloudflare.com/queues/platform/limits/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://neon.com/docs/introduction/plans
- https://opennext.js.org/cloudflare
- https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/rate-limits-for-github-apps
- https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks
- https://codeforces.com/apiHelp
- https://wakatime.com/developers
- https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2
- https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/
- https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/
- https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
- Existing docs/INTEGRATIONS.md has individual provider sources.

Definition of done: authorized real data, failure states, permissions, deletion, CI evidence and quota cost verified at exact revision. Route existence is not completion.

## Follow-up implementation
Six core navigation groups and membership/recruiter-aware pilot links; route-level authorization remains authoritative. Notification counts are computed on the dedicated page rather than the layout (no live header badge). Public social proof uses one bounded SQL statement and checks persistent publication holds. Refresh copy no longer promises daily completion. Storage and provider orchestration remain pending.

Publication now skips identical consecutive history snapshots and avoids rewriting unchanged public JSON. Existing history is retained; storage reclamation/media normalization still require measured migration. Account deletion is centralized in Settings, with a link from Profile; browser tests follow this path.

GitHub event-only signed webhook now coalesces opted-in personal account refresh intents into existing durable state; periodic reconciliation still runs, and no installation tokens or private repository payloads are retained. External GitHub App setup and real delivery remain pending. Fixed pre-claim account deletion availability and claimed-profile Settings link after browser regression.

Storage admission: new avatar/screenshot changes share a 512,000-byte encoded budget; legacy over-budget users may keep or reduce existing media, and no old images are removed. History restoration retains legacy media. Full content-addressed media migration remains gated by real storage measurements and rollback design. Scheduler preserves six guaranteed slots/hour, offers one adjacent provider batch only if the primary returns zero attempts, and keeps existing rate/cooldown controls. SQL capacity benchmark runs in CI on temporary tables at 100/1,000/10,000 synthetic accounts (10 projects, 3 snapshots, no media); this is not a Cloudflare concurrency or production load test.

CI gate: webhook route added to the exhaustive HTTP route inventory and unconfigured smoke checks, with signed/forged/oversize request regression coverage.

Migration 047 adds owner-scoped SHA-256 deduplicated media for NEW history versions, exact SQL hydration for restore/export and cleanup after retention. Draft/published snapshots stay inline for compatibility; legacy snapshots are not rewritten. Rollback to pre-047 code requires the operator-only history-media-rollback.sql with writes paused and a verified backup. Full draft/public normalization remains a separate measured migration.

Migration 045 consolidates authorization, execution leases, error responses and aggregate counters for all scheduled adapters. The five-minute leases recover after interruption; stale completion cannot release another run. Account-specific scheduling state remains in existing provider tables; the scheduler does not claim a centralized per-account queue. CI adds a logical PostgreSQL backup/restore drill using only its test service and verifies migration checksums, image hydration and cascading deletion. Production backups still require encrypted storage, retention controls and a restore rehearsal with an isolated target.

HTTP capacity gate now exercises real Next.js portfolio SSR against 100, 1,000 and 10,000 synthetic accounts, 60 requests per stage in batches of 20, private draft isolation and immediate unpublish visibility. It reports local latency and throughput and removes all fixtures. This is not a 10,000-concurrent-user Cloudflare test; do not stress production without a budget, controlled traffic and monitoring.

Migration 046 adds daily UTC scheduled batch caps (288 refresh, 48 monitoring, 100 manual GitHub App imports) with atomic admission and bounded retention. These are application work limits, not measured Cloudflare/Neon usage. Optional GitHub App metadata import now uses RS256 app authentication and restricted installation tokens, validates personal installation ownership, and non-destructively merges selected public repositories. OAuth login and authoritative public reconciliation remain separate. No credentials are stored in the repo. Live setup pending.

Migration 047 adds coarse UTC-day session activity (no clickstream). Private recurring imports slow to weekly after 30 days without valid session use; published GitHub reconciliation and signed events retain their former eligibility. Manual imports and existing provider backoffs remain. A local read-only launch audit validates exact schema checksums, account/session counts, storage and daily work. An explicit fingerprint-bound empty reset clears only synthetic status samples and expired leases, never security holds or quota counters. No production reset was executed.

Migration 048 centralizes per-account due eligibility in one SQL view consumed by all seven provider adapters. The authenticated plan endpoint exposes only adapter names, no account data; existing claim locks and identity checks remain authoritative. The Cloudflare scheduler consolidates six hourly slots into two wake-up windows, checks eligibility before dispatch, and retains two monitoring batches/hour. On an idle app this reduces scheduled wake-up windows from 144 to 48/day, with actual Neon compute savings to be measured after deployment. Historical webhook and budget maintenance moves to monitoring so inactive adapters do not block retention.

Migration 052 adds content-addressed avatar/screenshot storage across draft, published and historical versions with owner-scoped reference validation, media-aware reads, retention and rollback expansion. The migration itself leaves inline mode enabled for the existing live reader; deployment activates compact mode only after verifying the new release. CI activates it on isolated databases, and a query inventory gate catches accidental raw full snapshot reads. Explore cards use authorized media URLs instead of transferring Base64 data for all results; the image route fetches only the requested published image, applies visibility/suspension checks and preserves immediate no-store behavior. Actual production activation still requires a verified deployment.

Independent automated scanning: added separate no-token CI workflow using Gitleaks (redacted source and Git history) and Semgrep Community Edition (high-severity OWASP/TypeScript rules, telemetry disabled). It supplements dependency audit and authorization regressions, not a human penetration test. Review and resolve findings before release; do not suppress real secrets. The API Worker no longer contains a second dormant scheduled handler; the dedicated scheduler is the sole cron owner.

Static security scan identified missing explicit AES-GCM authentication tag length on vault decryption. The vault now requires 12-byte canonical nonces and 16-byte canonical tags, passes authTagLength explicitly on encryption/decryption and tests shortened-tag rejection; existing correctly generated records remain readable. Secret scan emits only rule, path, line, commit and fingerprint metadata (never detected values), and scans current source and reachable history even if one finds issues.


Reconciliation note: existing GitHub App OAuth and permission-gated LeetCode are retained. Migrations 046–052 are the new additive candidates; live compact storage must not be enabled automatically.
