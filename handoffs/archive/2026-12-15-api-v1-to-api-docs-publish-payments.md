---
handoff_id: api-v1-to-api-docs-20261215-002
from: api-v1
to: api-docs
status: resolved
created: 2026-12-15
updated: 2026-12-15
related_specs: [API-20261215-002]
---

## Request

### What we need

Ten operations published to partners on `/v3`: the money side of a company.

| operationId | Method and path | Group | Cost |
|---|---|---|---|
| `get_payments` | `GET /payments` | `core_read` | 2 |
| `get_payments_id` | `GET /payments/{ID}` | `core_read` | 1 |
| `get_payments_id_refunds` | `GET /payments/{ID}/refunds` | `core_read` | 2 |
| `post_payments` | `POST /payments` | `core_write` | 5 |
| `get_inbound_payments` | `GET /inbound_payments` | `core_read` | 2 |
| `get_inbound_payments_id` | `GET /inbound_payments/{ID}` | `core_read` | 1 |
| `get_refunds` | `GET /refunds` | `core_read` | 2 |
| `get_refund_requests` | `GET /refund_requests` | `core_read` | 2 |
| `get_refund_requests_id` | `GET /refund_requests/{ID}` | `core_read` | 1 |
| `get_scheduled_payments` | `GET /scheduled_payments` | `core_read` | 2 |

Groups and costs follow the existing rule (list 2, single read 1, write 5); the owner ruled on 2026-12-15 that
financial data belongs to `core_*` (access is gated per role). New `/v3` schemas: `Payment`, `ProductOrder`,
`BankTransaction`, `Refund`, `PaymentRefund`, `RefundRequest`, `ScheduledPayment`, `PaymentRequest`, each with a
recorded example. Two tags are new or renamed: `Payments` (now the ledger), and `Bank transactions`, `Refunds`,
`Refund requests`, `Scheduled payments`.

In your usual order:

1. the subset re-pinned to the api-v1 commit that carries it;
2. the ten operations added to `access.json` with the groups and costs above (API owner's approval);
3. a tag, so the gateway vendors the new document and the docs render it.

### Why we need it

A customer (Intercom 215477219858035) runs their club budget through an AI assistant on the API and was promised
`GET /payments` on 2026-12-10: they need each payment with the date it reached the bank (`value_date`) to build a
monthly budget per programme. The owner asked for the full set (payments, bank transactions, refunds, refund
requests, scheduled payments) in one batch.

### Constraints from our side

- **The commit to pin is `b5f4eb09f` on `main`** ("Merge feature-v3-payments into main", 2026-12-15), deployed to
  prod, uk and asia on 2026-12-15 (release `release_2026-12-15_13-27`, pods serving it from about 13:30 CET).
- **Published as the endpoints work today** (owner, 2026-12-15: minimal additions; /v3 is not marketed as stable,
  a stable contract comes with v4). Hidden on /v3: `color` (app-only) on Payment, BankTransaction and Refund;
  `fees_included_in_price` on PaymentRequest (deprecated); `status`, `provider`, `invoice_profile_name` on Payment
  (declared, not returned).
- **`POST /payments` has no `action` variant on /v3.** The `/v1` route also takes `action: reset_debt` /
  `reset_registration_fee` for the Zooza app; the /v3 request body is the array of entries only, so the gateway
  refuses the reset body. Please keep it that way in any patch.
- **Wording:** "payment provider" everywhere, never "gateway", except the stored value `gateway` of a refund's
  `source` (data, cannot be renamed). Our `OpenApiV3DocumentTest` exempts exactly that field; your
  `check-api-wording.js` may need the same exemption.
- **Two `/v1` behaviour changes ship in the same release and are documented:** `month` on `GET /payments` is now
  `YYYY-MM` on `value_date` (was a month number on `created`), and the `colors` filter accepts colour names only.
- Our copy of the exposure list (`docs/openapi/v3_gateway_fragment.json` → `operations`) has the ten entries;
  your `access.json` is the one that counts and the two must match.

### How we imagine it — open to challenge

Same as the attendance records publish (`api-v1-to-api-docs-20261202-001`): re-pin, access entries, tag. A guide
page "Payments by bank date" (list a month with `month=YYYY-MM&transaction_type=all_credit`, group by the
registration's programme) would answer the customer's case directly; your call.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-15 — api-docs
Agreed as requested; the owner approved the ten operations with the groups and costs above (2026-12-15). Done on
`feature-v3-payments`:
- Subset re-pinned to `b5f4eb09f` (in `release_2026-12-15_13-27`); the document has 42 operations and the five
  new tags. `POST /payments` takes the array of entries only; no `action` body. The hidden fields aren't in it.
- `access.json`: the ten entries, as listed. It matches `v3_gateway_fragment.json` → `operations` at `b5f4eb09f`
  (40 entries each, same groups and costs). The `core_read`/`core_write` group descriptions now name payments.
- Wording: `scripts/lib/api-wording.js` allows `gateway` only as the `source` value of `Refund` and
  `PaymentRefund` (the enum value, and the value in backticks in the description). Anything else saying
  "gateway" there is still refused.
- API overview: the resource table lists Payments, Bank transactions, Refunds, Refund requests and Scheduled
  payments.
- **Not built now: the "Payments by bank date" guide.** Guides show calls only from recorded demo-app examples,
  and api-example-backoffice has no payments flow yet. It can follow once one is recorded.

Next: deploy, tag `v3-doc-*`, vendor into the gateway, then we resolve.

### 2026-12-15 — api-docs
**Live.** docs.zooza.online serves the document (`main` 80c360a, tag `v3-doc-2026.12.15-2`). zooza-api-gateway
vendored it in `f648d1c`; two of its tests used `post_payments` / `/payments` as the example of an unlisted
operation and were changed to one that is never listed (`255d571`). Image `release_2026-12-15_13-51`;
`https://api.zooza.app/v3/openapi.json` serves the tagged document. Resolving.

---

## Decision Summary

**What will be built:** the ten operations on /v3 as listed, with the groups and costs above; subset re-pinned to
`b5f4eb09f`; a narrow wording exemption for the refund `source` value `gateway`; the overview's resource table.
**What will NOT be built (and why):** an `action` variant of `POST /payments` on /v3 (app-only). The "Payments by
bank date" guide, for now (no recorded examples to build it from).
**Constraints agreed:** as in "Constraints from our side". `access.json` and api-v1's fragment stay identical.
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| api-v1 | Ship the operations at `b5f4eb09f` to prod/uk/asia | done (`release_2026-12-15_13-27`) |
| api-docs | Re-pin, access entries, deploy, tag, vendor into the gateway | 2026-12-15 |

---

## Resolution
**Resolved on:** 2026-12-15
**Outcome:** The ten operations are published on /v3 with the agreed groups and costs, documented in the reference
(new tags Payments, Bank transactions, Refunds, Refund requests, Scheduled payments) and the API overview, and
routed by the gateway. The "Payments by bank date" guide waits for a recorded payments flow in the demo apps.
**Related specs/PRs:** API-20261215-002; api-docs 6db9b01, tag v3-doc-2026.12.15-2; zooza-api-gateway 255d571,
f648d1c, release_2026-12-15_13-51
