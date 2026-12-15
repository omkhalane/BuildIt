# Official integrations and production credential setup

All actual secrets belong in the operator's protected production environment file, never source control or a public browser bundle. The cardless Cloudflare deployment only forwards explicitly allowlisted credentials. Public imports do not require private repository or write scopes.

| Provider | Official documentation / credential registration | Configuration and coverage |
| --- | --- | --- |
| GitHub | [OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps), [REST](https://docs.github.com/en/rest), [GraphQL](https://docs.github.com/en/graphql), [OAuth apps](https://github.com/settings/developers) | AUTH_GITHUB_ID, AUTH_GITHUB_SECRET; callback https://getbuildit.pages.dev/api/auth/callback/github. Reconnect to obtain a new session token. Optional GITHUB_PUBLIC_API_TOKEN for scheduled public metadata. Repository imports, public activity, contribution calendar and aggregate contribution breakdown. No automatic private imports. |
| Codeforces | [API](https://codeforces.com/apiHelp), [API keys](https://codeforces.com/settings/api) | CODEFORCES_API_KEY and CODEFORCES_API_SECRET, optional pair. Signed requests, shared rate admission, public profile and existing coding stats and contests. |
| DEV / Forem | [API](https://developers.forem.com/api), [Settings](https://dev.to/settings/extensions) | Optional DEV_API_KEY. Public profile/articles, not private drafts. |
| Codewars | [API](https://dev.codewars.com/) | No key required. Public profile, rank, honor and challenge statistics. |
| GitLab | [API authentication](https://docs.gitlab.com/api/rest/authentication/), [OAuth](https://docs.gitlab.com/api/oauth2/), [Applications](https://gitlab.com/-/user_settings/applications) | GITLAB_CLIENT_ID and GITLAB_CLIENT_SECRET. Confidential app, read_api scope, redirect https://getbuildit.pages.dev/api/gitlab/callback. One-time verified public project import, PKCE, no retained OAuth token. |
| WakaTime | [API](https://wakatime.com/developers), [Applications](https://wakatime.com/apps) | WAKATIME_CLIENT_ID, WAKATIME_CLIENT_SECRET; callback https://getbuildit.pages.dev/api/wakatime/callback. WAKATIME_TOKEN_KEY (32-byte hex secret) only for opted-in recurring sync. |
| LinkedIn | [Developer portal](https://www.linkedin.com/developers/apps), [OIDC](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2) | LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET; enable Sign In with LinkedIn using OpenID Connect, callback https://getbuildit.pages.dev/api/linkedin/callback. Basic identity only. Portability requires separate approval and is disabled in cardless Cloudflare release. |
| Stack Exchange | [API](https://api.stackexchange.com/docs), [App registration](https://stackapps.com/apps/oauth/register) | Optional STACKEXCHANGE_API_KEY. Public data. |
| npm, PyPI, RubyGems, Packagist, Hugging Face, pub.dev, NuGet, crates.io | [npm](https://api-docs.npmjs.com/), [PyPI](https://docs.pypi.org/api/json/), [RubyGems](https://guides.rubygems.org/rubygems-org-api/), [Packagist](https://packagist.org/apidoc), [Hugging Face](https://huggingface.co/docs/hub/en/api), [pub.dev](https://pub.dev/help/api), [NuGet](https://learn.microsoft.com/en-us/nuget/api/overview), [crates.io](https://crates.io/data-access) | No keys needed for supported public metadata. |
| AtCoder | [AtCoder Problems community API](https://github.com/kenkoooo/AtCoderProblems) | Optional ATCODER_PROBLEMS_ENABLED=true; not an official AtCoder API. |
| LeetCode, CodeChef, HackerRank, GeeksforGeeks, Code360 | Provider-authorized API agreement or documented licensed access | Existing authorized adapter/manual support does not guarantee production API access. Do not use undocumented scraping as an official integration. Cardless production does not currently forward partner adapter secrets. |

## Status

/status measures public site endpoints from the browser and displays scheduled provider samples from /api/status. The Cloudflare scheduler runs /api/cron/status with its existing secret every ten minutes, rotating three provider probes per invocation. Samples expire after 30 days. Unsampled/stale services are unknown, never assumed healthy. This is not an independent uptime monitor: an outage of the entire hosting platform can also affect the status page. Synthetic samples do not prove a specific user's access, private CRUD, AI or billing health.

## Release verification

Review and pass CI on the exact commit, back up production database, apply migrations through the supported deployment script, then test real provider authorization in the live environment. Sign out and back in after deployment to obtain updated GitHub session authorization. Validate import completeness, scheduler operation, account deletion and privacy; do not mark providers verified solely because credentials are configured.
