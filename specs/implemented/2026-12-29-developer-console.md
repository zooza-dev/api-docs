---
spec_id: DOC-20261229-001
title: "Start builders at the developer console"
status: implemented
created: 2026-12-29
updated: 2026-12-29
author: api-docs
owner: api-docs
last_verified: 2026-12-29
project_type: other
depends_on: [DOC-20261227-001]
related_handoffs: [2026-12-28-zooza_platform-to-api-docs-developer-console.md]
tags: [developer-console, quickstart, api-keys, llms-txt]
feature_branch: "feature-developer-console"
changelog: "include"
changelog_version: ""
changelog_date: ""
docs_version: ""
docs_communicated: ""
---

## Goal

On 2026-12-28 Zooza opened two entry points for builders: the sign-up at https://developer-signup.zooza.online and
the developer console at https://developers.zooza.app. zooza.dev now sends every "Start building" to the sign-up and
"Sign in" to the console. "Developers" in zooza.app redirects to the console. The docs still send people to
"Developers → API keys in the Zooza app" and never mention the console, so a builder (or an agent reading `llms.txt`)
gets a different story here than on zooza.dev. The docs should start a builder at the same place.

## Scope

In scope (handoff `zooza_platform-to-api-docs-20261228-001`, Decision Summary):
- The quick start, `/api` and `api/getting-started` start at the sign-up (new to Zooza) or the developer console
  (already on Zooza). The quick start's widget step points to the console's Widgets area for the key and embed code.
- Every "Developers → … in the Zooza app" reference points to the developer console, with no Zooza app fallback:
  API keys, Mobile apps, the home page, `llms.txt` (and so `llms-full.txt`).
- `ai-assistants` points to the console's MCP connector area.
- A new "Developer console" page: one section and one cropped screenshot per area (Overview, API keys, Widgets,
  Mobile apps, MCP connector), each linking to the docs page that covers it.

Out of scope:
- API-level prices, level names or the level table (pricing v3 is open).
- Test mode and webhooks as available features (they stay "coming").
- Rate-limit facts from the console. The limit is the company's, shared by all its keys, as the `/v3` document says.
- Widget settings: Publish in the Zooza app stays the place for colours, texts and form fields.

## Approach

- Wording: "developer console" in lowercase in running text, linked to https://developers.zooza.app. The sign-up is
  https://developer-signup.zooza.online. The owner rule stays: only a company owner creates or changes API keys and
  mobile apps; other roles can sign in but can't.
- A sign-up creates a new company with the builder as owner, on the Free API level, with no data. The quick start
  says so, because its API prerequisites need at least one programme.
- New page `docs/developer-console.md`, in the sidebar right after the quick start.
- Screenshots in `static/img/developer-console/`, cropped from Michal's 2026-12-28 captures
  (`zooza_platform/ingest_source/28_12_2026/`) to the content area. Removed: the signed-in name (top right), the owner
  e-mail in the first-call example, the API levels table with prices, the widget key in the embed snippets.

## Acceptance Criteria

- [x] `grep -rn "Developers →\|Developers >" docs static/llms.txt src` finds no reference to the Zooza app path.
- [x] Quick start, `/api` and `api/getting-started` name developer-signup.zooza.online and developers.zooza.app as
      step 1, and keep the owner rule.
- [x] `/developer-console` exists, in the sidebar after the quick start, with five sections and five screenshots.
- [x] No screenshot shows a person's name, an e-mail, a key, a price, or an API level name.
- [x] `llms.txt` and the generated `llms-full.txt` point to the sign-up and the console.
- [x] `npm run build` passes (wording, terminology, tool catalogue checks).
- [x] An agent finds the console from every agent entry point: `llms.txt` (Getting Started entry), `llms-full.txt`
      (the page is included, with absolute screenshot and page URLs) and `agent-setup.md` (what to tell a developer
      with no key yet).

## Project Context

Pages touched: `quickstart`, `concepts`, `api/index`, `api/getting-started`, `api/keys`, `api/mobile-apps/passkeys`,
`api/mobile-apps/push-notifications`, `examples/index`, `starter-apps/index`, `starter-apps/attendance-dashboard`,
`ai-assistants`, `src/pages/index.js`, `static/llms.txt`, `sidebars.js`, new `developer-console`.

## Notes

- 2026-12-29: the console's API keys page says each key has its own rate limit. Michal confirmed the limit is the
  company's; zooza_platform fixes the console wording (handoff responsibilities). The docs don't change.
- 2026-12-29: besides the "Developers →" paths, the builder sign-up links (`signup.zooza.online`) on the home page,
  `starter-apps`, `examples` and `llms.txt` now point to developer-signup.zooza.online, matching zooza.dev.
- 2026-12-29: screenshots cropped from Michal's 2026-12-28 captures. API keys shows only the "Your API keys" card: the
  intro card says "Each key has its own access and rate limit", which is wrong (see above), and the API level row
  ("Free") is cut out. Widgets has the widget name, which contains the key, blurred.
- 2026-12-29: `npm run build` passes. Its broken-anchor warnings are the existing Scalar `/api/reference#tag/...`
  links (the anchors exist only client-side), not from this change.
- 2026-12-29: for agents (Michal: "an agent on the docs must find the steps and the screenshots"), `llms-full.txt`
  now includes `developer-console.md`, and `build-llms-full.js` turns every relative page link and `/img/` path into
  an absolute https://docs.zooza.online URL, for all pages, not only this one. `agent-setup.md` tells an agent what
  to say to a developer with no key yet.
