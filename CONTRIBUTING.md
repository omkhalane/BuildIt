# Contributing to BuildIt

Thanks for helping make developer portfolios more useful, accessible and trustworthy.

## Get started

1. Read the [code of conduct](CODE_OF_CONDUCT.md) and [roadmap](docs/PRODUCTION-ROADMAP.md).
2. Check existing issues and pull requests. Open an issue before starting a large architecture, schema, authentication or integration change.
3. Fork the repository, clone your fork, and create a branch from current `main`.
4. Start with `./run.sh --demo` for a credential-free fictional workspace or `./run.sh` for your own local OAuth app. Never use a production database.
5. Make a focused change. Add tests for behavior and regressions, document configuration changes, and keep existing accessibility and data/consent guarantees.

## Help ship a coming-soon feature

The normal hosted workspace intentionally pauses the unfinished prototypes. Start with the isolated local demo (`./run.sh --demo`) to explore their existing implementations without real user data or provider credentials.

| Feature area | Implementation |
| --- | --- |
| Resume variants, job tracker and AI writing | [Resumes](app/dashboard/resumes), [Jobs](app/dashboard/jobs), [AI](app/dashboard/ai) |
| Credential evidence, recommendations and contact | [Credentials](app/dashboard/credentials), [Testimonials](app/dashboard/testimonials), [Inbox](app/dashboard/inbox) |
| Coding leaderboards, comparison and goals | [Leaderboard](app/dashboard/leaderboard), [Comparison](app/dashboard/compare), [Goals](app/dashboard/goals) |
| Campus, placements and talent | [Campus](app/dashboard/campus), [Placements](app/dashboard/campus/placements), [Talent](app/dashboard/talent) |
| Custom domains and account plans | [Domains](app/dashboard/domains), [Billing](app/dashboard/billing) |

Before proposing live availability, document the failure modes, validate permissions and consent, test the complete workflow with isolated fixtures, and include accessibility, error-state and regression coverage. Discuss release readiness in an [issue](https://github.com/omkhalane/BuildIt/issues/new/choose); do not remove the availability gate just to expose a prototype. The feature registry lives in [workspace-release.ts](lib/workspace-release.ts).

## Checks

```bash
npm ci
npm run typecheck
npm test
npm run build
node --test scripts/production-smoke.test.mjs cloudflare/config.test.mjs cloudflare/policy.test.mjs
```

For HTTP/database/browser tests, use the disposable PostgreSQL services and fixture steps in [CI](.github/workflows/ci.yml). The Cloudflare workflow builds a fixture release and runs the Worker locally. Do not test real provider credentials in CI or share user data, tokens, private URLs, dumps, or screenshots of personal information.

## Engineering standards

- Keep provider requests to documented, authorized sources; bounded requests, no arbitrary proxies and no credentials in logs.
- Never bypass account ownership, indexing consent, draft/public separation or deletion requirements.
- Add new migrations with the next unused ordinal; do not edit or rename applied migrations. Update the manifest and test fresh and repeat execution.
- Keep public assets optimized and marketing files under `media/`; consider reduced motion, keyboard interaction, screen readers and responsive layouts.
- Add a route to the HTTP route inventory and authorization tests when introducing a route.
- Keep copy accurate and identify BuildIt with the exact official spelling.
- Use the existing TypeScript and test conventions. Avoid unrelated churn, generated files and new paid dependencies.

## Submit a pull request

Open a PR against `main`. Describe the problem and fix, testing, privacy/security consequences, migration or deployment notes, and screenshots where useful. Use the PR template. Wait for all required CI, Cloudflare and security checks and address review feedback. Small, independently testable PRs are preferred. By contributing code, you agree to license your contribution under the repository's MIT license; only submit work you have rights to contribute.

Security issues: [report privately](SECURITY.md), not through public issues.
