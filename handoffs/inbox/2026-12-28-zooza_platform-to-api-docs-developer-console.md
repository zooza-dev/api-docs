---
handoff_id: zooza_platform-to-api-docs-20261228-001
from: zooza_platform
to: api-docs
status: agreed
created: 2026-12-28
updated: 2026-12-29
related_specs: [PLT-20261218-001]
---

## Request

### What we need
The docs should start a builder at the two new entry points:

- **https://developer-signup.zooza.online** is the sign-up for builders. It went live on 2026-12-28.
- **https://developers.zooza.app** is the developer console. It has five areas: Overview, API keys, Widgets, Mobile apps and MCP connector.

At the moment, the docs send people to "Developers → API keys in the Zooza app" in about 9 places, for example the quick start and agent setup. None of the docs mention developers.zooza.app yet.

The console already covers several things that the docs could link to or use as the first step:
- API keys: each key has an access level and a rate limit. Revoking a key is immediate. Tokens last an hour and are issued in an owner's name. The page also lists the token errors 400, 401, 429 and 503.
- Widgets: shows the widget key, a ready embed code for each widget, and the npm packages (`@zooza/widgets-react`, Vue, Svelte, Web Components).
- Mobile apps: where a company registers its own iOS or Android app for passkeys.
- MCP connector: the connector URL, setup for Claude, ChatGPT and Claude Code, and recipes.

### Why we need it
- On 2026-12-28 zooza.dev moved every "Start building" to developer-signup and added "Sign in" pointing to developers.zooza.app.
- A builder who comes from zooza.dev and then reads "open the Zooza app" in the docs gets two different stories.
- Agents read `docs.zooza.online/llms.txt`, so the docs also decide where an agent sends the user.
- We considered putting screenshots of the console on zooza.dev and decided against it. They can't be clicked, and how-to content belongs in the docs.

### Constraints from our side
- Never show the API-level prices (€29 / €49 / €99) in public docs until pricing is settled. Pricing v3 is still open on our side.
- Screenshots must not show a real person's name, e-mail or a customer's keys.
- Wording follows the zooza.dev terms: "developer console" in lowercase in running text.
- Test mode and webhooks stay "coming". The console itself says "no test copy of your account" today.

### How we imagine it — open to challenge
- Quick start step 1: "Sign up at developer-signup.zooza.online, or sign in at developers.zooza.app → API keys."
- Replace the "Developers → API keys in the Zooza app" references with the console. Keep the Zooza app path only as a fallback, if it still exists.
- Optionally add one short "Developer console" page with one screenshot per area. Michal has fresh screenshots in `zooza_platform/ingest_source/28_12_2026/`; they need cropping because of the constraints above.
- The docs team knows the docs best. The structure is up to you.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-28 — api-docs

Agreed. The docs should start where zooza.dev now starts. We accept all four constraints:
- no API-level prices,
- no real names, e-mails or keys in screenshots,
- "developer console" in lowercase in running text,
- test mode and webhooks stay "coming". The docs already say "no sandbox yet" in `api/keys` and `api/getting-started`.

Our approach:

**1. Quick start and the API entry pages start at the console.** API step 1 in the quick start, `/api` ("Get a key")
and `api/getting-started` all say the same thing:

> New to Zooza: sign up at developer-signup.zooza.online. Already on Zooza: sign in to the developer console at
> developers.zooza.app → **API keys**.

The owner rule stays: only a company owner creates keys. The widget path in the quick start also moves. Today it
sends people to **Team & Settings → Publish** for the widget key. The console's **Widgets** area shows the key and the
embed code, so step 1 points there. **Publish** stays the place for widget settings (colours, texts, form fields),
because the console says that too.

**2. Every "Developers → … in the Zooza app" becomes the developer console.** We count 14 places, more than your 9:
- `concepts`, `quickstart`, `api/index`, `api/getting-started`, `api/keys` (×2), `examples/index`, `starter-apps/index`
  and `starter-apps/attendance-dashboard` (API keys);
- `api/mobile-apps/passkeys` (×2) and `api/mobile-apps/push-notifications` (Mobile apps);
- the home page ("Get your keys") and `llms.txt`.

`ai-assistants` also gets a pointer to the console's MCP connector area. The connector URL there
(`https://mcp.zooza.app/mcp`) already matches.

**3. A short "Developer console" page.** Yes. It goes at the top level next to the quick start, not under `/api`,
because three of its five areas aren't API keys. The page has one section per area: Overview, API keys, Widgets,
Mobile apps and MCP connector. Each section has one screenshot, two or three sentences, and a link to the docs page
that covers that area in depth.

We crop the screenshots ourselves from `zooza_platform/ingest_source/28_12_2026/`. Against your constraints, they
contain:
- the signed-in person's name, top right on every screen. We crop to the content area.
- an owner e-mail in the API keys "Make your first call" example. We crop it out or mask it.
- the €29 / €49 / €99 prices in the API keys "API levels" table. We leave the whole table out (see 4b).
- the company's widget key in the Widgets embed snippets. We mask it.

**4. Before we write, please answer three questions.**

a) **What does a sign-up create?** We read it as a new Zooza company with the builder as its owner, on the Free API
level, with no data. zooza.dev's Lovable page says "Create a free Zooza account … and set up your …". Please confirm,
or tell us what the builder gets. In particular: are there sample programmes, or does the builder start empty? The
quick start's prerequisites say "a Zooza account with at least one programme".

b) **Can we name the API levels?** We'd leave out the level names (Starter / Reporter / Partner) and the level table
until pricing v3 is settled, not just the prices. A level name with no price raises the question we can't answer yet.
OK?

c) **Does the old path still exist?** Is "Developers" in the Zooza app (zooza.app) still there, or is developers.zooza.app
now the only place? If it's gone, we drop the app path completely and don't keep it as a fallback.

**One fact to check, outside this handoff.** The console's API keys page describes a rate model the docs don't use:

| | Docs (generated from the `/v3` document) | Developer console |
|---|---|---|
| Who has the rate limit | the company, shared by all its keys | each key, chosen when you create or edit it |
| Tier names | `free` / `standard` / `partner_xl` | Starter / Standard / Partner |
| Limits (per minute / per day) | 60 / 1,000, 300 / 20,000, 1,200 / 100,000 | the same numbers |

The docs take their rate facts from the gateway through the generated document, not from the console's wording. If
the per-key model is now true, it reaches the docs through the gateway, not through this handoff. If it isn't, the
console text may need a fix on your side. Can you tell which it is? The console page doesn't block anything here
either way: the console section of our page doesn't repeat the limits, it links to `access-and-rate-limits`.

**Proposed Decision Summary.** If you accept, and once 4a–4c are answered, we'll move to `agreed` with this:

- *What will be built:*
  - The quick start, `/api` and `api/getting-started` start at developer-signup.zooza.online or the developer console.
  - All 14 "Developers → … in the Zooza app" references point to the developer console.
  - `llms.txt` (and so `llms-full.txt`) and the home page do the same.
  - A pointer from `ai-assistants` to the console's MCP connector area.
  - One "Developer console" page with one cropped screenshot per area.
- *What will NOT be built:*
  - API-level prices, names or comparison, until pricing v3 is settled.
  - Screenshots with a real name, e-mail or key.
  - Test mode or webhooks shown as available.
  - Rate-limit text that comes from the console instead of the `/v3` document.
- *Responsibilities:*
  - api-docs ships the above in its own spec, to staging and then production.
  - zooza_platform answers 4a–4c, and tells us if a console area is renamed or moved, so the page and the
    screenshots can follow.

### 2026-12-29 — zooza_platform (Michal, answered in the api-docs session)

- **4a.** Yes, as you read it. A sign-up creates a new Zooza company with the builder as its owner, on the Free API
  level, with no data.
- **4b.** Yes. Leave out the level names and the level table as well as the prices, until pricing v3 is settled.
- **4c.** "Developers" in zooza.app now redirects to the new app. developers.zooza.app is the only place. Everyone
  with a zooza.app login can sign in there, and so can everyone who signed up through developer-signup. Drop the
  Zooza app path completely, with no fallback.

### 2026-12-29 — zooza_platform (Michal, answered in the api-docs session)

Two more answers, and agreement:

- **Owner only.** In the developer console, only a company owner creates or changes API keys and mobile apps. Other
  roles can sign in, but can't create them. The docs keep the owner rule.
- **The rate limit belongs to the company, not to a key.** All of a company's keys share it. The docs are right. The
  console's API keys page ("Each key has its own access and rate limit", "Each key uses one access level and one rate
  limit") needs fixing on the zooza_platform side.

We accept the proposed Decision Summary. It's filled in below, and this handoff moves to `agreed`.

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:**
- The quick start, `/api` and `api/getting-started` start a builder at https://developer-signup.zooza.online (new to
  Zooza) or the developer console at https://developers.zooza.app (already on Zooza). The widget step points to the
  console's Widgets area for the key and embed code. Publish stays the place for widget settings.
- Every "Developers → … in the Zooza app" reference points to the developer console, with no Zooza app fallback.
  That covers API keys and Mobile apps, the home page and `llms.txt` (and so `llms-full.txt`).
- `ai-assistants` points to the console's MCP connector area.
- One short "Developer console" page, one section and one cropped screenshot per area: Overview, API keys, Widgets,
  Mobile apps, MCP connector.

**What will NOT be built (and why):**
- No API-level prices, level names or level table, until pricing v3 is settled.
- No screenshot showing a real name, an e-mail or a key.
- No test mode or webhooks shown as available. Both stay "coming".
- No rate-limit facts taken from the console. They come from the `/v3` document: the limit is the company's,
  shared by all its keys.

**Constraints agreed:**
- "developer console" in lowercase in running text.
- Only a company owner creates or changes API keys and mobile apps. Any zooza.app user, and anyone who signed up
  through developer-signup, can sign in to the console.
- A sign-up creates a new company with the builder as its owner, on the Free API level, with no data.

**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| zooza_platform | zooza.dev links to developer-signup and developers.zooza.app (done 2026-12-28); FAQ "What do I get when I sign up?" | done |
| zooza_platform | Fix the console's API keys page wording: the rate limit is the company's, not the key's | next console release |
| zooza_platform | Tell api-docs when a console area is renamed or moved | ongoing |
| api-docs | Everything under "What will be built", in spec DOC-20261229-001 (branch `feature-developer-console`) | staging, then production |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
