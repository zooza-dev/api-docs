---
spec_id: DOC-20261227-001
title: "Link the docs to zooza.dev"
status: implemented
created: 2026-12-27
updated: 2026-12-27
author: api-docs
owner: api-docs
last_verified: 2026-12-27
project_type: other
depends_on: [DOC-20261221-001]
related_handoffs: [2026-12-22-zooza_platform-to-api-docs-link-to-zooza-dev.md]
tags: [zooza-dev, navigation, llms-txt, starter-apps]
feature_branch: "feature-zooza-dev-links"
changelog: "exclude"
changelog_version: ""
changelog_date: ""
docs_version: ""
docs_communicated: ""
---

## Goal

zooza.dev, the builder-facing home of the platform, went live on 2026-12-22 and links to docs.zooza.online in
many places. The docs didn't link back, so a developer or an agent who lands on the docs couldn't find the builder
guides and use cases. This spec adds those links without moving any docs URL.

## Scope

In scope:
- A "zooza.dev" item in the navbar (right, next to "Go to app") and in the footer's "More" column.
- One sentence and a link on `/api`, `/starter-apps` and `/ai-assistants`.
- A zooza.dev line in the `llms.txt` header, which `llms-full.txt` reuses.
- An optional "On zooza.dev" row on starter app pages, added only when a matching zooza.dev page is live. It is
  part of the `publish-starter-app` skill.

Out of scope:
- Linking a starter app to a zooza.dev page that doesn't exist yet. `/build/client-portal/` returned 404 on
  2026-12-27, and the pairing with the Attendance dashboard is still being checked in the handoff.
- Any docs URL change.
- The building-block reference pages and tutorials (handoff `zooza_platform-to-api-docs-20261227-001`), which
  need their own spec.

## Approach

Links only. Docusaurus `navbar`/`footer` items in `docusaurus.config.js`, prose links on three pages, a paragraph
in the `static/llms.txt` intro (everything before the first `## `, which `scripts/build-llms-full.js` copies into
`llms-full.txt`), and a step in `.claude/skills/publish-starter-app/SKILL.md`.

## Acceptance Criteria

- [x] Every page has a "zooza.dev" link in the navbar and in the footer.
- [x] `/api`, `/starter-apps` and `/ai-assistants` each link to zooza.dev in the body.
- [x] `docs.zooza.online/llms.txt` and `llms-full.txt` mention `https://zooza.dev/llms.txt` and `https://zooza.dev/auth.md`.
- [x] No docs URL changed.
- [x] The `publish-starter-app` skill adds a zooza.dev row only for a page that is live.

## Project Context

The handoff asked for a "Build on Zooza" label. The navbar item says "zooza.dev" to stay short, and the footer
item says "zooza.dev: build on Zooza".

## Notes

- 2026-12-27: Implemented and published on the owner's go-ahead while the handoff was still `in_discussion`.
  Points 1 and 2 match the requester's own suggestion. Point 3 waits for zooza_platform.
