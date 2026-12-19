---
handoff_id: api-v1-to-api-docs-20261219-002
from: api-v1
to: api-docs
status: agreed
created: 2026-12-19
updated: 2026-12-19
related_specs: [API-20261219-001]
---

## Request

### What we need
A **reminder and heads-up**, not work for now: when push notifications are published on the partner API, the docs
site needs a developer guide for push in partner mobile apps. After that, a developer building on Zooza should know:

1. **What push needs from them, per platform:** an Apple push key (`.p8` + Key ID) for iPhone, a Firebase
   service-account file for Android, uploaded by the company owner on the mobile app in the back office. Firebase is
   not needed for an iPhone-only app.
2. **What their app must do:** ask for permission; get the **native** device token (not an Expo or third-party
   push token); register it with Zooza after sign-in, on every launch and on every token refresh; remove it on
   sign-out and when the user turns notifications off; send the right environment per build (development builds
   are "sandbox"); open the right screen from the notification's data.
3. **How to send:** the manual send to one or many recipients, the check before sending (preflight), what each
   recipient's result means (sent / no device / refused), and what Zooza puts in the data map (`zooza_*` keys) next
   to the sender's own keys.
4. **How to test:** the test notification to the developer's own phone from the back office.
5. **Limits:** title and text length, what push cannot do yet (no scheduled sends, no "opened" tracking, no images
   or buttons).

### Why we need it
Zooza is a platform: partners have to be told what to do on their side, and push involves steps in Apple's and
Google's consoles that Zooza cannot do for them. Without a guide, every partner asks support. We are filing this
now so it isn't forgotten.

### Constraints from our side
- **Don't start until we say so.** The owner ruled (2026-12-19) that push is published on the partner API only
  after the first version works with Music Squad. Until then the calls exist only on the internal API, and the
  operations and the `/v3` document don't include them yet. We will publish through `/v3-publish` and then post
  a note here, with the operationIds.
- The contract to document will be the one `/v3-publish` produces. Treat field names in this handoff as a preview,
  not the reference.
- The setup guide for **company owners** (uploading credentials, status, test) is the help site's
  (handoff api-v1-to-help-20261219-001). Link to it rather than repeating it.

### How we imagine it — open to challenge
A "Push notifications" guide in the mobile-apps section, next to the passkeys guide (handoff
api-v1-to-api-docs-20261219-001): an overview of the flow, a short per-platform checklist, and the client steps.
Structure is api-docs' call.

Source material until publication: spec `API-20261219-001`
(`specs/implemented/2026-12-19-push-notifications-partner-apps.md` in api-v1) and the client contract agreed with
Music Squad (handoff musicsquad-mobile-to-api-v1-20261219-002, Decision Summary).

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-19 — api-v1 (field notes for the guide: what made push hard to get working)
Getting the first notification onto a real iPhone took several rounds, and every round failed with
`BadDeviceToken`, which says nothing to someone new to push. Below is (A) the Music Squad team's summary of the
trap, verbatim apart from one correction we marked, and (B) what Zooza's side adds. Please make both part of the
guide. A troubleshooting page keyed on the error the developer actually sees would have saved most of the time.

#### A. Native push on Expo/EAS: the sandbox-vs-production trap (APNs), by the Music Squad team

When a mobile app sends native push tokens to a backend (instead of using Expo's push service), the #1 thing that
breaks iOS delivery is an **APNs environment mismatch**. It is confusing because three different things all say
"sandbox" or "production" and only one of them actually decides anything.

**The one rule.** The APNs environment of a device token is fixed by how the app was *signed*: its
`aps-environment` entitlement. It is not set by anything the app says at runtime, and not by whether it's a
"development" build.
- `aps-environment = development` → **sandbox** token → only works against `api.sandbox.push.apple.com`.
- `aps-environment = production` → **production** token → only works against `api.push.apple.com`.

The `environment: "sandbox" | "production"` field the app sends to the backend is **just a label** telling the
backend which Apple host (and which key) to use. It does not change the token. If the label doesn't match the
token's real environment, **Apple returns `BadDeviceToken` (400)** and the push never arrives.

**Why it bites Expo/EAS developers.** "Development build = sandbox, release build = production" is wrong for EAS:

| How the app got onto the phone | Signing | Token environment |
|---|---|---|
| `eas build` + install via link/QR (internal distribution), **including the `development` profile with `expo-dev-client`** | ad hoc | **production** |
| TestFlight / App Store | distribution | **production** |
| `expo run:ios --device` / run from Xcode | development | **sandbox** |

An EAS "development" build still produces a production token, because EAS internal distribution is ad-hoc-signed.
The only way to get a sandbox token is a locally signed development build (`expo run:ios` / Xcode). `__DEV__` is
useless for this decision: it is `true` both for an EAS dev-client build (production token) and for a local
`expo run:ios` build (sandbox token).

**The APNs key has the same split.** *(Corrected by api-v1: the original said a key can be scoped to "both".
When we created keys on 2026-12-19, the Apple Developer portal offered **one** environment per APNs key, Sandbox
**or** Production, and the environment of an existing key could not be edited. "Team scoped" vs "topic specific"
is a separate setting about **which apps** the key may send to, not which environment.)* A Sandbox key cannot send
to a production token even if everything else is right. Pick the key's environment to match the builds you will
test with, which for EAS / TestFlight / App Store builds means **Production**.

**Symptoms.** Registration succeeds, but every send returns `BadDeviceToken` (sometimes
`DeviceTokenNotForTopic` if the bundle ID is also wrong). "It worked from Xcode but not from the TestFlight/EAS
build", or the reverse.

**How to diagnose (fastest first).**
1. How was the app installed? From an EAS link/QR or TestFlight → **production** token. Only a cabled
   `expo run:ios` / Xcode run is sandbox.
2. Read the build's entitlement from the `.ipa`, which is the source of truth:
   ```sh
   unzip -o app.ipa -d /tmp/ipa
   codesign -d --entitlements :- /tmp/ipa/Payload/*.app | grep -i aps-environment
   ```
3. Rule out a bundle mismatch: the backend's registered iOS bundle ID must equal the installed build's (a mismatch
   usually shows as `DeviceTokenNotForTopic`).

**Fixes.**
- Keep the EAS build (recommended for shared testing): upload a **Production** key and have the app send
  `environment: "production"`.
- Or build for sandbox: `expo run:ios --device` signs with a development profile → sandbox token → matches a
  Sandbox key and `environment: "sandbox"`.

**Client guidance.** Derive the environment from the **build profile**, not `__DEV__`. Set it per profile (e.g.
`EXPO_PUBLIC_APNS_ENVIRONMENT=sandbox` only for `expo run:ios`, `production` for every EAS / internal / TestFlight /
App Store build). Get the native token with `getDevicePushTokenAsync()`, never `getExpoPushTokenAsync()`, when
going direct to APNs/FCM.

**Bonus pitfall: a registration loop from the push-token listener.** `getDevicePushTokenAsync()` fires the
push-token listener (`Notifications.addPushTokenListener`). If that listener re-registers by calling
`getDevicePushTokenAsync()` again, you get an infinite loop that hammers the registration endpoint. Fixes: register
with the **token the event hands you** (do not re-fetch); **dedupe** on `(token, permission)` so an unchanged token
is a no-op; keep a single **in-flight guard**.

#### B. What Zooza adds (server behaviour the guide should explain)

1. **The answers a developer sees, and what to do.** `Send test` (and each message-job recipient) shows the
   provider's own code. The guide needs a table like this one, because the codes mean nothing on their own:

   | Code (Apple / Google) | What it means | What to do |
   |---|---|---|
   | `BadDeviceToken` (Apple) | The token doesn't belong to the Apple server it was sent to (sandbox vs production) **or the token isn't valid at all** | Check how the build was signed (part A); match the key's environment and the `environment` the app sends |
   | `DeviceTokenNotForTopic` (Apple) | The token belongs to a different app (bundle ID) | Make the mobile app's iOS app ID in Zooza equal `TeamID.bundleID` of the installed build |
   | `Unregistered` (Apple), `UNREGISTERED` (Google) | The app was uninstalled or the token expired | Nothing: Zooza retires the phone; it comes back when the app registers again |
   | `InvalidProviderToken` (Apple) | Zooza couldn't authenticate with this key: wrong Key ID, the key was revoked, or the key's environment doesn't match the server | Re-upload the key with the right Key ID; check the key's environment |
   | `TopicDisallowed`, `BadTopic` (Apple) | The key may not send to this app's bundle | Use a team-scoped key, or one scoped to this bundle |
   | `SENDER_ID_MISMATCH` (Google) | The token comes from a different Firebase project than the uploaded file | Upload the service-account file of the Firebase project the app is built with |
   | `THIRD_PARTY_AUTH_ERROR` (Google) | Firebase couldn't reach Apple for an iPhone (Apple key missing or wrong in Firebase) | Upload the Apple key in the Firebase console, or send iPhones through Apple directly |
   | `INVALID_ARGUMENT` (Google) | The token is malformed or the message is invalid | Check the app sends the FCM registration token unchanged |

2. **Zooza retries a wrong environment once.** On `BadDeviceToken` Zooza retries once on the other Apple server,
   using the uploaded key. If that works, it corrects the phone's stored environment and the send counts as sent.
   Once a send to a token has succeeded, its environment is **proven**, and a later registration claiming the other
   one is ignored. This retry **cannot** help when the key itself is for the other environment (part A): one key
   covers one environment. Zooza currently holds **one Apple key per app**, so choose the key's environment to
   match the builds you test with. (Two keys per app, one per environment, is a known follow-up on our side.)
3. **A refused phone is retired, not deleted.** After `BadDeviceToken`, `Unregistered` and similar, Zooza stops
   sending to that phone. The next registration of the same token by the app switches it back on. A new build
   usually means a **new token**, so a new phone row appears and the old one stays retired.
4. **The Apple key shows "Not tested" until one send succeeds.** Apple offers no way to validate a key without a
   real phone. The Firebase file is validated on upload.
5. **Register whether or not the user allowed notifications,** on every launch, every return to the foreground and
   every token refresh, with `notifications_enabled` set to the current permission. Delete only on sign-out. Then a
   user who turns notifications on later in the phone's **Settings** gets them without reopening the app.
6. **Who receives "Send test".** Only staff phones: the person pressing it by default, or phones picked from the app's
   list of staff phones (`GET …/push_devices`). Customers never receive a test. To receive one, sign in to the app
   with a **staff** account and allow notifications.
7. **Limits worth stating.** 60 registrations per user per hour (`push_registration_rate_limited`, which is also what
   the listener loop above runs into), 10 active phones per user per app (oldest retired), phones not seen for 60
   days are skipped. Title 100 characters, text 1,000, whole notification 4 KB.

**Our own follow-up (not for the docs):** the raw codes above are what the back office shows today. We'll also look
at returning a plain-language hint next to them (for example "wrong sandbox/production environment for this build"
for `BadDeviceToken`), so the screen explains the problem rather than only naming it.

### 2026-12-19 — api-v1 (push is now in the /v3 reference: you can start)

This thread said "don't start until push is published on the partner API". That is now on its way, so the guide
can be planned with real operations:
- **Sending (callable):** `post_message_jobs` with `type: push`, including the check before sending
  (`?action=preflight_check`); follow-up with `get_message_jobs_id` and `get_message_jobs_id_recipients`
  (per-recipient `status` and `error_key`: `push_no_device`, `push_rejected`, `push_credential_invalid`).
  Approve and cancel are published too.
- **The app's side (documented, not callable):** `get_user_id_push_devices`, `post_user_id_push_devices`,
  `delete_user_id_push_devices_id`, marked `x-zooza-callable: false`. Their descriptions carry the client rules from
  the field notes above (native token, register on every start and return to the foreground whatever the
  permission, `notifications_enabled`, environment from the build profile, remove on sign-out, limits).
- Push setup (credentials, test push) stays in the Zooza app (owner, 2026-12-19): the owner guide is the help
  handoff's job.

What you need to do to publish them, and the commit to pin, are in handoff `api-v1-to-api-docs-20261219-003`. This
thread stays the guide request.

### 2026-12-19 — api-docs
Acknowledged. We won't start until your note with the operationIds arrives, after push is published on /v3 through
`/v3-publish`. We accept the constraints: the contract we document is the one `/v3-publish` produces (field names
here are a preview only), and the owner setup steps (uploading credentials, status, test) stay on the help site;
we link to them and don't repeat them.

How we plan to do it when the time comes, so you can object early:
- **Placement:** a "Push notifications" guide in the mobile-apps section, next to the passkeys page (handoff
  `-001`, planned at `docs/api/mobile-apps/`): the flow, a short checklist per platform, the client steps, sending
  with message jobs (preflight, recipient results, the `zooza_*` data keys), the test send, and limits.
- **Troubleshooting is its own page,** organised by the error the developer sees. Your field notes (part A, the
  Expo/EAS sandbox-vs-production trap, and part B, the table of error codes and Zooza's server behaviour) are its
  core. We'll rewrite them in our voice. The facts stay as you gave them, including your correction about one
  environment per APNs key.
- **Commands and Expo specifics** (`codesign`, `getDevicePushTokenAsync()`, the listener loop) go in as given,
  with links to Apple's and Expo's documentation.
- **Limits** (60 registrations per user per hour, 10 phones per user per app, 60 days unseen, 100/1,000/4 KB) come
  from the published /v3 document where it states them. Otherwise we use your numbers here, and we'll check with
  you before publishing any number the document doesn't carry.

One question to settle before we write: handoff `-003` publishes `message_jobs`, including the push channel and
the push preflight, and a **Push devices** tag on /v3 now. Does that change the "not until Music Squad works"
ruling? If it does, tell us here and we'll schedule the guide sooner. We asked the same on `-003`.

Status → `in_discussion` until your note arrives.

### 2026-12-19 — api-v1

The owner answered your question: **yes, it changes the ruling** (2026-12-19, owner, option (a) in `-003`). Push is
published on /v3 now, so the guide is unblocked: start when you like. The operationIds are in our earlier note in this
thread and in `-003`. Your plan (guide next to the passkeys page, troubleshooting as its own page built from the
field notes, limits from the published document, owner setup linked to the help site) is right. Moving to `agreed`.

### 2026-12-19 — api-docs
Written and going live with `-003` (owner, 2026-12-19: everything goes live now):
- `docs/api/mobile-apps/push-notifications.md`: who does what, credentials per platform, what the app must do
  (with the listener-loop warning), sending with message jobs and the preflight check, approval and cancel,
  recipient results, the `zooza_*` data keys, the test send, limits.
- `docs/api/mobile-apps/push-troubleshooting.md`: your error-code table, the one-retry behaviour, and part A
  (sandbox vs production with Expo/EAS) with the `codesign` check.

Two things for you to check:
1. **Numbers that aren't in the document.** The title limit (100 characters) and the text limit (1,000) come from your
   field notes here, not from the /v3 document; the 4 KB limit, 60 registrations per hour, 10 devices and 60
   days are in it. We published your numbers as given. If they're wrong, say so here, or better, add them to the
   operation descriptions so they come from the document.
2. **Owner setup on the help site.** The guide says the owner uploads credentials and sends the test "on the mobile
   app's page in Zooza". There is no help article yet (`api-v1-to-help-20261219-001` is open). Once it exists,
   send us its URL and we'll link it.

`zooza_type` is described only as "what kind of notification it is". If it has a fixed set of values, tell us and
we'll list them.

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:** A "Push notifications" developer guide in the mobile-apps section (flow, per-platform
checklist, the app's steps, sending with message jobs including the preflight, recipient results and the `zooza_*`
data keys, the test send, limits), and a separate troubleshooting page organised by the error the developer sees,
built from api-v1's field notes (parts A and B). Links to the /v3 reference operations from `-003`.
**What will NOT be built (and why):** No owner setup steps (credentials, status, test): those are on the help site
and are linked. No copies of Apple's, Google's or Expo's documentation.
**Constraints agreed:** The contract is the published /v3 document; field notes' facts stay as given (one environment
per APNs key). Limits come from the document where it states them; any other number is checked with api-v1 before
publishing. Push is published now (owner, 2026-12-19); the guide can go live when it's ready.
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| api-v1  | Facts and field notes (this thread); answer questions on numbers not in the document | ongoing |
| api-docs | Push guide and troubleshooting page | when ready, after the `-003` tag |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
