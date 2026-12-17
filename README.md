<div align="center">
  <a href="https://getbuildit.pages.dev/">
    <img src="public/brand.svg" alt="BuildIt logo" width="88" height="88" />
  </a>

  <h1>BuildIt</h1>

  <p><strong>Build more. Show what matters.</strong></p>

  <p>Open-source developer portfolio builder and career workspace.<br />
  Turn your GitHub projects, coding activity, skills, and experience into one personal website you control.</p>

  <p>
    <a href="https://getbuildit.pages.dev/"><strong>Get started</strong></a>
    · <a href="https://getbuildit.pages.dev/showcase/demo">Example portfolio</a>
    · <a href="https://getbuildit.pages.dev/showcase">Watch demo</a>
    · <a href="#quick-start">Run locally</a>
    · <a href="CONTRIBUTING.md">Contribute</a>
    · <a href="https://github.com/omkhalane/BuildIt"><strong>Star on GitHub</strong></a>
  </p>

  [![GitHub stars](https://img.shields.io/github/stars/omkhalane/BuildIt?style=flat&logo=github&label=Stars&color=7046F5)](https://github.com/omkhalane/BuildIt/stargazers)
  [![MIT License](https://img.shields.io/badge/license-MIT-7046F5)](LICENSE)
  [![CI](https://github.com/omkhalane/BuildIt/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/omkhalane/BuildIt/actions/workflows/ci.yml)
  [![Cloudflare compatibility](https://github.com/omkhalane/BuildIt/actions/workflows/cloudflare.yml/badge.svg?branch=main)](https://github.com/omkhalane/BuildIt/actions/workflows/cloudflare.yml)
  [![Security checks](https://github.com/omkhalane/BuildIt/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/omkhalane/BuildIt/actions/workflows/security.yml)
</div>

[![BuildIt illustrated developer portfolio and workspace preview](public/social-card.png)](https://getbuildit.pages.dev/)

## Why BuildIt?

Developer work is scattered across repositories, coding platforms, package registries, resumes and technical communities. BuildIt brings it together in a portfolio you can update without rebuilding a website.

BuildIt is built for students, software engineers, competitive programmers, open-source contributors and independent builders who want to:

- **Show the work, not just the résumé.** Highlight real projects, case studies, skills, publications and technical activity.
- **Build a personal website without starting from scratch.** Choose a portfolio template, customize the design, preview it on different devices and publish a shareable link.
- **Keep career organization in one workspace.** Review coding progress and upcoming contests. Application tracking, resume variants and learning goals are planned.
- **Own the experience.** Keep drafts private, choose what becomes public, export your information, or run your own instance.

## Explore the product

<table>
  <tr>
    <td width="50%">
      <a href="https://getbuildit.pages.dev/showcase/demo"><img src="public/media/buildit-portfolio.webp" alt="Illustrated developer portfolio with project cards and coding activity" width="480" /></a>
      <h3>Developer portfolio</h3>
      <p>Projects, skills, experience, credentials and a public profile, presented as a personal website.</p>
      <a href="https://getbuildit.pages.dev/showcase/demo">Explore the example portfolio →</a>
    </td>
    <td width="50%">
      <a href="https://getbuildit.pages.dev/features"><img src="public/media/buildit-workspace.webp" alt="Illustrated private developer workspace with activity charts and project stats" width="480" /></a>
      <h3>Developer workspace</h3>
      <p>Review projects and coding activity, manage sources and prepare your next publication. Career tools are planned.</p>
      <a href="https://getbuildit.pages.dev/features">Explore the features →</a>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <a href="https://getbuildit.pages.dev/showcase"><img src="public/media/buildit-visual-builder.webp" alt="Illustrated visual editor with portfolio template and accent controls" width="480" /></a>
      <h3>Visual portfolio builder</h3>
      <p>Change the template, accent, layout, typography, section order and visibility. Preview the result before publishing.</p>
      <a href="https://getbuildit.pages.dev/showcase">Watch the illustrated walkthrough →</a>
    </td>
  </tr>
</table>

> The artwork and example portfolio use fictional identities and metrics. The public example does not connect real accounts, and the hosted site's enabled services depend on its deployment configuration.

### Five portfolio templates

[Studio](https://getbuildit.pages.dev/showcase/demo?template=studio) · [Midnight](https://getbuildit.pages.dev/showcase/demo?template=midnight) · [Terminal](https://getbuildit.pages.dev/showcase/demo?template=terminal) · [Career](https://getbuildit.pages.dev/showcase/demo?template=career) · [Maker](https://getbuildit.pages.dev/showcase/demo?template=maker)

Each template combines the same portfolio content with a different visual composition. Create your own profile at `getbuildit.pages.dev/<username>` and choose the appearance that best suits your work.

## Features

| | |
| --- | --- |
| **GitHub-first portfolio** | Import public repositories, select featured work, add project screenshots and case studies, and manage repository metadata. |
| **Coding insights** | Explore supported activity calendars, contribution counts, problem-solving progress, ratings, rankings and language or topic breakdowns. |
| **Developer identity** | Bring public account and package metadata together with clear distinctions between verified account control, public imports and self-reported information. |
| **Visual customization** | Five templates, colors, typography, density, backgrounds, section ordering, visibility and responsive previews. |
| **Career workspace** | Manage profile experience, education and certifications, and share a printable profile resume. Advanced career tools are coming soon. |
| **Contests and events** | Discover upcoming programming events through the [Eventio calendar](https://www.event-io.me/calendar), filter by platform, and export calendar files. |
| **Share and discover** | Publish your developer website, share a profile card, opt into discovery and search indexing, and manage your publication history. |
| **Privacy and control** | Private drafts, deliberate publication, source removal, visibility settings, data export, account deletion and self-hosting. |

### Coming soon — contribute to the roadmap

The hosted workspace prioritizes the core portfolio, publishing, coding imports, contest calendar, and privacy controls. The following prototypes are **not available in the live workspace** yet:

| Area | Planned features |
| --- | --- |
| Career | Resume builder, job tracker, AI writing, credential evidence, testimonials, and inbox |
| Activity | Leaderboard, developer comparison, and coding goals |
| Campus and talent | Campus community, campus leaderboard, placements, and recruiter talent pilot |
| Account | Custom domains and paid account plans |

Each planned page links to [CONTRIBUTING.md](CONTRIBUTING.md), its implementation and GitHub issues. Contributors can exercise existing prototypes using the isolated local demo. Live availability requires validation and an explicit release; the private moderation console is not part of the user workspace.

## Integrations

BuildIt supports several import methods: public APIs, authorized OAuth, offline exports and manual entries. These do not all provide the same level of access or verification.

| Category | Providers and coverage |
| --- | --- |
| **Code hosting** | GitHub — public repositories and activity with authorized sign-in; GitLab — supported public metadata and optional verified project import. |
| **Competitive programming** | Codeforces and Codewars public metadata; AtCoder and optional AtCoder Problems community analytics. |
| **Additional coding platforms** | LeetCode, CodeChef, HackerRank, GeeksforGeeks and Code360 — manual or provider-authorized methods; LeetCode also supports offline exports. Live API access is not guaranteed. |
| **Career and activity** | LinkedIn — basic identity via supported OIDC and selected profile/career CSV imports; WakaTime — authorized coding activity; DEV — public articles. |
| **Technical Q&A** | Stack Overflow / Stack Exchange public data. |
| **Packages and models** | npm, PyPI, RubyGems, Packagist, Hugging Face, pub.dev, NuGet and crates.io public metadata. |
| **Events** | Eventio public upcoming-contest feed. |

Read the [integration and credential guide](docs/INTEGRATIONS.md) for supported data, permissions, configuration and limitations. [LeetCode setup](docs/LEETCODE.md) documents the permission-gated workflow separately.

**Account identification is not identity certification.** A verified connection demonstrates account control where supported; fictional, manually entered or imported metrics are not independently verified hiring credentials. Some providers require approval or credentials and may limit access or availability.

## Quick start

### Option 1 — Try BuildIt online

Visit [getbuildit.pages.dev](https://getbuildit.pages.dev/), explore the [fictional demo](https://getbuildit.pages.dev/showcase/demo), or sign in with GitHub to begin your own portfolio.

### Option 2 — Run the local demo

Clone the repository and launch a fully isolated fictional workspace. External OAuth credentials are not required for this mode.

**Requirements:** Git, Node.js 22+, npm, Docker and Docker Compose, and a compatible Bash shell.

```bash
git clone https://github.com/omkhalane/BuildIt.git
cd BuildIt
./run.sh --demo
```

Open **http://localhost:3000**, visit `/login`, and choose the local demo sign-in option.

The launcher installs locked dependencies, prepares the isolated PostgreSQL demo database, applies migrations, and starts Next.js. Stop with Ctrl+C. To reset the fictional fixtures:

```bash
./run.sh --demo-reset
```

The local demo never requires a production database. Do not point it at an existing account database.

### Option 3 — Run a real local instance

```bash
./run.sh
```

Create a [GitHub OAuth application](https://github.com/settings/applications/new) with:

| Setting | Value |
| --- | --- |
| Homepage URL | `http://localhost:3000` |
| Authorization callback URL | `http://localhost:3000/api/auth/callback/github` |

Enter the OAuth credentials when prompted. The launcher creates or reuses local PostgreSQL storage and saves local configuration in ignored `.env.local`.

Use [the environment reference](.env.example) and [integration guide](docs/INTEGRATIONS.md) to configure optional services. Never commit populated environment files or share provider tokens.

## Technology

| Layer | Technology |
| --- | --- |
| Application | Next.js App Router, React, TypeScript |
| Data | PostgreSQL, Drizzle, Zod |
| Authentication | Auth.js, provider-scoped OAuth where supported |
| Deployment | OpenNext, Cloudflare Pages, Workers, Hyperdrive |
| Testing | Vitest, Playwright, axe-core, GitHub Actions |

```mermaid
flowchart LR
    U[Developer or visitor] --> R[Cloudflare Pages router]
    R --> W[Private OpenNext Worker]
    W --> H[Hyperdrive]
    H --> DB[(PostgreSQL)]
    W --> P[Public and authorized provider APIs]
    C[Bounded scheduled refresh] --> W
```

Locally, Next.js runs on the host and PostgreSQL runs in Docker. On the maintained Cloudflare deployment, the Pages router forwards application requests to the Worker, which connects to PostgreSQL via Hyperdrive. Optional native Workers AI is bounded and not required by the core portfolio workflow.

Provider refreshes are draft-only unless the user deliberately publishes or removes existing public information. Public visibility, account access and storage migrations are enforced independently.

<details>
<summary><strong>Repository structure</strong></summary>

| Directory | Purpose |
| --- | --- |
| `app/` | Next.js routes, public profiles, APIs and dashboard |
| `components/` | UI, portfolio templates and reusable views |
| `lib/` | Domain logic, validation, integrations and access control |
| `db/` | Ordered SQL migrations and migration ledger |
| `cloudflare/` | Pages router, Worker runtime, policy and scheduler |
| `scripts/` | Local setup, tests, deployment and diagnostics |
| `docs/` | Operations, integrations, release and roadmap documentation |
| `public/` | Runtime assets and optimized product media |
| `media/` | Repository-only brand and launch assets |

</details>

## Development and testing

Start the isolated demo before making changes to application flows.

```bash
npm ci
npm run typecheck
npm test
npm run build
```

The database-backed integration tests and production HTTP smoke suite require a disposable database configured as shown in [CI](.github/workflows/ci.yml). Never run them against a production account database.

CI checks include migration idempotency, backups and restoration, dependency and static security checks, production-build smoke tests, isolated Cloudflare compatibility, automated browser and accessibility regressions. Review the exact commit's checks before merging.

## Self-hosting and deployment

The maintained hosted deployment uses existing Cloudflare Pages, Workers and Hyperdrive resources with PostgreSQL. Local operation requires no paid BuildIt subscription; external providers and hosting plans have their own terms, quotas and costs.

| Guide | Description |
| --- | --- |
| [Cloudflare production](docs/CLOUDFLARE.md) | Required resources, environment settings and deployment topology |
| [Deployment and rollback](docs/DEPLOYMENT.md) | Production rollout, backups and recovery |
| [Release checklist](docs/RELEASE.md) | Verification and release gates |
| [Search and metadata](docs/SEO.md) | Sitemap, metadata and webmaster verification |
| [Production roadmap](docs/PRODUCTION-ROADMAP.md) | Architecture priorities and outstanding work |

For operators following the maintained release path, use a clean checkout of merged `main`, authenticate GitHub CLI and prepare the protected production environment file described in the deployment guide.

```bash
bash scripts/deploy-latest.sh
```

The wrapper verifies checks for the exact commit, backs up the database, deploys from a separate checkout and checks the canonical domain. It does not activate paid services or compact production media storage. The hosted release's live billing is disabled. A successful local or synthetic CI test is not a guarantee that live providers or all production services are available.

## Contributing

BuildIt is open source. Whether you are a first-time contributor or an experienced maintainer, meaningful improvements are welcome.

Good places to contribute:

- Improve responsive layouts, keyboard navigation, accessibility or documentation.
- Add regression tests, strengthen provider adapters or improve error handling.
- Fix bugs, optimize performance, or propose a well-scoped product improvement.

1. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).
2. Find an [open issue](https://github.com/omkhalane/BuildIt/issues), or discuss a proposed change before starting substantial work.
3. Fork the repository, make changes in a focused branch, and test in the isolated local demo.
4. Open a pull request with the problem, proposed fix, tests and screenshots where relevant.

| Get involved | |
| --- | --- |
| Bug reports and ideas | [Open an issue](https://github.com/omkhalane/BuildIt/issues/new/choose) |
| Project direction | [Roadmap](docs/PRODUCTION-ROADMAP.md) |
| Usage and support | [Support guide](SUPPORT.md) · [Hosted service status](https://getbuildit.pages.dev/status) |
| Accessibility | [Accessibility guidance](ACCESSIBILITY.md) |
| Security vulnerabilities | [Private reporting policy](SECURITY.md) |
| Give BuildIt a star | [Star the repository on GitHub](https://github.com/omkhalane/BuildIt) |

## License and brand

BuildIt is released under the [MIT License](LICENSE). The official product name is **BuildIt**; `getbuildit.pages.dev` is the canonical hosted domain. Third-party fonts and provider marks retain their respective terms; see [NOTICE.md](NOTICE.md). The source license does not grant permission to impersonate the official service.

Find the logo, social artwork, launch gallery and video in the [brand and media kit](media/README.md).

---

<div align="center">
  <strong>Build more. Show what matters.</strong>
  <p><a href="https://getbuildit.pages.dev/">Try BuildIt</a> · <a href="https://github.com/omkhalane/BuildIt">Star on GitHub</a> · <a href="CONTRIBUTING.md">Contribute</a></p>
</div>
