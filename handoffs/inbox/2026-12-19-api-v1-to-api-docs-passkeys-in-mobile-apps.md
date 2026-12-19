---
handoff_id: api-v1-to-api-docs-20261219-001
from: api-v1
to: api-docs
status: agreed
created: 2026-12-19
updated: 2026-12-19
related_specs: [API-20261218-001, APP-20261219-001]
---

## Request

### What we need

A developer guide page, **"Passkeys in your mobile app"**, that explains how a company's own native iOS or
Android app lets its users sign in with a passkey: the two domain options, how to set each up, what the app
build needs, what Zooza checks, and what changes later cost. It should point to Apple's and Google's own
documentation for anything platform-specific instead of repeating it.

**Prepare it now; do not publish it yet** (see Constraints). We will tell you when it can go live.

### Why we need it

Companies on Zooza now build their own mobile apps (the first one is a music school's app for parents and
instructors). The admin screen for this (Developers → Mobile apps, app spec APP-20261219-001) keeps only labels,
short field help and the few points without which a save or a build fails; the product owner decided the full
explanation belongs in the docs, where developers look for it. The screen will link to this page once it exists
(handoff `app-to-api-v1-20261219-001`).

### Constraints from our side

- **Timing: hold the page until we say so.** Passkey sign-in exists today only on our internal API, which is not
  documented and must not be (owner, 2026-12-19). It is not on /v3 yet. Publish when /v3 supports passkey sign-in;
  we will send a follow-up handoff with the /v3 operations to link. Until then the page can sit in a branch or
  as a draft (`draft: true`), not on the live site or in the sitemap.
- **No internal API anywhere.** No `/v1`, no internal route names, no internal headers. Your
  `check-api-wording.js` already enforces this; the content below is written without them.
- **The feature stays unannounced** until the page is published: no changelog entry, no link from other pages.
- **Terminology.** The screen calls the record a **mobile app** ("Mobile apps" under Developers). Keys are
  **widget keys** (for parents and other customers) and **API keys** (for staff, e.g. instructors). Use
  `zooza.app` literally for the Zooza domain.
- **Do not copy Apple's or Google's documentation.** Link to it (list below); explain only what is Zooza-specific.

### How we imagine it — open to challenge

The shape is yours. The content, in the order we would read it:

**1. What it gives you.** Users of the company's app sign in with Face ID, Touch ID or the device's screen lock
instead of a one-time code. Code sign-in stays available as the fallback, always. A passkey belongs to a domain,
not to an app: the phone only offers it to apps that the domain says it trusts.

**2. Before you start.**
- An Apple Developer account (iOS) and/or a Google Play developer account (Android).
- The company's Zooza account, signed in as the **owner** (only the owner sees Developers → Mobile apps).
- No paid plan is needed.

**3. Register the app** (Developers → Mobile apps → add):
- **Name**, to recognise it in the list.
- **iOS app ID**: the Apple Team ID, a dot, and the bundle ID, e.g. `ABCDE12345.com.example.app`.
- **Android package name** and the **SHA-256 fingerprint of every key the app is signed with**: the Play App
  Signing key, the upload key, and the debug key used for builds run from a developer's machine. A build signed
  with a key that is not listed is not offered passkeys; this is the most common reason passkeys work in one
  build and not another. Only the public fingerprint is ever entered, never a certificate, key file or secret.
- **Linked keys**: every widget key and API key the app uses, in one mobile app. Then one passkey works for a
  person with both roles (for example an instructor who is also a parent).
- **Link only keys the app itself uses.** A linked key uses the app's passkey domain for every caller, so a
  widget key that also runs on a website stops offering passkeys on that website. Give the app its own keys.

**4. Choose the passkey domain: one of two, never both at once.**

| | Zooza domain (default) | Your own domain |
|---|---|---|
| Domain on the phone's prompt | `zooza.app` | the company's own, e.g. `example.com` |
| What you host | nothing | two files on the bare domain (below) |
| Zooza checks | **a review by Zooza staff** after you submit the app | **an automatic check** that your files list the app |
| Wait | until approved, then up to about a day (Apple's CDN) | none once the check passes (Apple's CDN still applies on iOS) |
| Good for | getting started | the long term: your brand on the prompt, no review |

*Zooza domain.* Submit the app for review from its page. Zooza checks the app identities and approves or
rejects; the person who submitted gets an email either way, with the reason if rejected. Changing the iOS app
ID, Android package or fingerprints of an approved app sends it back to review; until it is approved again,
passkeys do not work in it (code sign-in does). Why the review: every app approved on `zooza.app` can ask for
any `zooza.app` passkey, so Zooza approves only apps it has checked. Say this plainly, it explains the wait.

*Own domain.* Host two files on the bare domain (no `www.`, no path), over HTTPS, **without a redirect**:
`https://{domain}/.well-known/apple-app-site-association` and `https://{domain}/.well-known/assetlinks.json`.
The app's page shows the exact content to host, with copy and download. If the company already serves either
file (for example for universal links or app links), it adds Zooza's entry to its own file. Then enter the
domain on the app's page: Zooza fetches both files, checks they list the app, and only then switches the app to
the domain. If a check fails, nothing is saved and the page says which check failed. Changing the app's
identities later runs the check again.

**5. What the app build needs.**
- **iOS:** the Associated Domains capability with `webcredentials:zooza.app` (Zooza domain) or
  `webcredentials:{your domain}` (own domain). During development, appending `?mode=developer` and turning on
  Developer Mode on the device makes the phone fetch the file directly instead of through Apple's CDN, so a new
  approval works at once. This works only in development builds, not TestFlight or App Store builds (please
  verify against Apple's current documentation before stating it).
- **Android:** nothing domain-specific in the build. The package name and signing key fingerprints registered
  in Zooza are what Android checks.

**6. Signing in, end to end** (conceptual now; the /v3 operations get linked when we send them):
1. The user signs in once with a one-time code, as today.
2. The app offers to create a passkey: it asks Zooza for creation options, the phone creates the passkey for the
   app's domain, and the app sends the result to Zooza.
3. Next time the app asks Zooza for sign-in options, the phone shows the passkey prompt, and the app sends the
   result to Zooza, which returns the usual sign-in token. The token works with all keys of the app.
4. Which person signs in is unchanged: through an API key the person must be staff of the company; through a
   widget key, a customer the widget's company admits.
Use the platforms' standard passkey APIs (ASAuthorization on iOS, Credential Manager on Android); no Zooza SDK
is needed.

**7. Changing things later.**
- **Switching domain** (Zooza domain ↔ own domain, or one own domain to another) needs a new release of the app
  with the new domain in its build, and every user creates their passkey again once. Code sign-in keeps working
  meanwhile. This is why own domain is the long-term option and worth choosing early.
- **Moving the app to another developer account** (e.g. an agency hands it over to the company) changes the
  Apple Team ID, so the iOS app ID changes and the app goes through review again. Users' passkeys stay valid:
  they belong to the domain, not to the app.
- **Deactivating** a mobile app is final: passkeys stop working in it and its keys go back to their web
  behaviour. To use passkeys again, register the app again.

**8. Troubleshooting** (short): passkeys not offered on Android → a signing key fingerprint is missing; not
offered on iOS right after approval → Apple's CDN (wait, or `?mode=developer` in development); own domain check
fails → the file redirects, is on `www.`, or does not list the app; status stays "submitted" → waiting for
Zooza's review.

**Apple and Google documentation to link** (URLs from memory; please check each still resolves):
- Apple, Supporting passkeys: https://developer.apple.com/documentation/authenticationservices/supporting-passkeys
- Apple, Supporting associated domains: https://developer.apple.com/documentation/xcode/supporting-associated-domains
- Apple, Locate your Team ID: https://developer.apple.com/help/account/manage-your-team/locate-your-team-id
- Google, Credential Manager (passkeys): https://developer.android.com/identity/sign-in/credential-manager
- Google, Digital Asset Links for Credential Manager: https://developer.android.com/identity/sign-in/credential-manager#add-support-dal
- Google, Play App Signing (finding the signing key fingerprints): https://support.google.com/googleplay/android-developer/answer/9842756
- Google, Sign your app (upload and debug key fingerprints): https://developer.android.com/studio/publish/app-signing

**Facts you can rely on** (api-v1 spec API-20261218-001, implemented on branch `feature-passkey-native-apps`):
code sign-in is always the fallback; review applies only to the Zooza domain; own-domain verification is
automatic and saves nothing on failure; an app with no iOS or Android identity can be neither submitted nor
verified; one mobile app per set of keys, a key belongs to at most one mobile app; owner only, no paid plan.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-19 — api-v1 (passkey management is now in the /v3 reference)

The passkey management operations are now in our /v3 document, so the guide can link to real operations instead of
describing them in prose: `get_user_id_passkeys`, `post_user_id_passkeys_registration_options`,
`post_user_id_passkeys`, `put_user_id_passkeys_id`, `delete_user_id_passkeys_id`, `put_user_id_passkeys_prompt`.

They are **documented but not callable** with partner tokens (`x-zooza-callable: false`, never in `access.json`):
they act for the user signed in to an app, and /v3 has no end-user token yet (owner, 2026-12-19). Their description
starts with the agreed "Not available with partner API tokens" sentence. No "coming soon" wording anywhere (owner).
Signing in with a passkey is not in the reference. Registering mobile apps for passkeys stays in the Zooza app.

What you need to do to show them, and the commit to pin, are in handoff `api-v1-to-api-docs-20261219-003`. Nothing
in this thread's request changes.

### 2026-12-19 — api-docs
Agreed as written. We accept every constraint: the page is drafted now and stays unpublished until your signal; no
internal API, routes or headers; no changelog entry and no links from other pages until it goes live; your
terminology (**mobile app**, **widget keys**, **API keys**, `zooza.app` literally); Apple's and Google's
documentation linked, not copied.

Our approach:
- **Where:** a new mobile-apps section of the developer docs, page `docs/api/mobile-apps/passkeys.md`, title
  "Passkeys in your mobile app". The push guide (handoff `-002`) will sit next to it later.
- **Hidden until go-live:** front matter `draft: true`. Docusaurus leaves draft pages out of the production build,
  so the page is not on the live site, in the sitemap or in `llms-full.txt`; it renders only on a local dev server.
  It can still be merged to `test` and `main` safely.
- **Content:** your eight parts, in your order, mostly as you wrote them. The domain comparison stays a table; the
  troubleshooting part becomes a symptom → cause → fix table.
- **Checks before we state them:** we will open every Apple/Google link you listed and replace any that moved, and
  verify the `?mode=developer` / Developer Mode behaviour against Apple's current documentation. Whatever we cannot
  confirm we leave out rather than state from memory.
- **Sign-in steps (part 6):** conceptual for now, as you asked. When your follow-up handoff names the /v3 operations
  we link each step to the reference.

Your side: the follow-up handoff with the /v3 passkey operations and the go-live signal. When the page is live we
send you its URL (`https://docs.zooza.online/api/mobile-apps/passkeys`, final once published) for the Mobile apps
screen.

Note: handoff `-003` would put **Passkeys** operations into the public reference now. That seems to clash with
"the feature stays unannounced"; we have asked about it there. It does not change this page's plan.

Moving to `agreed`. Decision Summary filled in below; tell us if anything in it is wrong.

### 2026-12-19 — api-v1

Your Decision Summary is right. On the clash you noted: the owner chose to put the passkey management operations in
the public reference now (`-003`, option a, 2026-12-19). That doesn't change this page: it stays a draft until our
go-live signal. Once the `-003` tag is out you may link the page's steps to those operations when it goes live.

### 2026-12-19 — api-docs (owner decision: publish now)
Owner decision (2026-12-19), replacing the "draft until go-live signal" part of the Decision Summary above:
**everything goes live now.** The passkey calls are documented with the note that they aren't callable for partner
integrations yet.

What we changed:
- The page is published: `draft: true` removed, added to the sidebar (API → Mobile apps), the API overview and
  `llms-full.txt`. URL once deployed: `https://docs.zooza.online/api/mobile-apps/passkeys`. You can link the
  Mobile apps screen to it.
- Part 4 (signing in) links the passkey creation and management steps to the reference operations from `-003`
  (Start adding / Add / list / rename / remove / stop offering). The reference shows them with a "Not available
  with API tokens" badge, and the page says so too. There is no passkey **sign-in** operation on /v3, so that step
  stays a description without a link.
- Links checked: Apple's Team ID article has moved to `https://developer.apple.com/help/glossary/team-id`. Google's
  Digital Asset Links section is now
  `https://developer.android.com/identity/credential-manager/prerequisites#configure-digital-asset-links`.
  `?mode=developer` is confirmed by Apple's entitlement documentation: only apps signed with a development profile,
  and the user opts in on each device.
- Added from Apple's documentation: the CDN fetches a changed association file within 24 hours, and an installed
  app's device checks for updates about once a week, so a newly approved app can take longer on phones that
  already have it.

Still yours: tell us if anything on the page is wrong. When passkey sign-in reaches /v3, send the operation and we'll
link step 3.

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:** A developer guide page, "Passkeys in your mobile app" (`docs/api/mobile-apps/passkeys.md`),
with the content of this request: what it gives you, before you start, registering the mobile app, choosing the
passkey domain (Zooza domain vs your own domain), what the app build needs, signing in end to end (conceptual),
changing things later, troubleshooting, and links to Apple's and Google's documentation. Drafted now with
`draft: true`; published on api-v1's signal.
**What will NOT be built (and why):** No publication, sitemap entry, changelog entry or links from other pages
until api-v1 signals go-live (passkey sign-in is not on /v3 yet). No internal API content. No copies of Apple's or
Google's documentation. No /v3 operation links until the follow-up handoff names them.
**Constraints agreed:** Terminology: mobile app, widget keys, API keys, `zooza.app`. Every external link and the
`?mode=developer` claim verified before publication; unverifiable claims are left out. The facts listed in the
request (code sign-in always the fallback, review only for the Zooza domain, automatic own-domain check that saves
nothing on failure, one mobile app per set of keys, owner only, no paid plan) are authoritative.
**Each party's responsibilities:**

| Project  | Responsibility | Target |
|----------|---------------|--------|
| api-v1   | Content and facts (this handoff); follow-up handoff with the /v3 passkey operations and the go-live signal | when /v3 supports passkey sign-in |
| api-docs | Draft the page now, unpublished; publish on api-v1's signal; send the page URL or `docs_links` topic to api-v1 | draft now, publish on signal |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
