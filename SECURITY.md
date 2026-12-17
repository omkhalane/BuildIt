# Security policy

## Supported versions
The current `main` branch and current hosted release receive best-effort security fixes. Older releases and forks may not contain fixes.

## Report a vulnerability privately

Use [GitHub private vulnerability reporting](https://github.com/omkhalane/BuildIt/security/advisories/new) if enabled. If unavailable, contact the maintainer privately via their [GitHub profile](https://github.com/omkhalane). Do not publish exploit details, secrets, real user records or working attacks in public issues.

Please include the affected version/commit, a minimal reproducible example in an isolated environment, impact, and suggested mitigation. Use fictional accounts and your own local instance. Do not scan, exploit, access user data or test denial-of-service against live production without explicit authorization.

Maintainers will review reports as capacity allows, coordinate remediation and disclosure, and communicate updates when possible. We do not promise a bounty or specific response time.

## Security design

Auth.js sessions, explicit publication, migrations, permission-gated provider access and account deletion are tested in CI. Static scanners, dependency audits and automated tests are not independent certification. Never commit credentials, provider tokens, private data, database dumps or real production environment files.
