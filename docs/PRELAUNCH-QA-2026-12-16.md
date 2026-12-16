# BuildIt pre-launch QA remediation — 16 December 2026

This is a code remediation record for the uploaded QA report, not a claim that the live release passed.

| Finding | Implemented change | Verification or remaining work |
| --- | --- | --- |
| BI-01 | Explain invitation-only Talent access; server actions still require recruiter authorization. | Test ordinary, approved recruiter and operator accounts. |
| BI-02 | Hero links to public example. Workspace and public examples explicitly represent separate fictional scenarios. | Verify both links and keyboard navigation. |
| BI-03 | Retain published-evidence requirement for private resume variants, link to Preview & publish, disclose prerequisite on landing. | Test unpublished, published and re-unpublished state. Private draft resume composition remains optional. |
| BI-04 | Distinguish empty directory from no matching filters; provide public example link. | Test empty and populated fixtures. |
| BI-05 | Clarify public imports, approved adapters, basic vs portability OAuth, export and recurring refresh capability. | Full shared provider catalog remains follow-up; validate configured and disabled states using live fixtures. |
| BI-06 | Do not query or show profile-unavailable error before a valid pair is submitted. | Test initial, incomplete, private, unknown and valid pair. |
| BI-07 | Exact DELETE confirmation enables destructive action; server confirmation remains mandatory. | Test populated disposable account, export, session revocation, public links and retention. |
| BI-08 | Unknown licenses use human-readable text; show top eight language shares with full reported denominator. | Verify against repository fixtures; expanded filter catalog is retained. |
| BI-09 | Distinguish sampled zero, missing and reported zero in cross-platform chart and table; label import and latest event dates separately. | Raw event coverage is not available for historical imports, so sampled zeros are conservatively unknown. Exact out-of-sample boundary requires fixture-level evidence. |
| BI-10 | Label hosted address correctly when custom routing disabled. | Verify enabled and disabled deployments. |
| BI-11 | Explain free AI limits and published evidence, link to publication, clarify retry. | Test exhaustion and recovery. |
| BI-12 | Separate core and provider status, summarize degraded providers, distinguish stale and absent measurements. | Verify mixed health and unavailable monitoring. |
| BI-13 | Normalize canonical BuildIt copy, metadata, cards, shell and public credits on audited routes. Domain unchanged. | Check remaining assets, metadata and routes. |
| BI-14 | Appearance owns theme; profile updates preserve current theme on server. | Test preset, undo, save, reload, publication and concurrent edit. |
| BI-15 | Single interactive tab strip; decorative duplicate sidebar controls disabled and hidden from accessibility tree; floating cards removed. | Verify all supported browsers, keyboard, responsive viewports and reduced motion. |
| BI-16 | Direct stage update action preserves other job fields and checks owner. | Test persistence, invalid IDs and cross-owner rejection. |
| BI-17 | Label Overview as Continue setup while incomplete. | Test finish later, resumed and published states. |

## Release gates — not certified
1. Clean-session GitHub OAuth, username claim, imports and onboarding recovery.
2. Dedicated synthetic publication, edit without publishing, explicit update, restore, unpublish and visitor/cache verification.
3. Fresh provider imports, timeout/quota retries and opted-in private-draft scheduler updates.
4. Ordinary, recruiter, campus, operator and visitor role checks with separate accounts.
5. Verified 360/390/768 px and desktop Chrome, Firefox and Safari; keyboard, screen reader, contrast, reduced motion.
6. Disposable populated account export/deletion, stale sessions, linked media, username release and backup retention.
7. Authenticated staging smoke tests, provider degradation, analytics consent, calendar content, media/share cards and performance.

Existing demo browser regression script updated for the public CTA, duplicate controls, comparison initial state and exact deletion confirmation. No new paid services or migrations. Do not treat an open PR or passing fixture tests as production acceptance.
