# BuildIt deployment

Use the [Cloudflare guide](CLOUDFLARE.md) for the maintained production deployment at https://getbuildit.pages.dev/. The Node.js app remains self-hostable; alternative platforms are not the canonical hosted release.

## Guarded production deployment

Install Node.js 22+, npm, Git, GitHub CLI, `pg_dump`, `pg_restore`, and `flock` (Linux). Sign in via `gh auth login` and configure the already-created Cloudflare resources using your private saved environment file:

```bash
chmod 600 "$HOME/.config/getbuildit/production.env"
bash scripts/deploy-latest.sh
```

The default environment path is shown above; optionally supply a different absolute file path as the first argument. The wrapper obtains the exact current main commit, waits for the three push workflows (CI, Cloudflare compatibility and Independent static security checks), creates a separate checkout, makes a PostgreSQL custom-format backup with restricted permissions and checks its catalog, and runs the existing deployment script with the saved environment. It refuses a moved main branch before deployment, failed checks, noncanonical origin, local database, missing tools or an insecure env file. No database wipe, production media conversion, paid service activation or automatic reverse migration occurs.

The archive is kept in `~/.config/getbuildit/backups/` (directory mode 700). Keep it private, test restore into an isolated environment, and apply your retention policy.

## Self-host / local

`./run.sh` starts the Node application with Docker PostgreSQL and local OAuth. `./run.sh --demo` uses a separate local fixture database. Set up your own OAuth callback, HTTPS origin, secret manager, database, provider permissions, and scheduler if self-hosting outside Cloudflare. Do not deploy the local environment or use production credentials in CI.

For containerized Node deployment, build `docker build -t buildit:release .`, use a secure external environment file, run `node scripts/migrate.mjs` in the reviewed image against a dedicated backed-up database, and serve behind HTTPS. Configure your own trusted scheduler once; do not schedule duplicates. Provider setup: [INTEGRATIONS.md](INTEGRATIONS.md), [LEETCODE.md](LEETCODE.md). Verify custom domains before activation; no live payment configuration is approved.

## Diagnostics and rollback

```bash
bash deploy.sh --doctor
```

If preparation fails, no migration/deployment was performed. If a later step fails, inspect which migrations, private Worker, Pages promotion or scheduler action occurred. Roll back Pages using the previous production deployment in Cloudflare; retain compatible prior backend versions. Do not automatically reverse database migrations. If Pages is healthy and only final diagnostics/OAuth/scheduler failed, see the exact release `--resume` procedure in [CLOUDFLARE.md](CLOUDFLARE.md).

Complete the [release checklist](RELEASE.md) and [SEO verification](SEO.md) after deployment.
