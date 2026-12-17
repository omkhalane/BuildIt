<div align="center">

<img src="public/brand.svg" width="88" height="88" alt="BuildIt logo" />

# BuildIt

**Build more. Show what matters.**

An open-source, GitHub-first developer portfolio and career workspace. Turn your work, coding activity, skills, and career evidence into a portfolio you control.

[Live site](https://getbuildit.pages.dev/) · [Try the fictional demo](https://getbuildit.pages.dev/showcase/demo) · [Report a bug](https://github.com/omkhalane/BuildIt/issues/new/choose) · [Contribute](CONTRIBUTING.md)

[![CI](https://github.com/omkhalane/BuildIt/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/omkhalane/BuildIt/actions/workflows/ci.yml)
[![Cloudflare compatibility](https://github.com/omkhalane/BuildIt/actions/workflows/cloudflare.yml/badge.svg?branch=main)](https://github.com/omkhalane/BuildIt/actions/workflows/cloudflare.yml)
[![Security checks](https://github.com/omkhalane/BuildIt/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/omkhalane/BuildIt/actions/workflows/security.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-violet.svg)](LICENSE)

</div>

![BuildIt open-source developer portfolio builder — illustrated product preview](public/social-card.png)

[Explore portfolio builder features](https://getbuildit.pages.dev/features) · [Watch the illustrated product walkthrough](https://getbuildit.pages.dev/showcase) · [View an interactive example portfolio](https://getbuildit.pages.dev/showcase/demo)

## What you can build

| Area | Capabilities |
| --- | --- |
| Portfolio | Import public GitHub repositories, choose featured projects, write case studies, customize five templates, publish a personal link and share a developer card. |
| Developer identity | Connect supported coding and package platforms; review contributions, activity, ratings and technical evidence. Verified account control is distinct from self-reported data. |
| Career | Organize applications, manage education, experience and credentials, create printable resumes and role-specific variants, and manage inquiries. |
| Events | Explore upcoming contests using the [Eventio calendar API](https://www.event-io.me/calendar), filter events and export calendar files. |
| Control and privacy | Private drafts, explicit publication, optional discovery and indexing, visibility controls, version history, export and account deletion. |

Supported imports and sync capabilities differ by provider, authorization and configuration. See [integration guide](docs/INTEGRATIONS.md), [LeetCode setup](docs/LEETCODE.md), and [service status](https://getbuildit.pages.dev/status). The hosted demo contains clearly marked fictional data. Live billing is disabled; optional AI and provider calls have bounded limits. No promise of unlimited hosting, verified hiring outcomes, or permanent free third-party services is made.

## Quick start

Requirements: Git, Node.js 22+, npm, Docker (PostgreSQL 16). On Linux/macOS or a compatible shell:

```bash
git clone https://github.com/omkhalane/BuildIt.git
cd BuildIt
./run.sh --demo
```

Open **http://localhost:3000**. The editable demo runs in an isolated local database with synthetic records; it does not need external OAuth credentials. Visit `/login` to enter the demo. Stop the app with Ctrl+C. `./run.sh --demo-reset` resets only the isolated demo fixtures.

For a real local account, run `./run.sh` and configure your own GitHub OAuth app:

- Homepage: `http://localhost:3000`
- Callback: `http://localhost:3000/api/auth/callback/github`
- Keep local secrets in ignored `.env.local`. Use [the example environment file](.env.example) for optional integrations.

The launcher reuses its PostgreSQL container/volume, installs locked dependencies, applies pending migrations and starts the app. Existing production databases must never be used by the local demo.

## Architecture

```mermaid
flowchart LR
  U[Developer or visitor] --> P[Cloudflare Pages router]
  P --> W[Private OpenNext Worker]
  W --> H[Hyperdrive]
  H --> DB[(PostgreSQL)]
  W --> G[Authorized / public provider APIs]
  W --> AI[Bounded native Workers AI]
  S[Bounded scheduled refresh] --> W
```

**Stack:** Next.js App Router · React · TypeScript · Auth.js · PostgreSQL · OpenNext/Cloudflare · Vitest · Playwright. The same application runs locally with Docker or under the supported Cloudflare release path. Provider sync is draft-only unless the user explicitly publishes or removes already-public data. Account sessions, provider access, publication holds and storage migrations are independently checked.

| Directory | Purpose |
| --- | --- |
| `app/`, `components/` | Routes, workspace, public portfolios, UI |
| `lib/` | Validation, provider adapters, authorization and domain logic |
| `db/` | Ordered immutable SQL migrations and migration ledger |
| `cloudflare/` | Router, private Worker, policy and scheduler |
| `scripts/` | Local setup, tests, deployment and diagnostics |
| `docs/` | Architecture, integration and operations guides |
| `media/` | Brand and launch assets; not part of the website bundle |

## Development

```bash
npm ci
npm run typecheck
npm test
npm run build
```

The production-build smoke suite requires an isolated CI database; do not point it at a real account database. GitHub Actions performs migration idempotency, backup/restore drills, dependency and static security checks, Worker runtime checks, HTTP route inventory and browser regressions. See [CONTRIBUTING.md](CONTRIBUTING.md) for the full workflow. Tests with synthetic data do not establish live provider authorization or production readiness.

## Deployment

The maintained hosted deployment uses existing Cloudflare Pages, Workers and Hyperdrive resources with PostgreSQL. Never commit populated env files or use the demo database.

- [Cloudflare production guide](docs/CLOUDFLARE.md)
- [Deployment and rollback](docs/DEPLOYMENT.md)
- [Production release checklist](docs/RELEASE.md)
- [Search, metadata and webmaster setup](docs/SEO.md)

From a clean checkout of the **merged main branch**, with GitHub CLI authenticated and an existing permission-restricted production env file:

```bash
bash scripts/deploy-latest.sh
```

The wrapper checks CI, Cloudflare and security workflows on the exact commit, creates a private database backup, deploys from a separate checkout, and verifies the canonical domain. It does not enable paid services or activate compact production media storage. See the deployment guide for prerequisites and recovery.

## Contribute

BuildIt welcomes improvements to accessibility, documentation, tests, provider adapters, performance and features. Start with [open issues](https://github.com/omkhalane/BuildIt/issues), read [contribution guidelines](CONTRIBUTING.md), and follow the [code of conduct](CODE_OF_CONDUCT.md). Use the [security policy](SECURITY.md) for confidential vulnerability reports. [Roadmap](docs/PRODUCTION-ROADMAP.md) · [Support](SUPPORT.md) · [Accessibility](ACCESSIBILITY.md).

## Brand and license

The official product name is **BuildIt**. The domain identifier is `getbuildit.pages.dev`. Download the [launch gallery, social assets and brand guide](media/README.md). All example metrics in the marketing artwork are fictional.

The application source is licensed under the [MIT License](LICENSE). Third-party fonts and marks retain their own licenses; see [NOTICE.md](NOTICE.md). Open-source licensing does not grant permission to impersonate the hosted service or imply official endorsement.

