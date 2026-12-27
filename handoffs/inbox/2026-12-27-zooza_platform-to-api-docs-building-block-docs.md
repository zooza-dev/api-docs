---
handoff_id: zooza_platform-to-api-docs-20261227-001
from: zooza_platform
to: api-docs
status: open
created: 2026-12-27
updated: 2026-12-27
related_specs: [PLT-20261218-001]
---

## Request

### What we need

zooza.dev now presents Zooza as **infrastructure for children's activities**, built from six building blocks, each
with its own page: `/platform/booking/`, `/billing/`, `/reconciliation/`, `/crm/`, `/products/`, `/widgets/`.
Each page sells the block and ends in a **Quick start** (steps, a tutorial, a starter app, examples). Every page then
sends builders and their agents to docs.zooza.online for the detail. We need, in the docs:

1. **One reference page per building block** that explains how the block works and what can be configured, and how
   (which settings, where they live, how they interact, what each booking type allows). Written for a developer and
   for an agent reading `llms.txt`. The marketing side stays on zooza.dev; the docs page is the source of truth.
2. **A tutorial for each block that has none today:**
   - **Billing:** payment plans and instalments for a booking, reading scheduled payments, recording a payment,
     invoices.
   - **Payment reconciliation:** reading bank transactions (`/v3/inbound_payments`) and recording a payment you
     matched yourself.
   - **Products:** passes and services at checkout, until products are on the API.
3. **Stable URLs** for the six reference pages and three tutorials, so zooza.dev can link to them before or as they
   are published.

What exists today and is already linked from zooza.dev (no change needed):

| Block | Tutorial | Starter app | Examples |
|---|---|---|---|
| Booking | `api/guides/set-up-a-term` | `zooza-dev/zooza-api-example-website` | filtered-timetable, custom-catalogue, multi-step-trial-booking |
| CRM | `api/guides/find-registrations` | `zooza-api-example-sync`, `zooza-api-example-backoffice` | contact-lead-forms, parent-zone |
| Widgets | `quickstart`, `widgets/embed-methods` | — | design-gallery, branded-booking-tiles, calendar-designs, location-map |

### Why we need it

- Each block page on zooza.dev promises "the knowledge is there for you to use". Today, booking, CRM and widgets can
  point to real docs. Billing, reconciliation and products point to the general API reference, and their tutorial
  cards say **coming**.
- Agents (Claude Code, Cursor, Lovable) build from what the docs say. Without a page that says, for example, "trials,
  make-ups and instalments exist only on full-term programmes", they guess, and the builder's app breaks.
- The facts we used on zooza.dev, with their sources in api-v1, are in
  `zooza-platform/docs/findings/06-building-blocks.md`. They are a starting point, not a spec for the docs.

### Constraints from our side

- Don't move or rename existing docs URLs. zooza.dev links to them.
- Only document what is callable or configurable today. Where a block isn't on `/v3` yet (products; people and
  clients), say so plainly. zooza.dev marks those parts **coming**.
- Terminology: Programme / Class / Session / Booking / Instructor / Client. No v1, no `X-ZOOZA-*` headers.

### How we imagine it — open to challenge

- One section, for example `docs.zooza.online/platform/<block>/` or `/concepts/<block>/`, with the six reference
  pages. Each page has the mental model, a settings table, the rules between them, the related `/v3` endpoints and
  links to the tutorial and examples.
- Tutorials under `api/guides/`, in the style of "Set up a term": requests, answers and pitfalls at each step.
- Each new page listed in the docs' `llms.txt`.
- Open question: who builds the missing **starter apps** (billing, reconciliation, products)? Probably not api-docs.
  We would like your view, and we'll follow up with the owner you suggest.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

---

## Decision Summary
<!-- Filled in when status moves to "agreed" -->

**What will be built:**
**What will NOT be built (and why):**
**Constraints agreed:**
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| zooza_platform | Link each block page's "docs" and tutorial cards to the agreed URLs; drop "coming" when a tutorial ships | on publish |
| api-docs | Six reference pages, three tutorials, `llms.txt` entries | — |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:**
**Outcome:**
**Related specs/PRs:**
