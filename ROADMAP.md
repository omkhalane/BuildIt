# BuildIt development roadmap (historical implementation log)

The active prioritized plan is [Production roadmap](docs/PRODUCTION-ROADMAP.md).

Status reflects committed source, not verified runtime.
- [ ] Foundation: scaffold, SQL migrations and unit tests implemented; install, typecheck, database migration, unit/integration and production build checks passed on earlier commits; latest CI remains required.
- [ ] Identity: GitHub OAuth and atomic username claim implemented; live OAuth verification pending.
- [ ] GitHub: manual paginated public import, cooldown, project visibility and override preservation implemented; optional authenticated scheduled draft refresh endpoint implemented; stable GitHub identity validation and conservative public-source removal on refresh implemented; scheduler configuration and rate-limit scaling pending.
- [ ] Portfolio: snapshot publishing, unpublishing, preview, public metadata and printable resume implemented; E2E verification pending.
- [ ] Workspace: profile, project CRUD, career sections, links, three themes, inbox, data export/deletion implemented; live appearance editor and 20-version history implemented; advanced blocks and visual polish pending.
- [ ] Additional API integrations: Codeforces, DEV, GitLab and Codewars public imports implemented; ownership verification, provider expansion and scheduled sync pending.
- [ ] Career tools: private application tracker implemented; opt-in AI biography suggestions implemented behind test pass; AI case-study and role-specific summary suggestions and private ATS-oriented resume variants implemented; provider/runtime testing pending.
- [ ] Monetization: test-only Stripe checkout, webhook idempotency and 90-day entitlement implemented; live billing and refunds/disputes pending; custom-domain requests and DNS verification implemented, optional host-isolated root routing implemented; actual hosting attachment/TLS and staging verification pending; opt-in daily aggregate analytics implemented.
- [ ] Campus pilot provisioning, invitations and consenting student directory implemented; opt-in public discovery implemented; operator-approved recruiter pilot search and shortlists implemented; recruiter billing, institutional billing, SSO and placement workflows pending.
- [ ] Release: dependency lock committed; security audit, full OAuth/browser E2E tests; CI and compiled-server HTTP smoke tests configured; moderation hardening, production infrastructure and deployment.

No milestone complete until verified. No private data automatically published. Preserve manual overrides, use supported APIs, enforce tenant ownership, prevent abuse, and validate demand before recruiter marketplace.

- [ ] Ownership verification: GitHub OAuth plus four provider public-field challenges, expiring badges, provider identity binding and revocation implemented; live provider tests and expansion pending.
- [ ] Competitive profiles: Codeforces contest/rating history, recent submission sample, Codewars stats, profile avatars, share card and workspace themes implemented; authorized additional providers and advanced historical analytics pending.

- [ ] Competitive expansion: public GitHub activity, Codeforces sampled difficulty/streaks and calendar, WakaTime public chart, project gallery and case studies, campus opt-in leaderboard, staff membership attestations and authenticated testimonials implemented; CI/live verification pending. Full contribution calendar, OAuth WakaTime and independently verified education/employment pending.

- [ ] Annual GitHub contribution calendar (public-only token and user consent), derived achievements, social proof tests implemented; verify CI and real provider calls. No undocumented LeetCode/CodeChef/AtCoder scraper or independent employment/degree verification shipped.

- [ ] WakaTime one-time OAuth and manual competitive provider cards implemented; live app credentials and external provider verification pending. Employer/degree verification remains partner-dependent.

## Remaining product batch
- Implemented: five appearance presets, drag reordering and undo, device preview, coding goals, live action notifications, developer comparison, vector milestone badges, identity-bound scheduled summary refresh, Codewars sampled completion history and aligned Codeforces/Codewars activity, additional manual profiles, private credential evidence review.
- Release gates: verify latest CI/browser results; conduct live OAuth and integration tests; configure real scheduler, production infrastructure and security review; negotiate authorized data access for LeetCode, CodeChef, HackerRank, GeeksforGeeks, Code360 and AtCoder; integrate credible employment/education verification issuer. Manual claims and reviewed evidence are not verified qualifications.

- Release hardening: bounded request bodies, suspension-aware public access, security headers, migration readiness endpoint and regression checks added.

- Deployment preparation: production preflight, Dockerfile, Vercel daily cron and operator runbook added. Actual production deployment requires the target credentials and release approval.

- Campus placement pilot and mobile analytics refinement implemented; institutional billing and enterprise SSO remain separate. Dependency upgrade branch passed audit/build/browser tests; combined release requires final CI.

- Additional competitive platform automation: six configurable adapters, handle-bound preferences, fetch-now, source labels, daily cron and local scheduler implemented. AtCoder Problems uses documented opt-in community API; other services require authorized normalized API endpoints. Full live provider access and ownership proof expansion remain external gates.

- Optional recurring WakaTime OAuth: owner-bound encrypted credentials, explicit consent, daily refresh and revocation implemented. Integration failure notifications and isolated persistence tests added. Real credentials and staging verification remain gates.

- Sandbox refund/dispute review holds, idempotent intent grants and operator resolution added. Live billing, legacy reconciliation, tax/accounting, partial refund allocation and institutional subscription contracts remain production gates.

## Phase 4 implementation
- Central private GitHub field-review queue: acknowledge curated values or accept current upstream values with stale-edit checks; new upstream differences reopen review. Published snapshots omit review metadata.
- crates.io package metadata import, URL detection, visibility controls and scheduled refresh using the existing registry workflow; migration 034 and provider request admission added. Live provider access must still be verified.
- Deployment guide now targets omkhalane/BuildIt. Manual accessibility review, live provider permissions and production migration remain release gates.

- Original illustrative project-cover motifs for interface, terminal, data and network projects replace the repetitive placeholder lines; real uploaded screenshots remain preferred. Browser scenarios exercise keep/import decisions and Rust registry URL imports in the isolated demo.

- LinkedIn OAuth career portability: distinct third-party scope and configuration, bounded member snapshots for five career categories, private review, account-scoped state and deletion. Live approved credentials and regional eligibility testing remain external release gates.

## UX hardening
- Onboarding no longer offers a bypass around unsaved project selections; return-to-setup action remains available when navigating through the workspace.
- Draft preview has a proper page heading, publication action and the same filtered content as public snapshots. Project, profile and career saves provide contextual feedback; manual project deletion requires confirmation.
- Public portfolio section navigation supports browser history, control associations, consistent list layouts and no duplicate contribution calendar. Workspace navigation adds direct preview access and restores focus on mobile Escape.
- Added browser checks for setup, preview, keyboard and history navigation. Manual visual inspection and full accessibility conformance remain release gates.

- Public read-only demo route linked from normal application, with five templates, fictional-data labeling and no production authentication changes. Browser audit includes mobile and desktop demo routes.

## Product completion batch
- Independent portfolio typography, spacing, background patterns and hero alignment; tablet preview and redo; stored enum values only, no arbitrary CSS.
- Featured-project prioritization survives repository refresh and historical restore. Hidden projects never appear in the public gallery.
- Workspace command palette (Ctrl/Cmd+K), keyboard navigation and private application pipeline view.
- Owner-scoped connection overview with actual import status, recorded dates and refresh preferences.
- Automated coverage added; verify this exact revision before merging. External provider permissions, staging configuration, independent security and manual accessibility review remain release gates. Advanced product expansion remains incremental.

## Expanded product completion batch
- Private 7/30/90-day portfolio and resume analytics reports with zero-filled daily series, accessible table and CSV export; counts remain approximate.
- Atomic per-project batch GitHub conflict review; stale snapshots reject the entire operation. GitHub REST and contribution GraphQL responses are bounded and fixed-host REST requests are enforced.
- Three single-column resume print designs with backwards-compatible configuration.
- Directory skill, location, organization and template filters; bounded pagination and published-only filtering. Hidden skills remain excluded.
- New unit and browser scenarios require successful CI on the exact final head. Live integrations, full manual accessibility/security audits, infrastructure, additional product features and commercial launch are not completed by this batch.

## Coding intelligence and accessibility batch
- Calendar-aligned Codeforces, Codewars and LeetCode daily activity with selectable 7/30/60/90-day windows and platform filters; daily tables distinguish missing observations from zero.
- Separate verified LeetCode solved-problem rankings, restricted to opted-in public snapshots and matching unexpired ownership evidence. Developer comparison also checks current proof.
- Explicit accessible builder and resume controls and coherent theme transitions. Regression coverage includes verified/expired ranking fixtures, with cleanup in isolated demo database.
- Latest CI remains the release gate; screenshot uploads are diagnostic and GitHub storage quota is an external constraint.

## BuildIt Cloudflare release candidate
- Canonical getbuildit.pages.dev, private versioned backend, Hyperdrive request isolation, static Next assets, same-origin Pages forwarding, restricted preview and scheduled imports.
- Local deployment automation using existing user credentials with strict resource checks and no paid fallback. Native free AI with anonymous shared budget migration 036. LinkedIn portability and LeetCode automatic import unavailable at launch; KV cache binding reserved until privacy-safe design is verified.
- Cloudflare compatibility CI, live account verification, manual OAuth and security review remain release gates.
