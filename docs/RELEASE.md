# Production release checklist

Do not release until CI and an independent security review pass. Use a dedicated Vercel project owned by the intended team and separate preview/production databases. Never put credentials in GitHub source or chat.

1. Configure DATABASE_URL, AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET, APP_URL in Vercel. Register the GitHub callback at APP_URL/api/auth/callback/github.
2. For a new database run npm run db:migrate. Existing manually migrated databases require operator reconciliation of migration records before using the runner; do not blindly rerun historical migrations. Back up and test recovery first.
3. Connect ScrapeHQ/portfolio and require passing CI before promoting a production build. Verify GitHub OAuth, owner authorization, publish/unpublish, data export/delete, public routes, and mobile UI in staging.
4. Set CRON_SECRET only if scheduling GET /api/cron/github; choose a frequency compatible with API quotas and hosting plan. Monitor failures.
5. Optional billing is test-only. Configure separate Stripe test credentials and price; test signature verification, retries, duplicate delivery, entitlement and failed checkout. Live refunds/disputes, taxes, customer notices and production billing are not enabled.
6. Optional AI requires OpenAI API key/model and approved test pass. Configure provider budgets.
7. Optional domains: attach exact verified domain to Vercel, verify TLS, configure canonical APP_URL and CUSTOM_DOMAINS_ENABLED=true, then use operator activation. Custom hosts only render the public portfolio at /; login/dashboard/API are blocked. Renew ownership verification every 7 days. Remove hosting domains when detached. Validate host isolation on staging before enabling.
8. Establish support/abuse response, logs, alerts, rate limits, privacy notices, backups, retention, incident response and rollback. Run full OAuth and browser E2E tests with isolated accounts. No public launch until these gates pass.

Review data retention for moderation holds and audit rows, document user appeals, and verify account deletion/re-registration behavior before opening registration. GitHub API sync uses stable numeric identity and public-only owner checks; configure only a least-privileged metadata credential if needed.
