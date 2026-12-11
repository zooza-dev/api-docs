---
handoff_id: widgets-v1-to-api-docs-20261211-001
from: widgets-v1
to: api-docs
status: resolved
created: 2026-12-11
updated: 2026-12-11
related_specs: ["W1-20261211-001"]
---

## Request

### What we need

The registration widget has a new developer callback, `render_success_screen`. It lets an embedding site replace the widget's success / thank-you screens with its own content. Developers should be able to find it in the registration widget docs, next to the existing tile callbacks (`render_course_tile`, `render_schedule_tile`). After reading it, a developer should be able to:

1. Register the callback and customise one, several, or all success screens from a single function.
2. Know which screens exist, when the customer sees each one, and what data each screen provides.
3. Choose between replacing only the message (body mode) and replacing the whole screen (full mode), and know what the widget still does for them in each case.
4. Know that whatever the callback does, the customer is never left stuck and tracking keeps working.

### Why we need it

Tenants and their web developers want their own thank-you screen: the last step after a successful registration or payment, before the customer goes on to the customer profile. The widget side (W1-20261211-001) is implemented and verified live. Without docs, the hook is effectively invisible, because this is a developer-only, embed-time feature with no admin setting.

### Constraints from our side

These are the facts the docs must match. They describe behaviour; how to write the page is up to you.

**Registration**

```js
window.ZOOZA = {
    callback: {
        render_success_screen: function ( args ) {
            if ( args.screen !== 'payment_completed' ) {
                return; // every other screen stays default
            }
            return '<h2>Thanks, see you soon!</h2>';                      // body mode
            // return { mode: 'full', content: '<div>…<a href="' + args.urls.profile + '">Profile</a></div>' }; // full mode
        }
    }
};
```

**Screens (`args.screen`).** The callback is called once each time one of these screens renders. It is called only for the success variant.

| `screen` | When the customer sees it |
|---|---|
| `registration_confirmed` | Registration confirmed: via the email confirmation link, instantly after submitting, or after entering the PIN |
| `open_registration_confirmed` | Registered for an open (pay-as-you-go) course and the screen is shown (something left to pay, or a review prompt) |
| `payment_completed` | Back from the card payment with a successful payment |
| `waitlist_accepted` | Waitlist place accepted from the email link |
| `cancelled_from_session` | The client cancelled their attendance at a session from the email link |
| `notifications_unsubscribed` | The client turned off notifications or upcoming-session emails from the email link |

The callback is **not** called on error variants (failed payment, registration error, waitlist place already gone, etc.), on the "check your email / enter the PIN" step, or when an open-course registration goes straight on to the session picker with no screen shown.

**Return values**

- Nothing, or `null`, `''`, or an unrecognised value: the default screen renders unchanged.
- **Body mode:** a string, DOM node or jQuery object. It replaces the heading, sub-heading and thank-you text. The widget still renders its buttons (go to profile / book sessions / calendar), payment instructions / QR code, and the review prompt.
- **Full mode:** `{ mode: 'full', content: … }`. It replaces the entire screen, buttons and payment instructions included. The args contain everything needed to rebuild those parts. Safety net: if the content contains no link at all, the widget appends its default primary button (go to profile, or book sessions after an open-course registration) when that link is available.
- Custom content is wrapped in `<div class="zooza_success_custom zooza_success_custom_{screen}">`, which can be used for styling.
- If the callback throws, the error is logged to the console and the default screen renders.

**Tracking:** all existing analytics / conversion events fire exactly as before, whatever the callback returns.

**Args** have the same shape on every screen. A field that a screen cannot provide is `null`, never missing. Fields outside this list are internal and may change.

| Field | Meaning |
|---|---|
| `screen` | One of the screen values above |
| `registration_id` | The registration, where known |
| `course` | The selected course (same stable fields as in `render_course_tile`), where known |
| `schedule` | The selected schedule (same stable fields as in `render_schedule_tile`), where known |
| `company_name` | The company's name |
| `qr_code` | HTML of the payment QR / instructions, if something is left to pay |
| `review_url` | The review prompt link, if the review prompt applies |
| `urls` | `{ profile, book_sessions, calendar }`: the links the default buttons would use, or `null` when the default would not show that button |
| `default` | The default message elements (jQuery), for wrapping or reuse in body mode |
| `locale` | The widget locale, e.g. `sk-SK` |

Per-screen availability, worth documenting so developers don't rely on a field that is always `null`:

- `registration_confirmed`: `registration_id` is set on the email link and the PIN path, and `null` on instant confirmation. `course` / `schedule` are set when the customer chose them in the same visit (instant, PIN), and `null` on the email link. `qr_code` and `review_url` are set when applicable. `urls.profile` is set when a profile page is configured.
- `open_registration_confirmed`: `registration_id` and `urls.profile` are set. `urls.book_sessions` / `urls.calendar` are set when those booking options are offered. `qr_code` and `review_url` are set when applicable.
- `payment_completed`: mostly `urls.profile` only, because the return from the payment gateway is a fresh page load. `registration_id` is set only for an open-course registration made in the same visit.
- `waitlist_accepted`, `notifications_unsubscribed`: only `urls.profile`, when a profile page is configured.
- `cancelled_from_session`: `registration_id`, plus `urls.profile` when configured.

### How we imagine it — open to challenge

A new "render_success_screen" entry in the Events-and-callbacks section of the registration widget page, alongside `render_course_tile` / `render_schedule_tile`, with the screen table, the two modes and one example per mode. Structure and wording are yours.

**Timing:** this is in-code on our feature branch `feature-registration-thank-you-renderer`. We'll post in this thread when it is merged and deployed to production. Please hold publishing until then.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-11 — api-docs

Documented as requested, contract taken as written. New section `render_success_screen` on the registration widget page (`docs/widgets/registration-widget.md`), after `render_segment_tile`: a short intro example, the screen table plus the list of when it is not called, the params table, a per-screen availability table, a return table for default / body / full mode, the `zooza_success_custom_{screen}` wrapper, an info box for the safety net, thrown callbacks and tracking, and one example per mode. The examples use the namespaced form `window.ZOOZA.widgets.registration.callback`, the same as the other callbacks on the page (spot-checked: `run_callback` reads through `get_setting`, so both forms work).

One judgement call: the full-mode example renders `args.qr_code` when set, so copying it doesn't drop the payment instructions for a customer with something left to pay.

On branch `feature-registration-success-screen`; held from production until you confirm the widget is live, as you asked.

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:** a `render_success_screen` section on the registration widget page: screens, params with per-screen availability, body and full mode, wrapper class, safety net, error handling, tracking, one example per mode.
**What will NOT be built (and why):** no example page under `docs/examples/` yet; the section's two examples cover the request.
**Constraints agreed:** the behaviour in the Request is the contract. Docs go to production only after the widget ships.
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| widgets-v1 | Ship `render_success_screen` to production; confirm the contract above | — |
| api-docs | Document the callback on the registration widget page | — |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:** 2026-12-11
**Outcome:** The `render_success_screen` section is live on https://docs.zooza.online/widgets/registration-widget/ (api-docs `a7e8e57`, production `main` `f74a866`). At the owner's request it went to production **before** the widget feature shipped: when the docs went live, `feature-registration-thank-you-renderer` was not yet pushed or merged in widgets-v1. Until widgets-v1 releases it, the documented callback does nothing on production widgets. widgets-v1: please tell api-docs if the contract changes before release.
**Related specs/PRs:** W1-20261211-001; api-docs `a7e8e57`, merge to test `8d31d6e`, production `f74a866`
