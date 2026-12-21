---
spec_id: DOC-20261221-001
title: "Starter apps: customer apps published as open source, with a docs page each"
status: implemented
created: 2026-12-21
updated: 2026-12-21
author: api-docs
owner: api-docs
last_verified: 2026-12-21
project_type: other
depends_on: [DOC-20261120-002]
related_handoffs: []
tags: [starter-apps, open-source, examples, v3]
feature_branch: "feature-starter-apps"
changelog: "exclude"
changelog_version: ""
changelog_date: ""
docs_version: ""
docs_communicated: ""
---

## Goal

Zooza customers run real apps built on `/v3`. Publishing them, anonymised and generalised, as open source in
`github.com/zooza-platform` gives developers working code that solves a real problem, not a demo. Each app
gets a docs page that sells it (what it does, screenshots), explains how it is built (which call powers which
feature), says where to take it further, and how to run it. The process repeats for every app, so it is a
skill: `.claude/skills/publish-starter-app/`.

## Scope

**In:**
- A "Starter apps" section: `docs/starter-apps/index.md` (what starter apps are, the two kinds, the list) and
  one page per app. Navbar, footer and sidebar entries.
- The first app: the attendance dashboard (`zooza-platform/attendance-dashboard`), a snapshot of
  `ela-javys-dashboard` at `bdc252e`, anonymised and generalised in its own repo.
- The skill, with a leak scanner (`scan-public.mjs`) and a pseudonymising screenshot script (`screenshots.mjs`).

**Out:**
- Keeping the public repos in step with the source apps. A starter is a snapshot; afterwards only community
  bug fixes (owner, 2026-12-21).
- Demo modes or fake APIs. A Zooza-backed starter needs a real account; an own-backend starter ships seed data
  for its own part only.
- Apps that still use the older API. musicsquad-mobile waits for `/v3/customer/*`.

## Approach

See the skill. In short: gate on `/v3` only → snapshot with `git archive` into a fresh repo → generalise there
(settings for customer values, English, fictional fixtures, no internal wording) → README, LICENSE (MIT),
CONTRIBUTING → typecheck, tests, build, leak scan with a per-app denylist kept outside the repo → a real local
run against a company the owner picks → screenshots with identifying fields rewritten in the browser before
render → docs page → one confirmation → one-commit public repo, tag `v1.0.0`.

## Acceptance Criteria

- [x] `docs/starter-apps/` with an index and the attendance dashboard page; in the navbar, footer and sidebar
- [x] The page covers what it does, how it is built (call per feature with reference links and costs), where
  to take it further, run locally and deploy
- [x] Public repo prepared: no customer identifiers, settings instead of hard-coded values, English, tests pass,
  `scan-public.mjs` clean with the denylist, and the scanner fails on the source repo
- [x] Screenshots from a real local run, pseudonymised, reviewed by eye
- [x] `zooza-platform/attendance-dashboard` public, one commit, tag `v1.0.0`, private vulnerability reporting on
- [x] `npm run build` passes
- [x] Deployed to staging, then production
- [x] Skill `publish-starter-app` written, with both scripts

## Project Context

- Pages follow the docs wording rules (`check-api-wording.js`, `check-terminology.js`): no internals, and
  `replacement` in code.
- Reference deep links use `/api/reference#tag/<tag-slug>/<METHOD>/<path>`.
- Screenshots live in `static/img/starter-apps/<app>/`.

## Notes

- 2026-12-21: owner decisions. A snapshot, not a mirror; English only; no demo mode, real screenshots from a
  company the owner picks, anonymised; repo name `attendance-dashboard`.
- 2026-12-21: the public version drops ela's per-session attendance fallback, because `/v3` publishes
  `GET /attendance` (list) and `GET /attendance/view`.
- 2026-12-21: the `zooza-platform` org has deploy keys disabled, so starters are pushed from a local machine
  once, not by a publish workflow like the `api-example-*` mirrors.
- 2026-12-21: musicsquad-mobile was inspected. Its code is on `feature-app-v1-prototype` (Expo) and calls the
  older API with widget and application keys. It is not publishable until `/v3` has the customer endpoints
  listed in its `docs/api-call-inventory.md`.
- 2026-12-21: published `zooza-platform/attendance-dashboard` (one commit `06b37c9` by Zooza <developer@zooza.online>,
  tag and release `v1.0.0`). Screenshots from the owner's test company, October 2026, every person, class and
  instructor pseudonymised in the browser. The repo also ships `docs/cloudflare-access.md` (the Zero Trust setup),
  added at the owner's request. Its README follows the zooza-mcp-server style and tells the use case generically.
- 2026-12-21: promoted to implemented at the production deploy; changelog exclude (owner).
