---
spec_id: DOC-20261219-001
title: "/v3 message jobs, not-callable operations, and the mobile-app guides (passkeys, push)"
status: implemented
created: 2026-12-19
updated: 2026-12-19
author: api-docs
owner: api-docs
last_verified: 2026-12-19
project_type: other
depends_on: [DOC-20261120-001]
related_handoffs:
  - 2026-12-19-api-v1-to-api-docs-passkeys-in-mobile-apps.md
  - 2026-12-19-api-v1-to-api-docs-push-notifications-partner-docs.md
  - 2026-12-19-api-v1-to-api-docs-v3-message-jobs-and-not-callable.md
tags: [api, v3, openapi, generator, mobile-apps, passkeys, push, messages]
feature_branch: feature-v3-message-jobs
changelog: exclude
changelog_version: ""
changelog_date: ""
docs_version: ""
docs_communicated: ""
---

## Goal

Companies now build their own mobile apps on Zooza. Developers of those apps need the whole flow documented:
sending bulk messages (email, SMS, push) is callable on /v3, while the calls an app makes as its signed-in user
(managing passkeys, registering a device for push) are not callable with partner API tokens yet. The owner decided
(2026-12-19) that everything goes live now, with those calls shown as not callable, rather than left undocumented.

## Scope

**In scope**
- Re-pin the api-v1 subset to `d6f01d82c` and publish the six message-job operations (`access.json`).
- Keep operations marked `x-zooza-callable: false` in the generated document, without access, with a visible
  "Not available with API tokens" badge in the reference.
- Guard the marker: the generator, the tool catalogue check and the costs tables.
- Three guide pages under API → Mobile apps: Passkeys in your mobile app, Push notifications, Push troubleshooting.

**Out of scope**
- Vendoring the document into the gateway. The gateway's loader refuses operations without `x-zooza-access` until
  handoff `api-v1-to-zooza-api-gateway-20261219-001` ships.
- A passkey sign-in operation: /v3 has none yet, so that step of the passkeys guide has no link.
- Owner setup steps for push (credentials, test): the help site's (handoff `api-v1-to-help-20261219-001`).

## Approach

- `scripts/generate-api-doc.js`, step 4: an operation with `x-zooza-callable: false` is kept even though it isn't in
  `access.json`. It gets no `x-zooza-access` and no access line, keeps the marker, and gets
  `x-badges: [{ name: "Not available with API tokens" }]` (Scalar renders it at the top right of the operation).
  The step-5 gateway checks skip it.
- Hard failures: a marked operation named in `access.json`; any value of the marker other than `false`; an
  unmarked operation without access (as before).
- `scripts/check-tool-catalogue.js` refuses a tool that points at a marked operation.
- `<OperationCosts />` and the costs table in `llms-full.txt` leave marked operations out. Access and rate limits
  explains the badge.
- Guide pages: content and facts from api-v1's handoffs; contract from the generated document; Apple's and Google's
  documentation linked, each link checked on 2026-12-19.

## Acceptance Criteria

- [x] `npm run api:check` passes; the document has 57 operations, the 15 new ones added and none removed.
- [x] The six message-job operations carry `x-zooza-access` with api-v1's groups and costs.
- [x] The nine passkey and push-device operations carry `x-zooza-callable: false`, no `x-zooza-access`, and the badge.
- [x] Adding a marked operation to `access.json` fails the generator with a message naming it.
- [x] A tool pointing at a marked operation fails `check-tool-catalogue.js`.
- [x] The costs table on Access and rate limits doesn't list the marked operations.
- [x] The three guide pages are in the sidebar, the API overview, the sitemap and `llms-full.txt`.
- [x] `npm run build` passes.
- [ ] The gateway vendors the document after its loader skips marked operations (gateway's side).

## Project Context

- Generated document: `static/zooza_api_v3.json`, from `openapi/` (spec DOC-20261120-001). Never edited by hand.
- api-v1's list of not-callable operations is `Builder::DOCUMENTED_NOT_CALLABLE`; those operations must never be in
  `access.json`.
- Reference deep links for the new tags: `#tag/messages/…`, `#tag/passkeys/…`, `#tag/push-devices/…`.

## Notes

- 2026-12-19: owner decision — everything goes live now; the passkeys page was planned as a draft until a go-live
  signal, and push until after the first partner app worked. Both were brought forward.
- 2026-12-19: Scalar takes about 6 s to render the reference in Chromium with both the old and the new document;
  Firefox is slower. Not a regression of this change.
- Open with api-v1: title (100) and text (1,000) limits for push come from their field notes, not the document;
  the help-site article URL for owner setup; the values of `zooza_type`.
- `changelog: exclude`: this is developer documentation of features whose user-facing announcement belongs to
  the api-v1 / app specs.
