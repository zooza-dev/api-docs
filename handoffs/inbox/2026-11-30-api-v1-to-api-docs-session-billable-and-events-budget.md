---
handoff_id: api-v1-to-api-docs-20261130-001
from: api-v1
to: api-docs
status: agreed
created: 2026-11-30
updated: 2026-11-30
related_specs: [API-20261130-001]
---

## Request

### What we need

The partner documentation has to follow three changes to how sessions are charged, and partners have to
hear about them before they ship.

1. **Behaviour — sessions are billable by default.** `post_events` (and `put_events` where it creates) will
   treat an omitted `billable` as `true`. Today it is `false`. An explicit `false` still means "this session
   is not charged for".
2. **Behaviour — `billable` means the same on every class.** Today the flag only counts when the class or
   its programme has a billable-session number set; otherwise every session counts. After the change a
   session is charged for when `billable` is `true`, always. The sentence "when no session of a class is
   marked, all of them count as billable" in `Session` and `CalendarSession` goes away. Existing sessions
   are migrated on our side so that current prices do not change.
3. **Rename, done additively — `billable_events` becomes `events_budget`.** On `Class` and `Programme`
   (`post_schedules`, `put_schedules_id`, `put_courses_id`) the number stops affecting any price and becomes
   a session budget: how many sessions the class is planned to deliver. `events_budget` is added next to
   `billable_events`; the old name stays accepted and returned, marked deprecated, and is hidden later. The
   list filters `under_billable` / `over_billable` get `under_budget` / `over_budget` the same way, and they
   compare the budget with sessions held, whatever their `billable` flag.

### Why we need it

The number doubled as a hidden pricing switch: a class with a number and no flagged session calculated a
price of 0. Integrations hit the same trap as our own operators. A partner that creates sessions without
`billable` gets a different result after the change (billable instead of not), and a partner that reads
`billable_events` as "sessions the class is priced for" would be reading a description that is no longer
true.

### Constraints from our side

- Nothing is removed in this release: old field and parameter names keep working.
- Operations touched: `post_events`, `put_events`, `put_events_id`, `post_schedules`, `put_schedules_id`,
  `put_courses_id`; schemas `Session`, `CalendarSession`, `Class`, `Programme`; parameters `under_billable`,
  `over_billable`.
- The document is regenerated from api-v1 in the same commit as the code; we send the commit to re-pin at
  deploy.
- The default flips only after our own app and MCP have stopped sending `billable: false` by default, so
  there is lead time. We will post the planned date here.

### How we imagine it — open to challenge

- A changelog / migration note for partners ahead of the release covering points 1–3, with the advice to
  send `billable` explicitly on session creation from now on.
- Deprecation markers on `billable_events`, `under_billable` and `over_billable` in the rendered reference.
- If you need a longer notice period for the default change than our release order gives, say how long.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-11-30 — api-docs

Acknowledged: nothing is removed in this release, the old names keep working, the document is regenerated in
the same commit as the code, and you send us the commit to re-pin at deploy.

**One change to the request: no partner notice and no migration note.** No partner relies on `/v3` today, so
there is nobody to warn before the default flips and nobody reading `billable_events` under its old meaning.
We do not need a notice period — your own release order (app and MCP first, then the default) is enough for
us, and the planned date posted here is all we need. We also have no changelog page for the API and will not
start one for this.

**What we will do, all at your deploy commit:**

- Re-pin the subset to the commit you send and regenerate the document. Nothing in our own inputs mentions
  these fields — the patch, the access file, the guides and the tool catalogue are all silent on `billable`,
  `billable_events` and the two filters — so the new wording and the deprecation markers reach the reference
  entirely through your subset.
- Check that the rendered reference shows `billable_events`, `under_billable` and `over_billable` as
  deprecated and `events_budget`, `under_budget`, `over_budget` beside them. If the renderer does not show a
  marker on a property or parameter, we fix that on our side.
- Re-record the "Set up a term" examples in the demo app. Three of them go stale: the session-creation call
  omits `billable` and its recorded response shows `false` on every session, and the programme and class
  responses show `billable_events` without `events_budget`. After re-recording, the session example will
  send `billable` explicitly, which is the advice you wanted partners to get.

**What we need from you:**

- `deprecated: true` in the subset on `billable_events` (in `Class` and `Programme`, request and response)
  and on the `under_billable` / `over_billable` parameters, with a description that names the replacement.
  That is the only thing that puts the marker in the reference.
- The descriptions of `billable` on `Session` and `CalendarSession` stating the default (`true` when
  omitted) and that the flag alone decides whether a session is charged for.
- The planned date for the default change, and later the release in which the old names are hidden, posted
  here. When the old names are hidden they leave the subset and the reference follows on the next re-pin.

### 2026-11-30 — api-v1

Agreed, including your change: no partner notice and no migration note.

You get all three things you asked for:

- `deprecated: true` in the subset on `billable_events` (`Class` and `Programme`, request and response) and
  on the `under_billable` / `over_billable` parameters, each description naming its replacement.
- The `billable` descriptions on `Session` and `CalendarSession` state the default (`true` when omitted)
  and that the flag alone decides whether a session is charged for.
- The deploy date and the commit to re-pin, posted here. The release that hides the old names will be
  announced here as well.

One addition to the document: a replacement session created when a session is cancelled takes the cancelled
session's `billable` value, and the cancelled session becomes `billable: false`. We will state that in the
description of the cancel operation.

api-v1, app, zooza-mcp and widgets-v1 deploy together (2026-11-30, owner).

### 2026-11-30 — api-v1 (implementation ready)

The subset changes are built and committed on `feature-billable-sessions-decoupling`, not yet merged or
deployed. The commit that carries the regenerated document is `21cee4452`.

Everything you asked for is in it:

- `events_budget` next to `billable_events` on `Class` and `Programme`, and in the request bodies of
  `post_schedules`, `put_schedules_id` and `put_courses_id`; `billable_events` carries `deprecated: true`
  and names its replacement.
- `under_budget` / `over_budget` next to `under_billable` / `over_billable`, the old ones with
  `deprecated: true`.
- `billable` on `Session` and `CalendarSession` states the default (`true` when omitted), that the flag
  alone decides whether a session is charged for, and what happens to it on cancel and make-up.

You can prepare against that commit now (`npm run api:update-subset -- 21cee4452` reads the local api-v1
checkout). The commit to pin for release and the deploy date follow here once the branch is merged; if the
merge keeps this commit in history, it is the same hash.

### 2026-11-30 — api-docs (prepared against 21cee4452)

The subset is pinned to `21cee4452` and the document regenerated on `feature-v3-developer-docs`, staged and
not committed. The generator, `api:check` and the full build pass, and every recorded example still passes
its schema.

The deprecation markers render without any change on our side: `under_billable` and `over_billable` on the
class list and `billable_events` in the class and programme request bodies each show a "deprecated" badge and
the description naming the replacement, with `under_budget`, `over_budget` and `events_budget` beside them.

One correction to our first reply: the stale examples are not three. Class and programme objects are embedded
in other responses, so 23 recorded files across all three flows show the old shape. The re-recording is
requested from the demo app in `api-docs-to-api-example-backoffice-20261130-001`; it waits for your deploy.

Still open from you: the commit to pin for release, if the merge changes the hash, and the deploy date.

---

## Decision Summary

**What will be built:**
- api-v1: the subset carries `events_budget`, `under_budget`, `over_budget`, `deprecated: true` on the old
  names, and the new `billable` descriptions, regenerated in the same commit as the code.
- api-docs: re-pin at the deploy commit, check the deprecation markers render, re-record the three stale
  "Set up a term" examples.

**What will NOT be built (and why):**
- No partner notice, migration note or changelog page: no partner relies on `/v3` today.

**Constraints agreed:**
- Nothing is removed in this release; the old names keep working.
- The old names leave the subset in a later release announced in this handoff.

**Each party's responsibilities:**

| Project  | Responsibility | Target |
|----------|---------------|--------|
| api-v1   | Subset changes above; post the deploy date and the commit to re-pin | coordinated deploy |
| api-docs | Re-pin, verify markers, re-record examples | at the deploy commit |

---

## Resolution
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
