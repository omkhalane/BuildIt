# Profile QA hardening

This PR addresses the December 18 review of the authenticated profile workspace. It deliberately avoids touching or resetting existing portfolios.

## Changes
- Focused profile saves return structured success/conflict/error results rather than redirecting on failure. Pending changes remain client-side until a confirmed transaction. Section fingerprints are compared inside the existing row-locked transaction, so unrelated section edits can coexist while stale edits to the same section return a conflict.
- Existing section arrays are preserved, with local stable row identities, contextual create actions, keyboard-accessible reorder controls, duplicate warnings and field-error focus. Discard restores the last confirmed baseline.
- Searchable, no-paid-API pickers for profile role, location, skill, organization and other suggested fields. Free custom values and existing imported/legacy values are supported.
- All fourteen additional sections now use explicit field configurations, with structured optional score, maximum, status, identifier, jurisdiction, ongoing and permission fields. Legacy fields remain editable when populated; no destructive migration. Language proficiency is a controlled selection while retaining legacy options.
- Unavailable contact inquiries are explanatory rather than a checked disabled toggle. Credentials have no-expiry controls. Avatar title image no longer appears as a portrait choice; existing saved avatar is preserved.
- Related skill chips, aggregate media budget feedback, draft save status, collapsed optional sidebar sections, project import disclosure, unpublished preview indicator and responsive/accessibility CSS.

## Verification and remaining scope
Run `npm run typecheck`, `npm test`, and the isolated demo workflow in CI. New unit coverage checks section fingerprint ordering, unrelated edits, validation, duplicate warnings, and legacy compatibility. The isolated browser script exercises stale-tab conflict retention and reversible Courses CRUD.

Full browser validation depends on the existing isolated demo PostgreSQL environment. It includes Chromium, Firefox, WebKit and axe checks. The new targeted browser cases have not been run against a real user account. Do not exercise failure injection, publish/unpublish or imports against production data.

Remaining deeper engineering: persistent entry IDs and field-level merge UI rather than conflict rejection; fully typed per-section storage migration rather than backwards-compatible optional fields; comprehensive geographic/organization catalogs; private detail-page parity and per-project mutation conflict/retry handling; full browser failure injection and responsive screenshots for all sections. Browser history protection uses the Navigation API where cancellation is supported and standard link/beforeunload elsewhere.
