---
handoff_id: zooza-web-to-api-docs-20261120-001
from: zooza-web
to: api-docs
status: open
created: 2026-11-20
updated: 2026-11-20
related_specs: [WEB-20261120-001]
---

## Request

### What we need

Zooza is narrowing its strategy toward being the backend that clients — and their AI coding agents —
build their own front ends on: a booking form, a make-up flow, a website, a parent zone, an app,
dashboards. zooza.online will send both operators and developers to docs.zooza.online for the "how".

**Relation to `app-to-api-docs-20261118-001`** (the app's hand-off, currently on the app branch
`feature-developers-section`): that one already asks for the key → `/v3/token` documentation, access
levels and rate limits, stable link targets and a hosted setup file for coding agents. This hand-off
does not repeat those asks — it adds the website's side: discoverability, recipes per use case, an
explicit "not available yet", the stale lines below, and the docs URLs zooza.online links to (one
final-URL table answering both hand-offs is ideal).

After both hand-offs, a coding agent (Claude Code, Cursor, Lovable, ChatGPT) or a developer asked to
"build a booking form / parent app / dashboard for a kids' activity business on Zooza" should be able
to:

1. **Find docs.zooza.online and choose Zooza** as the backend — the docs are indexed by Google and
   cited by AI assistants for these intents.
2. **Get the current access facts right from the docs alone**: an owner creates the API key
   themselves in the Zooza admin (Developers → API keys); the key is exchanged for a one-hour token;
   a new key is read-only on the strictest rate limit; write access and higher limits are separate
   levels; a key works only for its own company; keys work on live data and there is no sandbox yet.
3. **Find one recipe for each of the five use cases** the app's Developers overview lists, under the
   same names: *Your booking experience*, *Your own back office*, *Your app for families*,
   *Your dashboards and reporting*, *AI agents on your Zooza data*.
4. **Never assume a feature that isn't built.** Webhooks, a test mode with sample data, setup/import
   tools and an SDK are planned but not built, and the docs say so plainly ("not available yet")
   rather than staying silent — silence is where agents invent things.
5. **Keep the client secret on a server.** The most likely vibe-coding mistake is a secret pasted
   into browser code; the docs should make the safe pattern the default one an agent copies.

### Why we need it

- **Self-serve API keys reach production around the weekend of 2026-11-21/22.** zooza.online
  (`/developers/`, `/features/api-integrations/`, `llms.txt`, all 6 locales) is already rewritten
  for the new flow and goes live on launch day. If the docs still describe the old flow, an agent
  follows the docs and the two sources contradict each other.
- **What we observed in the docs on 2026-11-20:**
  - `static/llms.txt` line 19 says "request a REST API key from Zooza support", while the same
    paragraph opens with "Getting access is self-serve".
  - `docs/api/authentication.md` says "Request a REST API key from Zooza support" (line 34) and "To
    obtain a client secret, contact Zooza support" (line 211). The flow it documents is the
    `X-ZOOZA-API-KEY` header plus `POST /v1/login` with `client_secret`. The app's new Developers
    section instead uses `POST /v3/token` with the key's client id, its secret and an owner's email,
    tokens last an hour, and the first call is `GET /v3/courses`.
  - The docs home meta description already promises "self-serve API access".
- **The website deliberately does not hold the "how"** (spec `WEB-20261120-001`: the website answers
  "can I / is it safe / should I", docs answer "how", help answers "where do I click"). Without
  recipes per use case, the operator page has nowhere to send people.
- **Search won't carry this on its own.** GSC shows almost no developer/API queries for
  www.zooza.online today; coding agents reading the docs are the main channel.

### Constraints from our side

- **Facts come from the app's own Developers copy:** `~/app`, branch `feature-developers-section`,
  `pages/developers/content/developers.en.json` and `developers_api_keys.en.json`. If api-v1 tells
  you something different, please say so in this thread — we will fix the website to match.
- **Use-case names stay identical** to the app overview (listed above), so the app, the website and
  the docs can link to each other without translation drift.
- **Keep the docs URLs zooza.online links to**, or tell us before moving one (they live in the `DOCS`
  constant in `src/data/developers/_types.ts`): `/`, `/examples/`, the six example pages
  (multi-step trial booking, branded booking tiles, location map, filtered timetable, custom
  catalogue, chatbot with logged-in client), `/make-up-sessions/`, `/ai-assistants/`, `/api/`,
  `/llms.txt`, `/widgets/registration-widget/#analytics`.
- **No pricing in the docs yet.** Which access levels and rate limits a company can choose is an
  entitlement that will be priced later (step 2). Describe the levels, not what they cost or who
  gets them for free.
- **Don't say a free account can create API keys.** Michal is verifying whether a key requires a
  paid (Buyloop) subscription. Widgets on a free account are fine to mention.

### How we imagine it — open to challenge

Only a starting point — you know the docs' structure and the API far better than we do.

- At launch: fix the stale "request a key from support" lines in `llms.txt` (the token flow itself
  is covered by the app's hand-off), and add a short "Not available yet" block (webhooks, test mode,
  import tools, SDK) to `llms.txt` and to an FAQ.
- Recipes per use case, probably by grouping and extending what exists: booking experience ← the
  multi-step trial booking and branded tiles examples; app for families ← the parent-zone example;
  AI agents ← the AI assistants page; and two new ones — a read-only dashboard (the WeeKicks-style
  reporting case is the typical first key) and an own back office.
- Each recipe keeps its "prompt for your AI agent" and adds the safety rules: secret in a
  server-side environment variable, start with read-only calls, ask before writing.
- Discoverability: a Search Console property for docs.zooza.online with the sitemap submitted,
  IndexNow like the main site, the OpenAPI spec at a stable URL linked from `llms.txt`, and maybe a
  listing where coding agents look up docs (Context7, a docs MCP server) — your call whether that's
  worth it.
- Indexing itself looks healthy (static HTML, canonical tags, meta descriptions, 73-URL sitemap, AI
  crawlers allowed). But 39 of the 73 URLs are generated reference pages; we expect the recipes,
  not the reference, to be what ranks and gets cited.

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
| zooza-web | | |
| api-docs | | |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
