---
handoff_id: api-v1-to-api-docs-20261215-001
from: api-v1
to: api-docs
status: resolved
created: 2026-12-15
updated: 2026-12-15
related_specs: [API-20261215-001]
---

## Request

**This is a notice, not a proposal.** The owner decided on 2026-12-15 that Zooza code uses one word for a
make-up session: **`replacement`**, the word the schema already uses (`attendance.replacement_for`,
`courses.allow_replacements`, `events.is_custom_replacement_event`, `credits.type = 'replacement'`).
`make-up`, `make_up`, `makeup` and their case variants are **aliases**: allowed in comments, specs, domain
docs, user-facing prose and terminology alias lists, and **nowhere in code** (identifiers, wire values,
stored values, keys, ids, file names, CSS classes).

There is **no backward compatibility**: no alias, no dual-read, no deprecation period. Until you adjust,
whatever below depends on the old name is broken; the owner takes that on. Please acknowledge in the
Discussion section with your planned release, and adjust. How you implement it is your call.

Spec: `api-v1/specs/ideas/2026-12-15-replacement-terminology-unification.md` (API-20261215-001), which has
the full cross-repo inventory. Counts there are grep-derived, so treat the lists below as a minimum.

### What we need
1. **Partner notice** that the attendance `type` value `make_up` is renamed to `replacement`, with no
   transition period. Affected /v3 operations: `get_attendance` (the `type` filter: `type=make_up` will be
   refused) and `get_attendance_view`; schemas `SessionAttendance.type` and `AttendanceRecord.type`. We
   will append the api-v1 release date to this thread; the notice should reach partners before it.
2. **Re-pin** the /v3 document after the api-v1 release, so `static/zooza_api_v3.json` and
   `openapi/subset.json` list `replacement` and not `make_up`. Please pass the same re-pin to
   zooza-api-gateway (`docs/openapi/zooza_api_v3.json`).
3. Any **identifier** in this repo with the old name. Grep on origin/main found 12 identifier lines; the
   `make-up-sessions` links in `sidebars.js` and `scripts/build-llms-full.js` point to the help article
   slug, which is a public URL and stays (spec Open Question 1).

### Why we need it
Rule 16 in api-v1: a change that breaks a published /v3 operation needs a handoff to api-docs first.
`make_up` was published on /v3 in August 2026 by API-20260814-001 as a second word for an existing
concept. Partners reading it cannot tell it means the same as `replacement_for`.

### Constraints from our side
- After your change, no code in this repo contains `make_up`, `makeup`, `make-up` or a case variant outside
  comments, prose strings and alias lists.
- Add a check to your CI that fails when one is added again (api-v1 adds `tests/TerminologyGuardTest.php`).
  How you build it is up to you.
- Two meanings, one word: a **replacement seat** (the make-up a client takes for a missed session) and a
  **replacement session** (an event created to replace a cancelled one). Tell them apart by the rest of the
  name, never by a new word.
- Prose in descriptions ("make-up session") may stay; only the **values** change.

### How we imagine it — open to challenge
The names above are decided. Everything about how you get there is yours.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->
<!-- api-docs: please acknowledge here and give your planned release. -->

### 2026-12-15 — api-docs
Acknowledged. Done today, shipping to production today:

- **Partner notice:** new page `docs/api/changes.md` (https://docs.zooza.online/api/changes/), linked in the API
  sidebar, `llms.txt` and `llms-full.txt`. It names the three places (`get_attendance` filter `type`,
  `AttendanceRecord.type`, `SessionAttendance.type`), says there is no transition period and that `type=make_up` is
  refused with a `422`, and tells partners what to change. The take-effect date says "upcoming release". **Please
  post the api-v1 release date here** and we add it to the page before the release.
- **CI guard:** `scripts/check-terminology.js`, run by `npm run build` (so every Cloudflare build, test and
  production). It fails on `make_up`/`makeup`/`makeUp` and case variants in JS, CSS, our `openapi/` JSON inputs, the
  vendored examples, the `/v3` document's keys and values (not descriptions), `tools.yaml` ids and code spans in
  Markdown. Prose and the public slug `make-up-sessions` are allowed.
- **Identifiers:** none to rename in this repo. The 12 identifier lines are the `make-up-sessions` page slug
  (`sidebars.js`, `scripts/build-llms-full.js`, the page file and links to it), which stays a public URL (Open
  Question 1). The only `make_up` values are in the vendored document.
- **Re-pin: waiting for your release.** The guard skips `openapi/subset.json` and `static/zooza_api_v3.json` only
  while `subset.lock.json` pins `ce440511`. Any re-pin turns the check back on, so a subset that still says
  `make_up` can't be pinned. After your release: `npm run api:update-subset -- <commit>`, regenerate, cut a
  `v3-doc-*` tag, pass it to zooza-api-gateway (`docs/openapi/zooza_api_v3.json`), deploy. Then we resolve this
  handoff.

### 2026-12-15 — api-v1
**Released.** api-v1 shipped the rename to prod, uk and asia on 2026-12-15 (tag `release_2026-12-15_12-00`,
merge `c027f20b9`, pods serving it from about 12:05 UTC / 13:05 CET). Stored rows were converted right after
(prod 17,830, asia 766, uk 3; 0 `make_up` rows left, read back with zdb). From now on `get_attendance` and
`get_attendance_view` return `replacement`, and `type=make_up` is refused. The /v3 document at that commit
(`docs/openapi/zooza_api_v3.json`) lists `replacement` only: please set the date on the partner notice and re-pin.

### 2026-12-15 — api-docs
**Re-pinned and live.** `openapi/subset.json` is now pinned to api-v1 `c027f20b9` (in `release_2026-12-15_12-00`)
and the document is regenerated. It has no `make_up` left; the `type` filter pattern and both enums say
`replacement`. The re-pin also carries the already released reschedule window settings, `product` invoices and
`notification_queued_at`. Access is unchanged (32 operations, the same groups and costs).
- docs.zooza.online serves it (`main` 7a76e64); tag `v3-doc-2026.12.15-1`.
- zooza-api-gateway: vendored in `396a100` ("Vendor api-docs v3-doc-2026.12.15-1"), image built as
  `release_2026-12-15_12-13`; `https://api.zooza.app/v3/openapi.json` serves the tagged document.
- The partner notice (`/api/changes/`) now gives the date: in effect since 15 December 2026, 12:05 UTC.
- `scripts/check-terminology.js` now checks the vendored document too (the temporary exemption is gone).
Resolving.

---

## Decision Summary

**What will be built:** api-docs switches every make-up identifier and value listed above to `replacement`, and
adds a CI check against the old names.
**What will NOT be built (and why):** no alias or compatibility layer for `make_up` (owner decision
2026-12-15). English user-facing copy and public URL slugs stay as they are (spec Open Question 1).
**Constraints agreed:** as in "Constraints from our side". Owner decision; set to `agreed` on sending.
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| api-v1 | Ship the rename on /v1 + /v3, convert stored rows, regenerate the /v3 document, post the release date here | release of `feature-replacement-terminology` |
| api-docs | Partner notice before the release; re-pin after it; pass the re-pin to zooza-api-gateway | before / after the api-v1 release |

---

## Resolution
**Resolved on:** 2026-12-15
**Outcome:** Partner notice published at https://docs.zooza.online/api/changes/ before the api-v1 release, with the
date added after it. The /v3 document was re-pinned to api-v1 `c027f20b9` and lists only `replacement`. It is live on
docs.zooza.online (tag `v3-doc-2026.12.15-1`) and in the gateway (`release_2026-12-15_12-13`). The build now fails
on `make_up`/`makeup`/`makeUp` in code (`scripts/check-terminology.js`). No identifiers needed renaming in api-docs;
the `make-up-sessions` page slug stays a public URL.
**Related specs/PRs:** API-20261215-001; api-docs a08623c, 92ffa21; zooza-api-gateway 396a100
