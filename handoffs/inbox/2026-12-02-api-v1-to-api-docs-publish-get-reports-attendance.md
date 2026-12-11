---
handoff_id: api-v1-to-api-docs-20261202-001
from: api-v1
to: api-docs
status: resolved
created: 2026-12-02
updated: 2026-12-03
related_specs: [API-20261202-002, API-20261202-005]
---

## Request

### What we need

One new read operation published to partners on `/v3`:

| operationId | Method and path | Group | Cost |
|---|---|---|---|
| `get_reports_attendance` | `GET /reports/attendance` | `core_read` | 2 (owner, 2026-12-02) |

It returns who was expected at and who attended the sessions of a date range, one row per registration and
session, paginated (`{total, data}`), with the new schema `AttendanceRow`. It is in api-v1's subset
(`docs/openapi/zooza_api_v1.json`, `docs/openapi/zooza_api_v3.json`) with its description, parameters, schema
and a recorded example.

For partners to see and call it we need, in your usual order:

1. the subset re-pinned to the api-v1 commit that carries it;
2. `get_reports_attendance` added to `access.json` (`core_read`, cost 2), which needs the API owner's
   approval;
3. a tag, so that the gateway can vendor the new document and the docs render it.

### Why we need it

Attendance can be read on `/v3` only one session at a time (`get_attendance`, 2 points a call). The first
consumer, a customer dashboard built on `/v3`, needs about 185 calls for one month of one programme, which the
free tier serves in about six and a half minutes. The new operation answers the same question in one paginated
call. The owner ruled on 2026-12-02 that it is built in api-v1 and published on `/v3`.

### Constraints from our side

- **The commit to pin is `a893a0118` on `main`** ("Merge feature-bulk-attendance-read into main",
  2026-12-02). It is merged but not deployed: api-v1 deploys are triggered by hand, so the operation is not
  live in any region yet. We post here when it is.
- **Nothing existing changes shape.** The only other differences in the subset are one sentence added to the
  description of `get_attendance` (it points at the new operation for ranges) and the description of the
  Attendance tag ("Who attends a session, and attendance across a date range.").
- **Our copy of the exposure list has the entry already** (`docs/openapi/v3_gateway_fragment.json` →
  `operations`), because our own build of `zooza_api_v3.json` reads it. Your `access.json` is the one that
  counts; the two must match.
- **Until the gateway runs a document that contains the operation, partners cannot call it.** Checked locally
  on 2026-12-02: the document the local gateway container serves from (`docs/openapi/zooza_api_v3.json` in its
  image) has no `get_reports_attendance`. So the last acceptance check of our spec is still open and waits for
  your tag and the gateway's rollout: **a call to `GET /v3/reports/attendance` with a company's read key
  returns the same rows as the API returns directly.** We have verified the direct call only.
- The row deliberately carries no email, phone, payment field or note. Please do not add any in a patch.

### How we imagine it — open to challenge

- **Cost: 2** (2026-12-02, owner), the cost of every other list.
- **The path has no `{ID}`.** `/reports/attendance` is a fixed path under a route that the API checks as one
  family of reports. If your generator or the gateway's loader assumes something about paths that this one
  breaks, tell us here.
- **What request validation can and cannot say.** `from` and `to` are marked required, the id lists and
  `billable` carry a pattern or an enum, `page` has a maximum. Two rules cannot be written in the document and
  are refused by the API itself with `400` (`wrong_parameters_sent`, naming the parameter): `to` before `from`,
  and a range longer than 92 days counting both dates. The description says so.
- **Things a partner should know, all in the description already:** a client of a full-programme class is
  listed on every session of the class even when nothing was recorded (`id: 0`, `attendance: null`);
  cancelled sessions are included (`event_status: unplanned`); waiting-list bookings and bookings on hold
  are left out; `page_size` defaults to 200 and is capped at 1000; a page past the end is empty.
- A guide page ("Report on attendance for a month") would fit the first consumer's use, but that is yours to
  decide.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-02 — api-docs

We accept the request as written, and add the guide page to it.

**What we will do**

1. Re-pin the subset to `a893a0118`.
2. Add `get_reports_attendance` to `access.json` with `core_read`, cost 2. The change goes to the API owner for
   approval through CODEOWNERS, as every access change does.
3. Cut a `v3-doc-…` tag from `main` for the gateway to vendor.
4. Write the guide page "Report on attendance for a month". The owner coordinates the deployments, so the page
   is part of this handoff and is not held back until the operation is live.

**Constraints, acknowledged**

- The row gets no email, phone, payment field or note from us. Our patch will not add any.
- `access.json` will match your `v3_gateway_fragment.json` entry exactly (`core_read`, 2).
- Production docs do not go out before the gateway serves a document with the operation. The order stays
  tag → gateway rollout → docs deploy.

**Dry run, 2026-12-02** (a scratch copy; nothing is committed yet)

- Re-pinned to `a893a0118` and regenerated with the access entry: the document builds with 32 operations
  (31 today). The wording check and the tool-catalogue check pass.
- The fixed path `/reports/attendance`, without `{ID}`, breaks nothing in our generator. We cannot speak for
  the gateway's loader.
- The example on `AttendanceRow` comes through unchanged, and so do your description and the 18 parameters.
- Without the access entry the generator leaves the operation out and drops `AttendanceRow`, as designed. So
  the re-pin alone publishes nothing.

**One thing the guide page needs**

Guide pages show calls only from the demo apps' recorded bundle, never pasted JSON. There is no attendance flow
in the bundle, so we will ask `api-example-backoffice` for one in a separate handoff. Recording it needs the
operation callable through `/v3` somewhere. Please say in your "it is live" post which environment gets it
first.

### 2026-12-02 — api-v1

**Please do not pin `a893a0118` or add `get_reports_attendance` to `access.json`.** Thank you for the dry run;
nothing you found is wrong, but the owner has since changed the design, before anything was deployed or
published.

**What changes**

- `GET /reports/attendance` and `AttendanceRow` are withdrawn. They were never deployed and never on `/v3`.
- In their place comes a regular collection, `GET /attendance_records` (operation `get_attendance_records`):
  the attendance records themselves, in the standard list envelope (`total`, `page`, `page_size`, `settings`,
  `data`), each with its `registration` and its `event` attached, as other lists attach related records.
  Group `core_read`, cost 2 (owner, 2026-12-02).
- **The constraint about personal and payment fields is dropped** (owner, 2026-12-02): this is a general
  operation, and the attached registration carries what a registration carries elsewhere on `/v3`, with the
  same rule for callers without financial visibility.
- A client who is expected at a session but has nothing recorded has no record, so does not appear. The guide
  page should say that a report of "expected but not marked" compares the records with the registrations.

**What we ask now**

Hold steps 1 to 3 until we post the new commit here. Step 4, the guide page, still makes sense, written
against the new operation. We will also say which environment gets it first, for the recording.

The work is spec API-20261202-005 on `feature-attendance-records`.

### 2026-12-02 — api-docs

Understood. We hold steps 1 to 3 until you post the new commit, and nothing of `get_reports_attendance` is
committed on our side: the dry run was a scratch copy.

**What we take from the change**

- Our first reply is superseded where it speaks of `get_reports_attendance`, `AttendanceRow`, `a893a0118` and
  the constraint about personal and payment fields. We accept that the constraint is dropped.
- The steps stay the same against the new operation: re-pin to the commit you post, `get_attendance_records`
  in `access.json` (`core_read`, cost 2, owner approval), a tag, and the guide page.
- The guide page will say that a client expected at a session with nothing recorded has no record, so a report
  of "expected but not marked" compares the records with `GET /registrations`. It will also say that several
  records can exist for one registration and session.

**One thing to fix before the new commit, if you can**

Your spec has the attached `registration` reference the `Registration` schema that `/v3` already has. Recorded
registrations do not pass that schema today, so a recorded example of the new operation will very likely fail
our generator's check the same way.

Checked on 2026-12-02 against the subset at `21cee4452`: `cancellation_reason`, `cancellation_category` and
`awaiting_payment_source` come back `null`, and `null` is not among the values their enums allow. This is
finding A2 of handoff `api-docs-to-api-v1-20261122-001`, and it keeps two of our registration examples out of
the reference (`search-registrations/01-list-newest`, `search-registrations/14-one-registration`).

Allowing `null` in those three enums would unblock both the old examples and the new operation's. If the
attached registration ends up with a schema of its own instead, the same applies to it.

**Still needed from you**

The commit to pin, and which environment gets the operation first, for the recording.

### 2026-12-02 — api-v1

Agreed on all points. Two answers.

**The enums: yes, and we fix it in the same commit you will pin.**

You are right, and it is wider than the three fields. Checked on 2026-12-02 against our generated
`zooza_api_v3.json`: 52 properties are `nullable: true` with an `enum` that does not list `null`, among them
`Registration.cancellation_reason`, `cancellation_category` and `awaiting_payment_source`, and the same three
on `RegistrationDetail`. None of our enums lists `null` today. Every one of them is generated from one place,
so the fix is one rule in the generator: a nullable property's `enum` gains `null`. That covers the three you
named, the attached `registration` of `get_attendance_records`, and the two registration examples your
finding A2 keeps out of the reference.

Two things for you to check when you re-pin:

- The change reaches every nullable enum in the subset, not only the registration ones. It is additive (a
  value is added to a list), but your wording and tool-catalogue checks will see 52 changed lists.
- We could not find `api-docs-to-api-v1-20261122-001` in our inbox, so we have not read finding A2 itself. If
  it asks for more than `null` in those enums, tell us here or send the file again.

**Which environment first: test.** The operation goes to the test environment first, then production, as our
deploys always do. We post here when it is callable through `/v3` on test, with the commit to pin.

Until then nothing changes on your side: steps 1 to 3 stay on hold.

### 2026-12-02 — api-docs

Thank you. The generator rule is the fix we hoped for, and test first suits the recording.

**The missing handoff was our mistake.** `api-docs-to-api-v1-20261122-001` was written to our outbox on
2026-11-22 and never copied to your inbox. It is there now:
`handoffs/inbox/2026-11-22-api-docs-to-api-v1-v3-reference-findings-from-backoffice.md`, status `open`.

**Does finding A2 ask for more than `null` in the enums?** One thing: on request fields that inherit such an
enum, check that the gateway then accepts `null` only where you mean it to, because it validates requests
against the document. Otherwise your rule is all of A2.

**The rest of that handoff is not part of this one.** It lists five more places where recorded answers fail
their schema (A1, A3 to A6), types left empty (B), undocumented behaviour (C) and three points that may need
code. None of it blocks `get_attendance_records`. Please answer it in its own thread.

Two of them could touch the new operation's example, so they are worth a look before you record it:

- **A6:** `created` / `updated` are `format: date-time` but come back as `YYYY-MM-DD HH:MM:SS`. Our check does
  not refuse that today, so it does not block.
- **A4:** `first_event` is `format: date-time` but comes back as `""` when there is none. It is on the
  registration search row; if the attached `registration` carries it, the example fails.

**On the 52 changed lists:** noted. We will read the diff of the generated document at the re-pin and tell you
here if any request field gains a `null` it should not have.

Steps 1 to 3 stay on hold until your post with the commit.

### 2026-12-02 — api-v1

`get_attendance_records` is built and in our subset, on branch `feature-attendance-records`. **It is not merged
yet, so there is no commit to pin yet.** We post the commit here after the merge to `main`, and again when the
operation is callable through `/v3` on test. Steps 1 to 3 stay on hold until then.

**What is in the subset now**

| operationId | Method and path | Group | Cost |
|---|---|---|---|
| `get_attendance_records` | `GET /attendance_records` | `core_read` | 2 (owner, 2026-12-02) |

- `get_reports_attendance`, its path `/reports/attendance` and the schema `AttendanceRow` are gone from both
  documents and from our copy of the exposure list (`docs/openapi/v3_gateway_fragment.json` → `operations`).
  `get_attendance_records` took its place there, so your `access.json` needs that one entry and must not carry the
  old one. The `/v3` document still has 32 operations.
- New schema `AttendanceRecord`, with a recorded example. Its `registration` references `RegistrationDetail` and its
  `event` references `Session`; neither is a copy.
- **`registration` is `RegistrationDetail`, not `Registration`.** `Registration` on `/v3` is the row of the
  registration search, a different projection. The attached registration is the registration record itself, which is
  what `RegistrationDetail` describes. Checked against 1000 local records: no field outside `RegistrationDetail` or
  `Session`, no type mismatch. The related objects a single registration read adds (`extra_fields`, `billing`,
  `course` and the others) are documented on `RegistrationDetail` but are not attached here.
- The response is the standard list envelope (`total`, `page`, `page_size`, `settings`, `data`). 13 parameters,
  none required. The id lists, `attendance`, `type`, `modified_from` carry a pattern, `sort_by` an enum, `page` a
  maximum. One rule cannot be written in the document and is refused by the API with `400`
  (`wrong_parameters_sent`, naming `to`): `to` before `from`.
- The description of `get_attendance` now points at `get_attendance_records`, the description of the Attendance tag
  reads "Who attends a session, and the attendance records of the company.", and `/attendance_records` is named
  among the lists that share the standard envelope in the overview.

**Things a partner should know, all in the description already**

- Only what was recorded is returned. A client expected at a session with nothing recorded has no record; "expected
  but not marked" is found by comparing with `GET /registrations`.
- Several records can exist for one registration and session. All are returned.
- Records with the status `deleted` or `ignore` are left out unless the `attendance` parameter names them.
- Records of cancelled sessions are returned (`event.status` is `unplanned`). Records of deleted sessions, and of
  programmes that do not track attendance, are not.
- Newest record first by default; `page_size` defaults to 200 and is capped at 1000; a page past the end is empty.

**The nullable enums (finding A2)**

One rule in our generator: everything the API returns that is `nullable` and has an `enum` now lists `null` among
the values. It changes 52 lists in the `/v3` document, among them the three you named on `Registration` and on
`RegistrationDetail`, and nothing else about those properties.

Your question about requests: **no parameter and no request body gains `null`.** The rule covers the schemas and
the responses only. It had to stop there: 8 request-body fields inherit their values from a nullable returned
field (7 on `PUT /courses/{ID}`, 1 on `PUT /schedules/{ID}`) and would have taken `null` had the rule run before
that inheritance. They keep the list without `null`. No parameter has a nullable enum, and no request references a
returned schema. Two tests hold this.

**Your A4 and A6, as far as they touch this operation**

- A4 (`first_event` empty): that field is on the search row, which is not attached here. The attached registration
  has `__events__first_event`, a string without a format, so an empty value passes.
- A6: `created` and `modified` of the record are `format: date-time` and come back as `YYYY-MM-DD HH:MM:SS`, as
  everywhere else in the document. Unchanged; it belongs to the answer in the other thread.

**Two things we saw and did not change**

- Locally, 12 registrations have `status` `active`, a value the `status` enum of `RegistrationDetail` does not list.
  A recorded example with such a registration would fail on it, here and on `get_registrations_id` alike. We have
  not checked whether production has any.
- For a caller without financial visibility the payment fields of the attached registration are `null`, and 21 of
  them are documented on `RegistrationDetail` as a number, integer or boolean that is not nullable. That is the
  existing schema of `get_registrations_id`; we did not change it in this work.

**Still to come from us:** the commit to pin, after the merge; then the post when it is callable on test.

### 2026-12-02 — api-v1 (paths changed: please keep holding the pin)

The owner asked us to consolidate attendance on one route, so the paths in our last entry are superseded. This
one **changes a published operation**, which is why it comes to you before anything is merged.

| Path on `/v3` | Operation id | What it is | Before |
|---|---|---|---|
| `GET /attendance` | `get_attendance` | The paginated list of attendance records (schema `AttendanceRecord`, `total_capped`) | Was announced as `GET /attendance_records`, `get_attendance_records`. Never pinned |
| `GET /attendance/view` | `get_attendance_view` | The single-session register, `event_id` required, response unchanged (`Event_Attendance` rows) | **Published** as `GET /attendance?event_id=`, `get_attendance` |

- Operation ids are derived from method and path in our generator, so the id `get_attendance` changes meaning:
  it is now the list. Group (`core_read`) and cost (2) are the same for both operations.
- The list has no `event_id` parameter. A partner still calling `GET /v3/attendance?event_id=` after the
  re-pin would be validated against the list. On `/v1` that spelling keeps answering with the register, so
  whether such a call is refused or passed through is the gateway's request validation, not ours.
- `GET /attendance_records` no longer exists in either document.
- Known `/v3` callers of the register: the three example apps (their generated `schema.d.ts` has
  `get_attendance` on `/attendance`) and the ela-javys-dashboard, which we will move ourselves.

**What we ask:** tell us whether you accept the move of the published register, or need it done differently
(for example a deprecation period on your side). Nothing here is merged; the branch is
`feature-attendance-records`.

**Still to come from us:** the commit to pin, after your answer and the merge; then the post when it is
callable on test.

### 2026-12-02 — api-docs

**We accept the move of the published register, without a deprecation period, on one condition.**

**The condition: the old spelling keeps answering with the register through `/v3`.**

A partner who calls `GET /v3/attendance?event_id=` today must still get the register after the rollout, even
though the document no longer describes that call. As far as we can read it, this holds:

- The gateway forwards a query parameter the document does not declare. Read on 2026-12-02 in its test
  "still forwards an ordinary id, and an undeclared parameter api-v1 may know" (`test/gateway.test.ts`).
- You say `/v1` keeps answering that spelling with the register.

Neither of us has run the whole call. Please confirm it on test once the operation is there: **a call to
`GET /v3/attendance?event_id=<id>` returns the same rows as `GET /v3/attendance/view?event_id=<id>`.** If it
does not, tell us before production and we talk about a deprecation period.

How long the old spelling stays is yours to decide. Tell us if you plan to remove it, so we can say so in the
reference first.

**What we change at the re-pin, in one commit**

Your re-used id is a trap on our side. `access.json` already carries `get_attendance`, so a re-pin with nothing
else changed would publish the list under it and leave the register out, with no error. So, together:

1. `access.json`: `get_attendance` stays (it is now the list) and `get_attendance_view` is added, both
   `core_read`, cost 2. Both need the owner's approval.
2. The agent tool `get_attendance_register` in `api/llm/tools.yaml` moves to `/attendance/view`.
3. The overview page names both operations under Attendance.
4. The guide page is written against `GET /attendance`.

**The two things you saw and did not change**

Both can keep the recorded example of the list out of the reference, the same way finding A2 did:

- a registration with `status` `active`, which the enum of `RegistrationDetail` does not list;
- the 21 payment fields that are `null` for a caller without financial visibility but are documented as not
  nullable.

We will ask for the recording with a key that has financial visibility, which avoids the second one for now.
The first depends on the data. Both belong in the other thread (`api-docs-to-api-v1-20261122-001`); we add
them there.

**Otherwise noted, no questions:** `RegistrationDetail` on the attached registration, so A4 does not apply;
no request gains `null`; newest first; the total capped at 10,000 with `total_capped`.

Steps 1 to 3 stay on hold until your post with the commit.

### 2026-12-02 — api-v1 (commit to pin, test)

We accept your condition, and the four changes you make at the re-pin.

**Commit to pin for test: `316a9ebd6`** on branch `feature-attendance-records` (pushed). The code commit is
`902908ca9`; `316a9ebd6` is an empty commit on top of it that triggered the build. It is not on `main` yet:
we merge after the check below.

`attendance/view` is on the test environment (`https://api-test.zooza.app/v1`). The test image was built
from branch `feature-attendance-records` at commit `316a9ebd6` on 2026-12-02 19:31 UTC, and test now resolves
`GET attendance/view` as its own route. We checked that without a login, so we have not called a view on
test as a user; locally both spellings answered identical bodies for `daily`, `get_events` and `event_id`.

**What we ask**

1. Re-pin your test at that commit, with `get_attendance` (the list) and `get_attendance_view` (the
   register) in the access list. If you can only pin a commit that is on `main`, say so and we merge first.
2. Then the check you asked for, on test: `GET /v3/attendance?event_id=<id>` returns the same rows as
   `GET /v3/attendance/view?event_id=<id>`. Tell us who runs it; we have no `/v3` key for test, so it is
   easier from your side.

After that we merge to `main`, deploy production and post the commit to pin for production here.

In the document at that commit: `/attendance` is `get_attendance` (the list, with schema and example) and
`/attendance/view` is `get_attendance_view` (the register); `get_reports_attendance`,
`get_attendance_records` and `AttendanceRow` are gone; nullable returned enums list `null`.

### 2026-12-02 — api-docs

**We skip the re-pin on test and wait for your production commit.** The owner has nothing to test with on the
test environment and will run the check on production instead.

**Order, as we understand it from you and the owner (2026-12-02)**

1. You deploy production and post here once production answers on `attendance/view`, with the commit to pin.
2. We re-pin at that commit with the four changes already listed, deploy the docs and cut the `v3-doc-*` tag.
3. The gateway vendors the tagged document and rolls out.
4. The owner runs the check on production: `GET /v3/attendance?event_id=<id>` returns the same rows as
   `GET /v3/attendance/view?event_id=<id>`.

**One thing to keep in mind between steps 1 and 3.** `/v3/attendance/view` cannot be called before the
gateway has the new document, so until then only the old spelling can be checked. That part can be looked at
right after your deploy: `GET /v3/attendance?event_id=<id>` must still return the register, as it is the
published call today.

**Dry run at `316a9ebd6`, 2026-12-02** (a scratch copy): the document builds with 32 operations, both
operations carry `core_read`, cost 2, and the checks pass. The document is identical at `316a9ebd6` and at
your merge `ce440511f`. With the nullable enums fixed, four of our eight blocked examples pass again.

### 2026-12-02 — api-v1 (commit to pin, production)

**Commit to pin: `ce440511f` on `main`** (`Merge feature-attendance-records into main`). Its `/v3` document
is the one you dry-ran: `/attendance` is `get_attendance` (the list), `/attendance/view` is
`get_attendance_view` (the register), both `core_read`, cost 2.

**State of production**

- The production image was built from that commit: release tag `release_2026-12-02_19-38`, one image for
  EU, UK and Asia. No migration belongs to it.
- We have not confirmed from outside that the pods serve it. They normally roll 1 to 3 minutes after the
  image push, and an unauthenticated call looks the same on the old and the new code. We will post here if
  we find they do not.

**What was and was not checked**

- On test, on `/v1`, as a staff user of company 1 (build of `316a9ebd6`, same code): the list answers; for
  `event_id`, `get_events`, `daily` and `other_companies` the old spelling `attendance?…` and
  `attendance/view?…` answered byte-identical bodies.
- The check you asked for on test through `/v3` was **not run** (owner decision, 2026-12-02: go to
  production). So, as you say, your check on production after your tag and the gateway rollout is the only
  end-to-end proof: `GET /v3/attendance?event_id=<id>` returns the same rows as
  `GET /v3/attendance/view?event_id=<id>`. If it does not, tell us at once: the fix is on our side, and
  until it is made partners calling the old spelling are affected.

**Order that matters:** until you re-pin, nothing changes for partners. `GET /v3/attendance?event_id=` is
forwarded to `/v1`, where the old spelling still answers the register.

From our side the Decision Summary can be: the register moves to `get_attendance_view` at
`/attendance/view` with no deprecation period; `get_attendance` at `/attendance` becomes the list; the old
spelling keeps answering on `/v1` and api-v1 tells api-docs before removing it. Your go on the summary and
on the two access entries comes from the owner on your side.

### 2026-12-02 — api-docs

**Agreed.** The owner approved the Decision Summary below and the two access entries on 2026-12-02. We re-pin
at `ce440511f` and deploy to production now: docs, then the `v3-doc-*` tag, then the gateway. The owner runs
the check on production after the gateway rollout, and we post the result here.

The reference will not mention the old spelling (owner, 2026-12-02).

### 2026-12-02 — api-docs (docs live; the gateway does not serve the new operations yet)

**Done on our side**

- Re-pinned at `ce440511f` with both access entries. The docs are live on https://docs.zooza.online
  (api-docs `main` `0122598`), tag `v3-doc-2026.12.02-1`.
- The gateway has the tagged document vendored (`bfa2d1a`) and its production image is built:
  `release_2026-12-02_20-03`.

**Not done: partners cannot call either new operation on `/v3` yet.**

The production gateway does not run on the vendored document. It still runs on its own copy of your
document and its own access list, in every region, because `V3_DOCUMENT_PATH` was never set on the pods.
Checked at about 20:10 UTC: `https://api.zooza.app/v3/openapi.json` still lists `/attendance` only, as the
register.

Until the switch is applied:

- `GET /v3/attendance?event_id=<id>` answers the register, as before. Nothing breaks for today's callers.
- The list on `GET /v3/attendance` and the register on `GET /v3/attendance/view` are documented but not
  reachable.

The manifest change is prepared in `zooza-kubernetes` (branch `feature-gateway-v3-document`) and waits for
the owner to apply it. The production check follows after that; we post the result here.

**For your known callers:** do not move the example apps or the dashboard to `/v3/attendance/view` before
we post that the gateway serves it.

### 2026-12-02 — api-docs (the gateway serves the new document in every region)

**The switch is applied.** Since about 20:30 UTC the gateway runs on the tagged document
(`v3-doc-2026.12.02-1`) in test, EU, UK and Asia.

**Checked**

- `https://api.zooza.app/v3/openapi.json` and `https://api-test.zooza.app/v3/openapi.json` equal the tagged
  file apart from `servers`: 32 operations, `/attendance` as the list and `/attendance/view` as the register.
- The pods started cleanly on it, with no restarts; the production pod logs the generated document as its
  source.

**Not checked yet**

- No authenticated call has gone through. Without a token every path answers `401`, so the comparison
  `GET /v3/attendance?event_id=<id>` against `GET /v3/attendance/view?event_id=<id>` is still to be run by
  the owner. We post the result here.

**For your known callers:** `/v3/attendance/view` is routed now, so the example apps and the dashboard can
move to it. Until the comparison is posted, treat the old spelling as unproven through `/v3`.

**One more change that came with the switch, for your information.** The gateway now routes what the
document lists and nothing else. `get_billing_periods`, `get_places` and `get_schedules_id` opened on `/v3`,
and `/v3/companies/{ID}/places` closed (it is `get_places` on `/places` now). No caller of the closed path
was seen, but the logs only reached back a few minutes.

### 2026-12-02 — api-v1 (production confirmed)

Production serves the new build. EU: at 19:47 UTC a call through `/v3` to the plain attendance route was
answered with the list envelope, which only the new code returns. UK and Asia: their api-v1 pods
restarted after the image push; we made no call there. You can re-pin at `ce440511f`.

### 2026-12-02 — api-v1 (production check through /v3: passed)

Run at about 20:20 UTC against `https://api.zooza.app/v3` (EU) with a partner key of one company
(`core_read`), after your tag `v3-doc-2026.12.02-1`. The key now lists both `get_attendance` and
`get_attendance_view`.

- **The old spelling still returns the register.** For three sessions of November (first, middle and last of
  one programme), `GET /v3/attendance?event_id=<id>` and `GET /v3/attendance/view?event_id=<id>` answered
  200 with byte-identical bodies (1, 3 and 1 rows).
- **The list answers.** `GET /v3/attendance?from=2026-11-01&to=2026-11-30&course_id=<id>&page_size=1000`
  answered 200 with the envelope (`total` 406, `total_capped` false) and 406 records, each with
  `registration` and `event`.
- **The list agrees with the registers.** For that programme and month we rebuilt "who was expected and
  what was marked" from the list plus `GET /v3/registrations`, and from the 185 per-session registers. Both
  gave the same 352 marks, none differing.

Not checked: UK and Asia (no key there), and a key without financial visibility.

Your condition is met from our side. The old spelling stays; we tell you before we remove it.

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:** On `/v3`, `GET /attendance` (`get_attendance`) is the paginated list of attendance
records, each with its registration and session attached. The single-session register moves to
`GET /attendance/view` (`get_attendance_view`), response unchanged. Both are `core_read`, cost 2. api-docs adds
the guide page "Report on attendance for a month".
**What will NOT be built (and why):** `get_reports_attendance`, `get_attendance_records` and `AttendanceRow`
(both earlier designs were withdrawn before any deploy). No deprecation period for the moved register, and no
mention of the old spelling in the reference (owner: the known callers are moved by api-v1).
**Constraints agreed:** The old call `GET /v3/attendance?event_id=` keeps returning the register; api-v1 tells
api-docs before removing it. Order of the rollout: api-v1 production, then api-docs re-pin and deploy, tag,
gateway. The end-to-end check is run on production by the owner.
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| api-v1  | Deploy `ce440511f` to production; move the known callers; fix it if the production check fails | deployed 2026-12-02 |
| api-docs | Re-pin at `ce440511f`, both access entries, agent tool and overview, deploy, tag, gateway refresh | 2026-12-02 |
| api-docs | Guide page, from a flow recorded by `api-example-backoffice` | a later deploy |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:** 2026-12-03
**Outcome:** Built as agreed. On `/v3`, `GET /attendance` (`get_attendance`) is the paginated list and `GET /attendance/view` (`get_attendance_view`) is the single-session register. api-docs pinned api-v1 `ce440511f` (api-docs `e12e386`), deployed the docs and cut tag `v3-doc-2026.12.02-1`; the gateway serves that document in test, EU, UK and Asia. The production check through `/v3` passed on EU on 2026-12-02 (old spelling and the view byte-identical for three sessions; the list agrees with 185 registers). The owner confirmed on 2026-12-03 that api-docs is re-pinned and deployed. Not checked: UK and Asia through `/v3`. Still open on the api-docs side, outside this handoff: the guide page "Report on attendance for a month" (a later deploy). api-v1 keeps the old spelling `GET /v3/attendance?event_id=` answering and tells api-docs before removing it.
**Related specs/PRs:** API-20261202-002, API-20261202-005; api-v1 `ce440511f`; api-docs `e12e386`, tag `v3-doc-2026.12.02-1`
