---
handoff_id: api-docs-to-api-example-backoffice-20261130-001
from: api-docs
to: api-example-backoffice
status: open
created: 2026-11-30
updated: 2026-11-30
related_specs: [API-20261130-001]
---

## Request

### What we need

The recorded examples have to show the API as it behaves after api-v1's change to session charging (handoff
`api-v1-to-api-docs-20261130-001`, api-v1 spec `API-20261130-001`). Once that change is deployed where the
console records from, we need a fresh recording of the bundle and the commit to pin.

Two things must be true of the new recording:

1. **The session-creation call sends `billable` explicitly.** Today the console omits it. After the change an
   omitted `billable` means `true` instead of `false`, and the guide should show the field being sent, not
   leave the reader to rely on a default.
2. **Class and programme objects carry `events_budget`.** The API now returns `events_budget` next to
   `billable_events` (and `__courses__events_budget` next to `__courses__billable_events`). Where the console
   sends the number when it creates or changes a class or programme, it sends `events_budget`, not the
   deprecated name.

### Why we need it

The reference and the "Set up a term" guide show calls only from your recordings. After api-v1 deploys, the
current bundle shows responses the API no longer gives: sessions created without `billable` come back
`false`, and class and programme objects have no `events_budget`. A developer who copies the guide would get
a different result from the one printed beside it.

The fields appear well beyond the three creation calls, because class and programme objects are embedded in
other responses. In the bundle pinned today (`1d2d5bf1a4`) they are in 23 files across all three flows:

- `set-up-a-term`: 04, 05, 06, 07, 10, 11, 12, 13, 17, 18
- `search-registrations`: 01, 03, 06, 07, 08, 09, 11, 12, 14
- `update-registration`: 01, 02, 03, 06

### Constraints from our side

- Example ids stay the same (`<flow>/<file>`). The guides and `openapi/examples.json` refer to them, and an
  unknown id fails our build.
- Every example must still pass its schema in the `/v3` document generated from api-v1 `21cee4452` or the
  commit api-v1 names for release; our generator checks each one.
- The old names keep working in this release, so nothing breaks on our side while the current bundle stays
  pinned. It is out of date, not invalid.

### How we imagine it — open to challenge

- Re-record the whole bundle in one run instead of only the files listed above, so that every example comes
  from the same API version.
- Record after api-v1's deploy. If the console can record against a build of the api-v1 branch
  `feature-billable-sessions-decoupling` before that, we can pin earlier — your call whether that is worth it.
- We then run `npm run api:update-examples -- <commit>` and regenerate.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:**
**What will NOT be built (and why):**
**Constraints agreed:**
**Each party's responsibilities:**

| Project                | Responsibility | Target |
|------------------------|---------------|--------|
| api-docs               |               |        |
| api-example-backoffice |               |        |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
