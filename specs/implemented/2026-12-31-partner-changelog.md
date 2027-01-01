---
spec_id: DOC-20261231-002
title: "Partner changelog: one record per change, published as a page and a feed"
status: implemented
created: 2026-12-31
updated: 2027-01-01
author: api-docs
owner: api-docs
last_verified: 2027-01-01
project_type: other
depends_on: [DOC-20261120-001, DOC-20261231-001]
related_handoffs: []
tags: [api, v3, sdk, widgets, changelog, notifications]
feature_branch: feature-partner-changelog
changelog: "exclude"
changelog_version: ""
changelog_date: ""
docs_version: ""
docs_communicated: ""
---

## Goal

Partners can't see what changed in the API. The changes page lists only what they must act on, and nothing lists the rest: 26 operations
were added in December 2026 without a public record. We want every change recorded as part of releasing it, published where partners can
filter and search it, and stored so that notifications and advance notice can be added later without redoing it.

## Scope

**In (phase 1):** the record format, a script that drafts records, a check that nothing is left out, a changelog page with filters and
search, a machine-readable feed, and the history since 2026-11-22. API and SDK changes.

**Designed for, built later under their own specs:** notifications (phase 2), changes announced in advance (phase 3), widgets and other products, and the
audiences and stages of the planned access model.

**Out:** the changelog for Zooza's customers in the app ("changelog v2", API-20260612-001). It has another purpose and other readers, and
stays fully separate (owner, 2026-12-31): no shared tables, entries, subscriptions or emails.

## Approach

### 1. One file per change is the source

`changelog/<year>/<id>.yaml`. The page, the feed and later the emails are all made from these files.

```yaml
id: 2026-12-31-paired-automatically-integer   # permanent: links, and "already notified", depend on it
title: "`paired_automatically` is always a number"
impact: breaking            # breaking | major | minor
type: changed               # added | changed | deprecated | removed | fixed
product: api                # api | sdk-js | widgets | mcp | webhooks | console
api_version: v3             # v3 | v4, only for `api` and `webhooks`
audience: [server]          # server | staff | customer | public
stage: stable               # edge | stable
announced: 2026-12-31
effective: 2026-12-31       # later than `announced` = upcoming; empty = no date yet
operations: [get_inbound_payments, get_inbound_payments_id]
release: v3-doc-2026.12.31-2          # or @zooza/api 0.2.0
summary: It was documented as a string, and the API returned a mix of both.
action: If you compare it with `"1"` or `"0"`, compare it with `1` or `0` instead.
details: /api/changes#paired-automatically-integer   # optional: a page of this site with more
```

- **Impact answers "do I have to care?"**
  - `breaking`: working code can stop working. Needs an `action`. A type that only gets more exact in the API document, while the answers
    stay the same, is `major` (decided 2027-01-01).
  - `major`: something new you'd want to know about, or a call that behaves differently.
  - `minor`: everything else, such as a new optional field or a clearer description.
- **"Upcoming" is not a field.** It follows from the dates, so an entry never has to be moved.
- **Audience and stage exist from the start** with one value each today. They match the four callers and the edge/stable split in the
  access model, which is still a proposal. New values can be added; the meaning of an old one never changes.
- **One entry per thing a partner would recognise, not per difference.** Ten new payment calls are one entry that lists ten operations. Without
  this rule a big release buries its one breaking change. The launch of v4 is one entry plus a migration guide, not hundreds.
- Notes for ourselves, such as the handoff, go in `internal:`. The build never publishes that key.

### 2. How a record is made

Two sources, because neither is enough alone. Tried on all eight tags on 2026-12-31:
- **Comparing the documents** found a breaking change nobody announced (`GET /attendance` returned a list until 2 December, an object
  since). It missed the rename of `make_up` to `replacement` on 15 December.
- **api-v1's re-pin message** explains behaviour that no comparison sees, but only covers what its author thought of.

Steps, during the usual re-pin:
1. `npm run changelog:draft` compares the new document with the last tag and writes draft files, grouped by subject.
2. Claude merges in api-v1's message and writes the partner wording.
3. `npm run changelog:check` fails when a difference that partners can notice is in no entry. An intended omission is listed with a reason.
   It runs in the build, so **an unrecorded change can't be deployed**.
   It compares with a copy of the last released document in `changelog/baseline/`, because the hosting build may not have our git tags.
4. The plan shown by `/deploy prod` lists the entries. Confirming the deploy publishes them; there is no second approval.

SDK releases: the SDK's update workflow already writes a change list. `/deploy` or the release step drafts one `sdk-js` entry from it.

The comparison lives in `zooza-sdk-js` today (`scripts/lib/compare.mjs`) and needs SDK names. It moves here, works by operation id, and
learns to compare enum values. The SDK repo keeps a copy, as it does for `sdk-behaviour.json`.

### 3. What is published

- **`/changelog`**: newest first, with "Upcoming" on top when there is something. Filters for impact, product, audience and stage, and a text
  search. The filters are in the address, so a filtered view can be linked. Works without JavaScript as a plain list.
- **A permanent link per entry**, `/changelog/<id>`.
- **The JSON feed**, with a format version. It is the contract that notifications will read, so it changes only by addition. Split from day one:
  `/changelog.json` has the newest 100 entries and links to one file per year, `/changelog/2026.json`. A reader that was away longer
  than the newest 100 cover follows the links.
- **An Atom feed**, for everyone and for breaking and major changes only. Partners can subscribe to it from day one, before we build anything.
- **`/api/changes` stays** for longer instructions. Its entries keep their links, and the changelog points to them.
- `llms.txt` lists the feed, so AI agents can find out what changed.

### 4. Where it lives

**The records need no database.** One writer, many readers: git holds the records, the site publishes them as `/changelog.json`, and every
service on top reads that feed and keeps its own state.

| Data | Changes | Where |
|---|---|---|
| Records | with a release, reviewed | git in api-docs, published as static files |
| Who wants which messages | when a person changes a setting | a database, phase 2 |
| What was sent to whom | with every message | the same database |
| Which key calls which operation | with every call | near the gateway, if we target by usage |

- The records describe the document and must match it. In git they are changed, checked and rolled back together with it. In a database they
  could be edited apart from the release, and the check that blocks an unrecorded change would have nothing firm to check.
- Static files keep working when the API is down, and need no server or keys.
- **Phase 2 state belongs in api-v1's regional databases** if recipients are Zooza users: the users, keys, companies and email sending are
  there, and personal data stays in its region. A Cloudflare database would need a copy of all that. It fits only if people without a Zooza
  account may subscribe; the Atom feed covers them until then.
- **Size is not a reason for a database.** Measured on 2026-12-31 with texts from our API documents: 1,000 entries are 545 KB (about 110 KB
  compressed), 10,000 are 5.5 MB (about 1.1 MB compressed; real texts repeat less, so expect somewhat more). A search through 10,000 took
  4 ms. The page loads the newest entries first and older years when asked.
- **Move the records to a database only when** someone must publish without a release, entries become private to one partner, or people
  outside the repo write them. The feed stays the same, so its readers wouldn't notice.

### 5. Later: notifications (phase 2, needs a handoff to api-v1)

- api-v1 reads `/changelog.json` in each region and sends what it hasn't sent, recognised by `id`. A docs deploy never sends email by itself,
  and a failed send can be repeated.
- **Default: breaking and major.** Breaking at once, major in a digest, minor never.
- **Who:** people who chose it in the developer console, and by default the owners of companies with an active API key.
- **Better targeting is possible:** an entry lists its operations, and the gateway knows which keys call them. "This affects you" beats a
  general email. To be checked: whether that usage is stored.
- Subscriptions and the record of what was sent are this feature's own, apart from the customer changelog's.
- A webhook can follow once the platform has webhooks.

### 6. Later: announcing in advance (phase 3)

- An entry with a future `effective` date is published as upcoming, and a reminder goes out before the date.
- A changed date is recorded in the entry's history, so partners can see that it moved.
- The notice we promise, for example 90 days for a breaking change on `stable` and none on `edge`, becomes a public policy. The check then
  refuses a breaking change that wasn't announced in time.
- The document can mark what is going away (`deprecated`), and the SDK shows it in the editor.

## Acceptance Criteria

Phase 1:
- [x] A changed document with an unrecorded difference fails the build, and the message names it.
- [x] An enum value that is renamed or removed is reported as breaking. The 15 December document is the test case.
- [x] A `breaking` entry without `action`, a duplicate id, or an unknown value fails the build.
- [x] A published id can't be removed or renamed. (Takes effect for the first 32 entries with the next `v3-doc-*` tag, when the
  baseline records their ids.)
- [x] The page filters by impact, product, API version, audience and stage, searches titles and texts, and keeps the filters in the address.
- [x] The page is usable without JavaScript, by keyboard and on a phone.
- [x] The page and the feed are tried with 5,000 generated entries.
- [x] The JSON feed, its yearly files and both Atom feeds are valid and contain nothing from `internal:`. The wording check covers them.
- [x] Every document tag since 2026-11-22 and every SDK release has its entries, including `GET /attendance` on 2 December.
- [x] Links into `/api/changes` still work.

## Project Context

- Docusaurus with `blog: false`. The page is a React page that reads the entries at build time, like `SdkMethods`.
- The repo is private and the site is public, so only the build output matters for what partners see.
- A changelog needs no translations: the developer docs are in English.

## Notes

**Decided (owner, 2026-12-31):** for partners; publishing is enough for now; notifications, then advance notice, come later, and the design
must allow for them; later also filters by scope, such as public endpoints, private ones and widgets. Confirming the deploy is enough to
publish. A security fix is described by what changed for the caller, not as a security fix.

**Decided (owner, 2027-01-01):** the records are files in git, without a database. The owner reviews the page locally before any deploy.

**Open, none of it blocks phase 1**
1. Phase 2: where its state lives (proposal in section 4, api-v1 has to agree) and who gets emails by default.
2. Phase 3: what notice we promise.
3. Widgets: which releases count, and who writes their entries? Needs `widgets-v1`.

- 2027-01-01: phase 1 is live with 32 entries. Phases 2 (notifications) and 3 (advance notice) get their own specs. Excluded from the
  changelog for customers on purpose: this one is for partners.
