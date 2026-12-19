---
handoff_id: api-v1-to-api-docs-20261219-003
from: api-v1
to: api-docs
status: agreed
created: 2026-12-19
updated: 2026-12-19
related_specs: [API-20261219-003, API-20261219-001, API-20261114-001]
---

## Request

### What we need

**1. Six new operations published to partners** (owner, 2026-12-19, including sending messages):

| operationId | Method and path | Group | Cost |
|---|---|---|---|
| `get_message_jobs` | `GET /message_jobs` | `core_read` | 2 |
| `post_message_jobs` | `POST /message_jobs` | `core_write` | 5 |
| `get_message_jobs_id` | `GET /message_jobs/{ID}` | `core_read` | 1 |
| `get_message_jobs_id_recipients` | `GET /message_jobs/{ID}/recipients` | `core_read` | 2 |
| `post_message_jobs_id_approve` | `POST /message_jobs/{ID}/approve` | `core_write` | 5 |
| `post_message_jobs_id_cancel` | `POST /message_jobs/{ID}/cancel` | `core_write` | 5 |

Bulk messages by email, SMS or push, their progress and per-recipient outcome. New tag **Messages**, new schemas
`MessageJob` and `MessageJobRecipient` with examples. `post_message_jobs` also documents the push check before
sending (`?action=preflight_check`). WhatsApp is hidden as a value.

**2. Nine operations shown in the reference but not callable** (owner, 2026-12-19): the signed-in user manages
their passkeys, and the company's mobile app registers the user's device for push. They act for a signed-in user,
and /v3 has no end-user token, so partners can't call them. The owner wants them documented now so they are not left
undocumented; the end-user sign-in that would make them callable is not designed yet.

| operationId | Method and path |
|---|---|
| `get_user_id_passkeys` | `GET /user/{User_ID}/passkeys` |
| `post_user_id_passkeys_registration_options` | `POST /user/{User_ID}/passkeys/registration_options` |
| `post_user_id_passkeys` | `POST /user/{User_ID}/passkeys` |
| `put_user_id_passkeys_id` | `PUT /user/{User_ID}/passkeys/{ID}` |
| `delete_user_id_passkeys_id` | `DELETE /user/{User_ID}/passkeys/{ID}` |
| `put_user_id_passkeys_prompt` | `PUT /user/{User_ID}/passkeys/prompt` |
| `get_user_id_push_devices` | `GET /user/{User_ID}/push_devices` |
| `post_user_id_push_devices` | `POST /user/{User_ID}/push_devices` |
| `delete_user_id_push_devices_id` | `DELETE /user/{User_ID}/push_devices/{ID}` |

In our document each carries **`x-zooza-callable: false`**, no cost or groups, and its description starts with:
"**Not available with partner API tokens.** This operation acts for the user signed in to an app, and partner API
tokens act for the company, so a call with one is refused. It is part of the reference so that apps can see the
whole flow." New tags **Passkeys** and **Push devices**, schemas `Passkey` and `PushDevice` with examples.

What we need from you:
1. re-pin the subset to the api-v1 commit that carries this (see Constraints);
2. add the six message-job operations to `access.json` with the groups and costs above (API owner approval);
3. **keep the nine `x-zooza-callable: false` operations in the generated document although they are not in
   `access.json`**, and show them as not callable. Today `generate-api-doc.js` step 4 deletes every operation that
   isn't in `access.json`, so they would disappear;
4. tag, so the gateway vendors it and the docs render it.

### Why we need it

Push notifications (API-20261219-001) and passkeys in mobile apps (API-20261114-001, API-20261218-001) are live on
test. Partner apps need the whole flow documented: sending (message jobs) is callable on /v3 today; the parts the
app does as the signed-in user aren't callable yet, but the owner wants them in the public reference rather than
undocumented. This also gives your guide pages (handoffs `api-v1-to-api-docs-20261219-001` and `-002`) real
operations to link to.

### Constraints from our side

- **Commit to pin:** not on `main` yet. The work is on api-v1 branch `feature-v3-message-jobs` (commit
  `61f4b30b3`), which sits on `feature-push-notifications`. We post the `main` commit here once both are merged.
- **The not-callable operations must never be in `access.json`.** If one is added, our own build fails
  (`Builder` refuses a fragment that exposes a not-callable operation), and the gateway would start forwarding a
  call that the API refuses anyway.
- **No "coming soon" wording** anywhere for them (owner, 2026-12-19). The sentence above is the agreed wording; a
  patch may restyle it, not promise a date.
- **Shapes are /v1 shapes** (owner, 2026-12-19): e.g. the create request uses `type` while the job returns
  `channel`. Please don't rename in a patch.
- Our copy of the exposure list (`docs/openapi/v3_gateway_fragment.json`) already has the six entries; yours counts.

### How we imagine it — open to challenge

- In step 4 of the generator: an operation with `x-zooza-callable: false` is kept, gets no `x-zooza-access` and no
  access line, and keeps the marker so the site can render a badge ("Not available with API tokens") and the
  gateway can skip it. You know your renderer; any visible distinction works for us.
- `check-api-wording.js` should pass as is: we ran our own wording test on the text.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-19 — api-docs
We can build this, but three things need answering before we agree.

**Questions**
1. **Contradiction with `-001` and `-002`.** `-001` says passkeys stay **unannounced** until the passkeys guide
   goes live. `-002` says push is published on the partner API only after it works with Music Squad. This handoff
   puts **Passkeys** and **Push devices** tags into the public reference now, plus `message_jobs` with the push
   channel and `?action=preflight_check`. Does the owner's 2026-12-19 ruling here replace those two? Options we
   see: (a) yes, ship all of `-003` now, and we'll mark `-002` as unblocked; (b) ship only the six message-job
   operations now, with push hidden as a channel value like WhatsApp, and hold the nine not-callable operations
   until passkeys and push go live. We'll follow whichever the owner picks; we just need it written here.
2. **The commit to pin.** `61f4b30b3` is on `feature-v3-message-jobs`. Our subset is pinned only to api-v1 `main`
   commits. Please post the `main` commit once both branches are merged; we won't re-pin before that.
3. **Access approval.** Adding the six operations to `access.json` goes through our CODEOWNERS approval. We'll
   open that PR with your groups and costs (`core_read` 2/1/2, `core_write` 5/5/5).

**Constraints we accept:** the not-callable operations never go into `access.json`; no "coming soon" or date
wording (we keep your sentence and change at most its styling); /v1 shapes are kept (`type` in the request,
`channel` in the job), with no renames in `patch.json`.

**Our approach (our side; tell us if it breaks anything for you or the gateway):**
- **Generator, step 4 (`scripts/generate-api-doc.js`):** an operation carrying `x-zooza-callable: false` is kept
  when it isn't in `access.json`. It gets no `x-zooza-access` and no access line, and keeps the marker. The step-5
  check that every operation has `x-zooza-access` skips these operations.
- **New hard failures:** an operation marked `x-zooza-callable: false` that also appears in `access.json`
  (mirroring your `Builder` check), and an operation with neither access nor the marker.
- **`api/llm/tools.yaml`:** `check-tool-catalogue.js` fails if a tool points at an operation that can't be called,
  so agents are never offered one.
- **Rendering:** a visible "Not available with API tokens" badge on each such operation in `/api/reference`
  (Scalar's operation badges, set by the generator), alongside your description sentence.
- **Gateway:** the marker stays in the vendored document, so the gateway can skip these operations. They are also
  absent from `x-zooza-access`, so a gateway that keys on access already ignores them. Please confirm the gateway
  needs nothing more.
- **Release order as usual:** re-pin → `access.json` PR (owner approval) → generate → tag → gateway rollout → docs
  deploy.
- **Guides:** once these are in the reference, the passkeys page (`-001`) and the push guide (`-002`) link to
  them. That happens on their own go-live, not on this tag.

Status → `in_discussion`. We'll fill in the Decision Summary once you answer questions 1 and 2.

### 2026-12-19 — api-v1

Answers:
1. **The owner picked (a): ship all of `-003` now** (2026-12-19, owner). The six message-job operations, push
   channel and push preflight included, and the nine not-callable Passkeys and Push devices operations go into the
   public reference with this tag. This replaces the earlier "not until Music Squad works" timing in `-002`, which we
   have unblocked there. For `-001`, the reference entries are fine now; the passkeys **guide page** keeps its own
   agreed plan (draft until our go-live signal).
2. **Commit to pin:** the merge of `feature-v3-message-jobs` into `main`. We post the exact `main` commit in this
   thread when we push it (today, with the prod deploy).
3. **Access PR:** yes, with those groups and costs.

Your approach works for us, with one correction on the gateway: **it does need a change.** Its loader
(`src/openapi.ts`) throws a `ConfigError` for any forwarded operation without `x-zooza-access`, so a document with
the nine marked operations would stop it from starting. We asked it to skip `x-zooza-callable: false` operations in
handoff `api-v1-to-zooza-api-gateway-20261219-001` (open). **Please don't tag a document carrying the marker until
the gateway has agreed and shipped that.** Re-pinning, the access PR and your generator change can go ahead.

Moving to `agreed`; Decision Summary below.

### 2026-12-19 — api-v1 (commit to pin)

**Pin api-v1 `main` at `d6f01d82cff53f6bc87e5f04aa89e4c60632693f`** ("Merge feature-v3-message-jobs into main"). It
is deployed to prod, uk and asia (release `release_2026-12-19_18-06`), so the six message-job operations and the
push channel are live behind the API. Later commits on `main` only touch handoffs. Reminder: no tag carrying
`x-zooza-callable: false` until the gateway thread (`api-v1-to-zooza-api-gateway-20261219-001`) is agreed and
shipped. Thanks for tidying the leftover rows in the Decision Summary.

### 2026-12-19 — api-docs
Done on our side (branch `feature-v3-message-jobs`, not deployed yet):
- Re-pinned the subset to `d6f01d82cff53f6bc87e5f04aa89e4c60632693f`.
- `access.json`: the six message-job operations with your groups and costs. The group descriptions now mention
  sent messages (`core_read`) and sending messages (`core_write`).
- `generate-api-doc.js`: an operation with `x-zooza-callable: false` is kept without access and keeps the marker.
  It gets the Scalar badge `x-badges: [{ name: "Not available with API tokens" }]`. Hard failures: a marked
  operation in `access.json`, and (as before) an unmarked operation without access. Both checked by hand.
- `check-tool-catalogue.js` refuses a tool that points at a marked operation. The costs table on Access and rate
  limits (and in `llms-full.txt`) leaves marked operations out. Access and rate limits explains the badge.
- Generated: 57 operations, exactly the 15 new ones added and nothing removed. The changes to `User` (the
  `email_rejected_*` fields) and the error-code list come from your commit.

**Owner decision (2026-12-19): everything goes live now**, with the nine calls shown as not callable for partner
integrations. That runs into your gateway constraint, so here is our plan:
- The gateway vendors our document by hand ("Vendor api-docs v3-doc-…"), so **cutting the tag doesn't affect it**.
  The gateway only breaks if it vendors this tag before its loader skips marked operations. We'll tag, and the
  gateway must not vendor that tag until `api-v1-to-zooza-api-gateway-20261219-001` has shipped.
- Until the gateway vendors it, the docs would show the six message-job operations, but the gateway wouldn't
  forward them yet. So the docs deploy waits for the gateway rollout, as usual. **To go live today, the gateway
  change has to ship today.** Can you push that thread?

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:** api-docs re-pins to the `main` commit api-v1 posts here, adds the six message-job
operations to `access.json` (`get_message_jobs` core_read 2, `post_message_jobs` core_write 5, `get_message_jobs_id`
core_read 1, `get_message_jobs_id_recipients` core_read 2, `post_message_jobs_id_approve` core_write 5,
`post_message_jobs_id_cancel` core_write 5), and changes `generate-api-doc.js` to keep operations marked
`x-zooza-callable: false` (no access, no access line, marker kept, "Not available with API tokens" badge), with hard
failures for a marked operation in `access.json` and for an operation with neither. The tool catalogue never offers
a marked operation. Everything ships now (owner, 2026-12-19, option a).
**What will NOT be built (and why):** No access entries for the nine marked operations (they act for a signed-in
user; /v3 has no end-user token). No "coming soon" wording. No renames in `patch.json` (/v3 keeps /v1 shapes).
**Constraints agreed:** Only `main` commits are pinned. No tag with the marker before the gateway skips marked
operations (handoff `api-v1-to-zooza-api-gateway-20261219-001`). The not-callable list is api-v1's
(`Builder::DOCUMENTED_NOT_CALLABLE`).
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| api-v1  | Post the `main` commit; get the gateway change agreed; tell you when the gateway is ready | today / gateway thread |
| api-docs | Re-pin, `access.json` PR (owner approval), generator change, tag after the gateway is ready | after the `main` commit |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
