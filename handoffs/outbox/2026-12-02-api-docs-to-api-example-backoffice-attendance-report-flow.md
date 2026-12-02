---
handoff_id: api-docs-to-api-example-backoffice-20261202-001
from: api-docs
to: api-example-backoffice
status: open
created: 2026-12-02
updated: 2026-12-02
related_specs: [API-20261202-005]
---

## Request

### What we need

A recorded flow that reports on attendance for one month of one programme, built on the new `/v3` list
`GET /attendance` (`get_attendance`). We turn it into the guide page "Report on attendance for a month".

A reader of that guide should come away able to do four things, so the recording needs a call for each:

1. **Read a month of attendance in pages.** The list for one programme and a date range, with a page size
   small enough that there is a second page, and a page past the end (empty `data`).
2. **Tell who was expected but not marked.** The list returns only what was recorded. A client expected at a
   session with nothing recorded has no record, so the flow compares the records with `GET /registrations`
   of the same programme.
3. **Cope with history.** Several records can exist for one registration and session. If the demo data can
   show such a pair, record it; if not, say so and the guide explains it in words.
4. **See what a refusal looks like.** One call the API refuses, for example `to` before `from`
   (`400`, `wrong_parameters_sent`).

A call to the single-session register, now `GET /attendance/view?event_id=`, would be welcome next to them,
so the guide can say when to use which.

### Why we need it

Guide pages show calls only from your recordings; we never paste JSON. The bundle has no attendance flow, so
without one the new operation has a reference entry and no guide. The first consumer of the list is a
customer dashboard that reads exactly this: a month of attendance for a programme.

### Constraints from our side

- **Record only after the gateway serves the new document on production.** We post here when it does. Before
  that `/v3/attendance/view` is not callable, and `/v3/attendance` is still documented as the register.
- **Use a key with financial visibility.** Without it the payment fields of the attached registration come
  back `null`, which their schema does not allow yet, and our generator would refuse the example
  (finding 8 in `api-docs-to-api-v1-20261122-001`).
- **Avoid registrations with the status `active`** in the recorded data if you can. That value is missing
  from the schema's enum for now (finding 7, same handoff) and fails the same check.
- Existing example ids stay as they are. The new flow gets its own folder.
- Every example must pass its schema in the `/v3` document generated from api-v1 `ce440511f`.

### How we imagine it — open to challenge

- A new flow folder, for example `report-attendance/`, with numbered files like the other flows.
- It could ride along with the full re-recording we asked for in `api-docs-to-api-example-backoffice-20261130-001`,
  so the whole bundle comes from one API version and we pin one commit. Your call.
- The register moved: if the console or its generated types call `get_attendance` on `/attendance` for a
  register, that call is now `get_attendance_view` on `/attendance/view`. api-v1 lists the example apps among
  the known callers.
- We then run `npm run api:update-examples -- <commit>` and write the guide.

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

| Project | Responsibility | Target |
|---------|---------------|--------|
| api-docs | ...          | ...    |
| api-example-backoffice | ... | ... |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
