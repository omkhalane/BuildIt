# Buildit competitor review — December 2026

Scope: representative direct developer portfolio and competitive programming platforms, based on public product pages. Features and pricing may change. No claim of exhaustive market coverage or verified revenue.

| Product | Evidence | Buildit direction |
|---|---|---|
| Codolio | https://codolio.com/help-center/article/how-to-connect-verify-your-coding-platforms | Verified coding profiles, transparent stats, developer share card |
| Peerlist | https://peerlist.io/individuals and https://blog.peerlist.io/p/introducing-verified-work-experience | Separate account control and professional credential verification |
| Getfolio | https://getfolio.dev/ | GitHub sync, themes, analytics, writing |
| Diffr | https://www.diffr.app/ | Fast onboarding, theme selection |
| Forkfolio | https://forkfolio.dev/ | Self-updating hosted portfolios |
| Portlio | https://theportlio.com/ | Automated repo presentation |
| Fueler | https://www.fueler.io/use-case/developer | Evidence-based case studies |
| DevFolio | https://devfolioapp.cloud/ | Open-source portfolio, resume |
| Checkmarked | https://checkmarked.dev/ | Evidence-backed project claims |
| CodEyes | https://codeyes.in/ | Competitive coding profiles and contest history |

## Implemented in this batch
- GitHub OAuth identity; Codeforces first-name, Codewars name, GitLab public status and DEV bio challenges with time-limited ownership badges.
- Profile avatar choices and light/dark/system workspace preferences.
- Codeforces rating history, rated contest count and bounded recent accepted-problem count.
- Published, escaped SVG developer share card at /{username}/card.

## Next priorities
1. Verify each live provider with consenting test accounts; inspect field limits and error responses. Ownership is not legal identity or employment. Codewars uses handle only, so renewal is shorter.
2. Additional official or authorized platform connections, including LeetCode, CodeChef and AtCoder where permitted. Keep unsupported providers link-only.
3. Per-provider scheduled refresh, durable IDs, reconnect and revalidation, richer historical graphs and platform-specific metrics. Avoid adding duplicate solves across sites into a misleading lifetime score.
4. Verified employment/education via authorized verification channels, project contribution evidence, richer project case studies and screenshots.
5. Customizable share cards, portfolio template gallery, opt-in verified discovery filters and privacy controls. Do not rank engineering skill using a single composite score.
6. Real browser and provider end-to-end verification, contrast/accessibility review and production security testing before launch.

Official API references: https://codeforces.com/apiHelp/methods, https://codeforces.com/apiHelp/objects, https://dev.codewars.com/, https://docs.gitlab.com/api/users/, https://developers.forem.com/api/v0.

## Competitive expansion implementation
Activity dashboard, recent public event heatmap, optional official GraphQL contribution calendar, sampled Codeforces streaks/difficulty, upcoming Codeforces calendar, WakaTime public SVG embeds, project screenshots and case studies, profile milestones, recipient-approved testimonials, campus membership attestations, and opt-in verified Codeforces campus rankings. LeetCode, CodeChef and AtCoder remain link-only pending authorized access; independent employment/degree verification requires a credible verification partner. Sources: https://docs.github.com/en/rest/activity/events, https://docs.github.com/en/graphql/reference/users, https://wakatime.com/developers, https://codeforces.com/apiHelp/methods.
