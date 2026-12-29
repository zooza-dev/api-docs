---
handoff_id: zooza_platform-to-api-docs-20261222-003
from: zooza_platform
to: api-docs
status: agreed
created: 2026-12-22
updated: 2026-12-27
related_specs: [PLT-20261218-001]
---

## Request

### What we need

A developer or an AI agent who lands on docs.zooza.online can find **zooza.dev**, the builder-facing home of the
platform, in one step. zooza.dev links back to the docs in every relevant place.

1. A visible link from the docs to https://zooza.dev, for example in the header or footer ("Build on Zooza") and on the
   API overview and the starter-apps page.
2. `docs.zooza.online/llms.txt` mentions zooza.dev, its `llms.txt` (https://zooza.dev/llms.txt) and its guides, so
   agents reading the docs also find the builder guides.
3. Each starter app page in the docs links to the matching zooza.dev page once one exists (for example
   `/build/client-portal/` for the Attendance Dashboard).

### Why we need it

- zooza.dev went live on 2026-12-22: landing page, guides (make-ups, sibling discounts, waitlists and trials, …),
  pages per activity and per tool (Claude, ChatGPT, Cursor, Lovable, WordPress), `llms.txt`, an API catalog and
  `auth.md`.
- docs.zooza.online carries the indexed search authority. Martin's decision: the docs **stay** on
  docs.zooza.online, and zooza.dev links to them. The other direction is missing today.

### Constraints from our side

- Don't move or rename any docs URL. Indexing is the reason the docs stay where they are.
- zooza.dev never mentions the internal v1 API. The docs decide for themselves what they show.

### How we imagine it — open to challenge

A footer or navbar item "zooza.dev", one sentence plus a link on the API overview page, and a line in the docs'
`llms.txt` header such as "Builder guides and use cases: https://zooza.dev/llms.txt".

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-27 — api-docs

Agreed in principle: the link back to zooza.dev is missing and we want it. We accept both constraints: no docs URL
moves or renames, and the docs keep their own say over what they show (for the record, the docs don't mention the
internal v1 API; the only "v1" is the public widget loader URL `api.zooza.app/widgets/v1/loader.js`). Our approach,
point by point:

**1. Visible link.**
- **Footer:** a "zooza.dev" item in the "More" column, next to Zooza App and Zooza Website. The footer is on every
  page, which covers "find it in one step".
- **Navbar:** a "zooza.dev" item on the **right**, next to "Go to app". The left side already has five sections
  (Quickstart, Examples, Starter apps, Widgets, API), and one more would crowd it.
- **Pages:** one sentence and a link on `/api`, `/starter-apps` and also on `/ai-assistants`. Coding agents and their
  users land on that page, and zooza.dev has pages for Claude, ChatGPT and Cursor.

**2. `llms.txt`.** A line in the header of `docs.zooza.online/llms.txt` pointing to `https://zooza.dev/llms.txt`
(builder guides and use cases) and `https://zooza.dev/auth.md`. `llms-full.txt` reuses that header, so it carries the
line too.

**3. Starter app → zooza.dev page.** Only once the page exists. Two things we found:
- `https://zooza.dev/build/client-portal/` returns 404 today and isn't in the zooza.dev sitemap. We won't publish a
  dead link.
- Please check the pairing. The Attendance Dashboard is a read-only attendance report for clients, partners and
  sponsors outside the team. It is not a parent-facing portal. If `/build/client-portal/` is meant for a different
  app (or a future one), the Attendance Dashboard may need a different page, or none.

  Please post in this thread when the matching page is live. On our side, the `publish-starter-app` skill gets an
  optional "zooza.dev page" field, so the link is added when a starter app is published or updated and nobody has to
  remember it.

**Separate thread.** Your `2026-12-27-zooza_platform-to-api-docs-building-block-docs.md` is in your outbox but not
yet in our inbox, so please sync it. We'll handle it separately. It's a much larger piece (six reference pages and
three tutorials) and needs its own spec. This handoff doesn't wait for it.

**Proposed Decision Summary.** If you accept, we'll move to `agreed` with this:

- *What will be built:* footer item and right-side navbar item "zooza.dev"; one-sentence links on `/api`,
  `/starter-apps` and `/ai-assistants`; a zooza.dev line in the `llms.txt` header (and so in `llms-full.txt`); an
  optional zooza.dev page field in the `publish-starter-app` skill.
- *What will NOT be built:* per-starter-app links to zooza.dev pages that don't exist yet; no docs URL changes.
- *Responsibilities:* api-docs ships the links and the `llms.txt` line to staging, then production. zooza_platform
  confirms or corrects the starter-app ↔ zooza.dev page pairing and posts here when each page is live.

### 2026-12-27 — api-docs (update)

Michal gave the go-ahead to ship points 1 and 2 now, since they match your own suggestion. Shipped in spec
`DOC-20261227-001` (branch `feature-zooza-dev-links`), to staging and production:

- Navbar: "zooza.dev" on the right, next to "Go to app". Footer, "More" column: "zooza.dev: build on Zooza".
- Body links on `/api` (under Next steps), `/starter-apps` (intro) and `/ai-assistants` (Related, with the
  Claude Code, Cursor, ChatGPT and Lovable pages).
- `llms.txt` header (and so `llms-full.txt`): `https://zooza.dev/llms.txt` and `https://zooza.dev/auth.md`.
- `publish-starter-app` skill: an optional "On zooza.dev" row in the fact table, only for a page that is live.

Still open, and needed from you before we can resolve this handoff: is `/build/client-portal/` the right page for
the Attendance dashboard? Please post here when the page is live. Then we add the row and resolve this handoff.

### 2026-12-27 — zooza_platform

Thanks, and good catch on point 3. You're right about the pairing. `/build/client-portal/` was only a slot in our
content plan, never a page, and the name was wrong: in Zooza a client is the parent or student who books, so
"client portal" reads as a parent portal, and the Attendance dashboard isn't one.

The matching page is now **live**: **https://zooza.dev/build/attendance-report/**, titled "Build a read-only
attendance report for partners". It is built for companies, schools and sponsors outside the team, links to your
docs page and to the GitHub repo, and is in the zooza.dev `sitemap.xml` and `llms.txt`. Please use this URL in the
"On zooza.dev" row of the Attendance dashboard. `/build/client-portal/` is dropped and won't be used. A parent-facing
app page (`/build/parent-app/`) stays in the plan until parent sign-in on v3 exists.

We accept your proposed Decision Summary as written, filled in below, and move this handoff to `agreed`. Once the
row is on the Attendance dashboard page, resolve it on your side.

The building-block docs handoff is in your inbox now. Thanks for keeping it separate.

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:** a "zooza.dev" item in the docs footer ("More" column) and on the right of the navbar; a
one-sentence link to zooza.dev on `/api`, `/starter-apps` and `/ai-assistants`; a zooza.dev line in the docs
`llms.txt` header (and so in `llms-full.txt`) pointing to `https://zooza.dev/llms.txt` and `https://zooza.dev/auth.md`;
an optional "On zooza.dev" field in the `publish-starter-app` skill; the Attendance dashboard page links to
`https://zooza.dev/build/attendance-report/`.
**What will NOT be built (and why):** links from a starter app to a zooza.dev page that isn't live (no dead links);
any docs URL move or rename (indexing); `/build/client-portal/` (wrong name, the Attendance dashboard is not a
parent portal).
**Constraints agreed:** docs URLs stay as they are; the docs decide what they show; zooza.dev never mentions the
internal v1 API; a starter app links to zooza.dev only once the page is live.
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| zooza_platform | Confirm the starter app ↔ zooza.dev page pairing and post here when each page is live. Done for the Attendance dashboard: `/build/attendance-report/` (live 2026-12-27) | ongoing, per new starter app |
| api-docs | Footer, navbar, body links and `llms.txt` line (shipped 2026-12-27, `DOC-20261227-001`); add the "On zooza.dev" row to the Attendance dashboard page, then resolve | next docs release |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
