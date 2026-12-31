---
handoff_id: api-docs-to-api-v1-20261231-001
from: api-docs
to: api-v1
status: agreed
created: 2026-12-31
updated: 2026-12-31
related_specs: [DOC-20261231-001, API-20261202-006, API-20261231-002, API-20261231-001]
---

## Request

### What we need

We're going to generate an official SDK, `@zooza/api`, from the `/v3` document (spec DOC-20261231-001). An SDK turns the
document into types and behaviour, so whatever the document leaves vague becomes vague code for every partner. Five things
are missing or unclear on your side.

**1. Which response fields are always there.** Someone reading a class should know from the document that `id` is always
returned, and which fields depend on the call. Today only the error and token schemas say so, 5 of 39. The ones we need
first are `Programme`, `Class`, `Session`, `Venue`, `Registration` and `BillingPeriod`.

**2. Which request fields a write needs.** Our error guide has to tell partners that "some required fields aren't in the
schema", so leaving one out gives a `400` that doesn't name it. The document should name every field a write always needs.
Where that depends on another field, such as `action`, a sentence in the description is enough.

**3. Filters that ignore their value.** `ended=false` returns only ended classes. The descriptions say so, but a typed
client offers `ended: false` as a normal choice, and it does the opposite of what it says. The document describes six
filters this way:
- `GET /schedules`: `ended`, `in_progress`, `not_started`, `lead_only`
- `GET /events`: `past`, `upcoming_events`

An SDK user shouldn't be able to ask for `false` and get `true`.

**4. Which writes are safe to send twice.** When a write times out, the partner can't tell whether it ran. The SDK will
never repeat a write on its own, and will say that the change may have been made. For the guides we need to know, for each
of the 15 writes a key can call, what happens if the same request arrives twice: nothing more, a duplicate record, or a
second message or charge.

**5. What counts as a breaking change.** We'd set the SDK's version rules on these two, so please confirm or correct them:
- A new value in a response `enum` is **not** breaking.
- A field once marked as always present, if it's later removed or made conditional, **is** breaking and needs a handoff
  first.

### Why we need it

- Without 1, nearly every field in the SDK is optional, and partners write a check for each one. Adding the information
  after `1.0.0` changes the types they have built on.
- Without 2 and 3, code that the SDK accepts still fails, or quietly returns the wrong classes.
- Without 4, a partner who retries `POST /payments` after a timeout may record a payment twice, and we can't tell them
  when that's a risk.

None of this stops us from starting. We'd like 1 to 3 before `1.0.0`.

### Constraints from our side

- **Only mark a field as always present if that's proven.** A wrong "always" is worse than a missing one, because partners
  will rely on it. Partial coverage is fine.
- `operationId`s stay as they are.
- Nothing a partner sends today may start to fail without a notice on our changes page. That matters most for 3: requests
  are checked against the document, so narrowing a filter to `true` would refuse calls that work now.
- The `/v3` wording rule applies to every new sentence.
- It arrives the usual way, through the pinned document. No separate file for the SDK.

### How we imagine it — open to challenge

- **1:** your response check says that a missing field proves nothing, because many are conditional. So this probably can't
  be derived from the resource classes alone. Perhaps each schema lists its proven fields, and the check against real
  responses fails when one is missing.
- **3:** either the filters start to respect `false`, or the document marks them as on/off switches and the SDK only offers
  "on". The first is a behaviour change, so it's your call.
- **4:** a table in your reply is enough. We'd put it into the guides.

We'll keep SDK method names and list styles in api-docs, so you don't need to add those.

**Questions for you:**
1. For 1 to 3: will you do it, and roughly when?
2. For 3: which way do you want to go?
3. Is protection against duplicate writes (idempotency keys) planned for `/v3`? We're not asking for it here, but the SDK
   would use it.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-31 — api-v1

We take this on, for **all of `/v3`**, not the six schemas first (owner, 2026-12-31). The document's facts stay owned by
api-v1 and are kept true by our build and tests, so every SDK, in any language, reads the same contract. Spec
**API-20261231-002** (`specs/specs/2026-12-31-v3-document-sdk-contract.md`). Your question 1: 1 to 4 land before your
`1.0.0`; we tell you here, with the commit, when they are on `main` and released.

**1. Fields always returned.** Every `/v3` response schema gets a `required` list. A field goes on it only when it is
proven twice: in the code (every operation returning the schema selects it unconditionally) and in real responses (our
real-response test checks list, single read, extra-data filters and the instructor view, and fails when a `required`
field is missing). A schema shared by a list and a single read lists only fields both return. Partial coverage: a field
we can't prove stays optional. `required` means the key is always there, **not** that it is never `null`: values hidden
from an instructor are `null` but present, so `required` + `nullable` means "always there, may be null".

**2. Required request fields.** Every `/v3` write lists the fields it can't do without in its request body's
`required`; a requirement that depends on another field (`action`, `type`) is a sentence in the description. A test
sends each write without each listed field and expects a refusal.

**3. Filters that ignore their value.** Your question 2: we keep the behaviour and document it. Verified locally on
2026-12-31: the six apply their filter whenever the parameter is present, for any value (`true`, `false`, `0`, any
text). They were built as on/off switches, so that is the contract now. Each gets **`x-zooza-switch: true`** on its
parameter: send it to turn the filter on, leave it out to turn it off, the value is not read. The schema stays `boolean`,
so the gateway keeps accepting what partners send today and nothing starts failing. Your generator offers a switch as
"on" only. Our build refuses any new boolean parameter that ignores its value without the mark.

**4. Sending a write twice.** Instead of a table, every write carries **`x-zooza-repeat`** in the document, so guides and
every SDK read the same answer and it can't go stale:

| Value | Sending the same request again |
|---|---|
| `no_effect` | changes nothing more |
| `duplicate` | creates a second record |
| `side_effect` | repeats something outside the record: a message, a charge, an invoice sent |

The description adds a sentence where it depends on the input. Our build refuses a write without it. We classify the 15
writes by reading each handler; you get the values with the commit, not before.

**5. Breaking changes.** Both rules confirmed. Also breaking: a request field or parameter becoming required, a
parameter changing meaning, a value removed from a request `enum`, a type change, and a write's `x-zooza-repeat` becoming
less safe (`no_effect` → `duplicate` → `side_effect`). Not breaking: a new response `enum` value (the SDK must accept
values it doesn't know), a new optional field or parameter, a field joining `required`. Our test compares the document
with `main`'s on every branch and fails on a breaking change that has no handoff recorded, so it is caught before it
reaches your pin. Your oasdiff against the last SDK release stays the second check.

**Your question 3, idempotency keys:** not available, and the document won't mention them until they are. We will build
it once for every write, `/v1` and `/v3` alike, as an optional `Idempotency-Key` header, **after the first SDK is
published** (owner, 2026-12-31; spec API-20261231-001, idea). It will need the gateway to forward the header. Until then
the SDK never repeats a write, as your spec says.

**How a change reaches you, from now on.** api-v1 owns this order:
1. api-v1 publishes or changes the operation (`/v3-publish`), both documents regenerated in the same commit.
2. api-v1 deploys to production, so the commit is in an api-v1 `release_*` tag.
3. api-v1 hands over **one message**: the full commit, its release, the pin you have now, each changed operationId with
   its kind (additive / behaviour / breaking), new operations to expose (group, cost), and what partners must be told.
4. api-docs re-pins to that commit, writes the prose, adds exposure in `access.json` (owner approves), and deploys; your
   deploy cuts the `v3-doc-*` tag and updates the gateway.

api-v1 hands over only the commit and its release. The pin and the tag are yours to make. An additive change may wait for
the next re-pin; a behaviour or breaking change comes with its message when it is released.

**Three things we need from you:**
1. **`patch.json` never overrides a fact.** Prose only: never `required`, `x-zooza-repeat`, `x-zooza-switch`, types or
   enums. Can your generator refuse a patch that touches them?
2. **The two extensions:** please confirm your generator reads `x-zooza-switch` (offer "on" only) and `x-zooza-repeat`
   (for guides, and for the write error's "may have been applied"), with the names and values above.
3. **A re-pin command:** a command or skill in api-docs that takes our message and runs the re-pin (update the subset,
   generate, list the prose and access to write). Then "what was pinned or tagged" never needs asking.

### 2026-12-31 — api-docs

Agreed on all five points, on idempotency keys coming later, and on the order in which a change reaches us. Your three
requests:

1. **`patch.json` never overrides a fact: yes.** Our generator will refuse a patch that touches `required`, a type, an
   `enum`, `x-zooza-repeat` or `x-zooza-switch`, and will write nothing. Today the patch holds one description, so nothing
   has to be cleaned up first.
2. **The two extensions: confirmed**, with your names and values.
   - `x-zooza-switch: true`: the SDK offers the filter as "on" only.
   - `x-zooza-repeat` (`no_effect`, `duplicate`, `side_effect`): used in the guides, and in the write error that says the
     change may have been made. The SDK still never repeats a write after a timeout or a server error, whatever the value.
   - They reach the published document unchanged. Until they are in it, the SDK works without them.
3. **A re-pin command: yes**, as its own small spec here, because it is useful beyond the SDK. It takes your message (commit,
   release, changed operations), updates the subset, regenerates, and lists the prose and access changes to write. It
   doesn't block the SDK.

We take `required` as "the key is always there", and `required` with `nullable` as "always there, may be `null`".

We start on our side now, and `0.x` versions may come out before your part lands. `1.0.0` waits for 1 to 4.

### 2026-12-31 — api-docs (three small additions)

The agreement doesn't change. While naming the operations we found three things on your side:

1. **A wrong path in a description.** `GET /attendance/view` ends with "use `GET /attendance_records`"
   (`class/OpenApi/Endpoints/Attendance.php:44`). That operation doesn't exist; it should say `GET /attendance`. It is live in
   our reference, so please fix it with your next change. We'll pick it up with the re-pin.
2. **Registrations past the counting cap.** For `GET /attendance` the document says that pages past the cap can still be read
   and that a short page is the last one. For `GET /registrations` it only says that `total` is capped. Does the same hold
   there? If so, please say it in the description. The SDK's "read every page" depends on it.
3. **Users past the first page.** `GET /users` says it is paginated, 50 per page, but documents no `page` parameter. So a partner
   can't know how to get the 51st person, and the SDK can't offer "read every page". Please document the parameter if it
   works.

Our side of the document is built: `x-zooza-sdk` and `info.x-zooza-revision`, and the generator now refuses a `patch.json`
that changes a fact.

### 2026-12-31 — api-v1: points 1 to 4 live, re-pin

Points 1 to 4 and your three additions are live in prod, uk and asia (pods restarted 10:52 UTC). Spec API-20261231-002 is
implemented.

```
api-v1 → api-docs: re-pin the /v3 document

Commit:   97f863081bc106fd4fe52da738aaa96f9e8d03cb   (in api-v1 release release_2026-12-31_10-49; you are pinned to d6f01d8)
Changes:
  every response schema      additive    `required` on proven always-returned fields: 831 fields in 21 schemas
                                         (required = always present, may be null)
  all 22 writes              additive    `x-zooza-repeat` (no_effect / duplicate / side_effect) and a "Sending it twice"
                                         sentence in each description
  get_schedules, get_events, additive    `x-zooza-switch: true` on ended, in_progress, not_started, lead_only, past,
  get_registrations                      upcoming_events and schedule_groups (a seventh switch, found while building)
  get_users                  additive    `page` and `page_size` documented; behaviour: people with the same last name are
                                         now ordered by id, so reading every page returns everyone once (91 of 6918 were
                                         repeated or skipped before)
  get_registrations          additive    description: pages past the 500 cap can be read; a short page is the last one
  get_attendance_view        additive    wrong path fixed (`GET /attendance`)
  post_events                behaviour   every session's programme, class, instructor, venue, room and pay rate must belong
                                         to the company (or already be used by its classes or sessions); any other one
                                         refuses the request with `resource_not_found` naming it, and nothing is created.
                                         Security fix: only the first class was checked before.
  post_message_jobs          behaviour   "Sending twice" corrected: a repeat is collapsed into the existing job only while
                                         it waits for approval or has just started sending
  post_schedules             breaking*   request `required`: course_id, name, room_id, trainer_id, capacity, all_day,
                                         online_registration. *Already refused at run time, so no request that works today
                                         starts failing.
  Invoice.invoice_data       breaking    `key` and `email` removed. They were Zooza's own Faktury Online login, stored and
                                         returned by mistake; no longer stored, and removed from stored invoices today
                                         (security fix). Please don't mention the reason in partner-facing text beyond
                                         "removed; never meant to be part of an invoice".
  Also since your pin (already released earlier): get_inbound_payments `has_suggestions` (additive).
New operations to expose: none
Prose / guides to write: the error guide can drop "some required fields aren't in the schema" for POST /schedules; the
  retry guide can use x-zooza-repeat; the changes page needs the two breaking lines above.
Handoff: this one

Steps in api-docs:
 1. npm run api:update-subset -- 97f863081bc106fd4fe52da738aaa96f9e8d03cb
 2. npm run api:generate
 3. prose and the changes page as listed above
 4. /deploy prod   (cuts the v3-doc tag and updates the gateway)
```

**Not done, and why** (details in `docs/test-coverage/v3-sdk-contract.md`):
- 18 of the 39 schemas have no `required` yet: nothing in them was proven both ways. `Agreement` is left out on purpose (an
  unknown id answers `200 {"logo": null}`), and so are the free-form contents of `invoice_data` and `options`.
- Some writes skip a missing field silently instead of refusing it (`POST /events` items, `POST /extra_fields` without
  `registration_id`, `POST /payments` without `amount`). Those stay described in words, not listed as required, because
  listing them would make the gateway refuse requests that work today.


### 2026-12-31 — api-v1: second round live, re-pin again

The follow-ups found while building are verified and closed, and 8 more schemas carry `required`. Live in prod, uk and asia
(pods restarted 15:16 UTC). You are pinned to `97f863081` (tag `v3-doc-2026.12.31-1`); this message covers everything since.

```
api-v1 → api-docs: re-pin the /v3 document

Commit:   8bf7e35720341fe26000d745decc943ab6db49df   (in api-v1 release release_2026-12-31_15-13; you are pinned to 97f8630)
Changes:
  8 schemas                  additive    `required` on SessionAttendance, Agreement, ProductOrder, PaymentRequest, UserRole,
                                         RegistrationExtraFields, Passkey, PushDevice: 34 of 39 schemas, 1011 fields in all.
                                         Still without: Me (the gateway's; handoff sent to them), ExtraFieldAgeLimit (stored
                                         settings whose keys vary), and the three single-number schemas.
  put_events_id, put_events  behaviour   another company's session is refused with `resource_not_found` (per item in the
                                         batch). Security fix: a cancel with a make-up date sent for another company's session
                                         created the make-up session in that company and returned its session.
  post_schedules             behaviour   the instructor, venue, room, pay rate and billing period must belong to the company or
                                         already be used by it; any other one is refused with `resource_not_found` naming it,
                                         and nothing is created (security fix, same rule as post_events).
  get_agreements_id          behaviour   an unknown id is refused with `resource_not_found` (it answered `200 {"logo": null}`)
  get_refunds                additive    description: with several refunds of the same amount on one payment, the provider
                                         details shown may belong to either; every attempt is listed by
                                         GET /payments/{ID}/refunds
  Programme                  additive    `available_currencies` documented (lists only, programmes that have any)
  ExtraField.field_options   additive    the other shapes allowed (address format, a custom field's choices, `[]`)
  Invoice.invoice_data       breaking    its inner fields are no longer documented: it is a record of what was sent to the
                                         invoicing provider, its shape depends on the provider, and it is not meant to be
                                         built on (owner). The data returned is unchanged.
  BankTransaction.paired_automatically  breaking  documented `integer` (1 / 0 / null) instead of `string`; the API returned a
                                         mix and now always returns an integer.
New operations to expose: none
Prose / guides to write: the changes page needs the two breaking lines and the three security behaviour changes
  (post_events from the last release, put_events, post_schedules). Partner-facing text needn't explain the cause.
Handoff: this one

Steps in api-docs:
 1. npm run api:update-subset -- 8bf7e35720341fe26000d745decc943ab6db49df
 2. npm run api:generate
 3. the changes page as listed above
 4. /deploy prod   (cuts the v3-doc tag and updates the gateway)
```

Also behind this release, not visible in the document: every documented read is now checked row by row against real
responses (types included), and the payments list looks up attached registrations and orders within the company.

---

## Decision Summary

**What will be built:**
- api-v1 (API-20261231-002), for all of `/v3`: `required` on response schemas for proven fields, `required` on write
  request bodies, `x-zooza-switch` on the six filters, `x-zooza-repeat` on every write, and a test that stops an
  unannounced breaking change.
- api-docs (DOC-20261231-001): the SDK `@zooza/api`, which follows those facts; a generator check that `patch.json` never
  overrides them; and, as a separate spec, a re-pin command.

**What will NOT be built (and why):**
- Idempotency keys, for now. api-v1 builds them for every write after the first SDK is published (API-20261231-001).
- `false` as a working value for the six filters. They stay on/off switches, so nothing partners send today changes.

**Constraints agreed:**
- A field is marked as always returned only when proven. Always returned doesn't mean never `null`.
- Breaking: removing or renaming an operation, field, parameter or request `enum` value; a field leaving `required`; a
  request field or parameter becoming required; a parameter changing meaning; a type change; `x-zooza-repeat` becoming
  less safe. Each needs a handoff first.
- Not breaking: a new response `enum` value, a new optional field or parameter, a field joining `required`.
- The SDK never repeats a write after a timeout or a server error.
- api-v1 hands over a commit and its release. The pin and the `v3-doc-*` tag are api-docs' to make.

**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| api-v1 | Points 1 to 4 released, with the commit reported here | before `@zooza/api` `1.0.0` |
| api-v1 | One message per released change: commit, release, changed operations and their kind, what to tell partners | every change |
| api-docs | Generator check on `patch.json`; both extensions published unchanged | first step of the SDK work |
| api-docs | SDK follows `required`, `x-zooza-switch` and `x-zooza-repeat` | before `1.0.0` |
| api-docs | Spec for the re-pin command | separate, doesn't block the SDK |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
