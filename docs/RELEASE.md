# BuildIt release checklist

The supported hosted release path is Cloudflare. Use [deployment](DEPLOYMENT.md) and [Cloudflare operations](CLOUDFLARE.md).

- [ ] Exact merged main commit passed CI, Cloudflare compatibility, and static security workflows.
- [ ] Review provider credentials and confirm existing free-tier account, Workers, Pages, Hyperdrive, Neon and KV resources. No new paid services.
- [ ] Back up production PostgreSQL and verify the dump catalog; rehearse restore in a separate environment. Do not use demo fixtures.
- [ ] Run the guarded `bash scripts/deploy-latest.sh` wrapper (or documented operator release path).
- [ ] Verify expected release header, health, public/demo/guest routes, verification bytes, metadata, share image, robots and sitemap.
- [ ] Confirm Google/Bing ownership and submit sitemap in their authorized dashboards. See [SEO](SEO.md).
- [ ] Test real OAuth consent/callback, publish/unpublish, provider permissions, privacy settings, export/delete and mobile/keyboard flows with approved test accounts.
- [ ] Review policy/retention/support, abuse and quota monitoring, and independent security findings before inviting users.
- [ ] Keep normalized media activation opt-in, payments disabled, and no paid AI fallback. Remove unused backend versions only after the rollback window.
- [ ] Retain previous Pages release and protected database backup for recovery.

A green automated test run is not a live production acceptance test. Never blindly reverse migrations. Restore only using an approved recovery plan.
