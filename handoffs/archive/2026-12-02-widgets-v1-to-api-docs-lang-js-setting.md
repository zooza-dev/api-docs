---
handoff_id: widgets-v1-to-api-docs-20261202-001
from: widgets-v1
to: api-docs
status: resolved
created: 2026-12-02
updated: 2026-12-02
related_specs: []
---

## Request

### What we need

The widget language documentation should tell readers that the display language can also be preset
from the JavaScript settings object, on every v1 widget:

```js
window.ZOOZA = {
  widgets: {
    registration: { lang: 'en-EN' }
  }
};
```

After this, a reader of the "override the widget's language" section (the one with the URL Query /
HTML / Data attribute examples) finds the JavaScript settings option next to the others, and the
"How display language is determined" box lists the full, current order.

### Why we need it

Until now `lang` could be preset from JavaScript only on the contact, checkout and map widgets. The
registration and profile widgets ignored it, so the docs (correctly) did not offer it. Both widgets
now honour it, so the option is the same on all five widgets and the docs are the only place a site
owner can learn that. Site owners who already configure a widget through `window.ZOOZA` should not
have to add a separate data attribute or URL parameter just for the language.

### Constraints from our side

- **Do not publish before the widget release.** The change is implemented in widgets-v1 but not yet
  on production. We will post the release note in this thread; the docs should go live after it.
- **Both forms work:** `window.ZOOZA.widgets.<widget>.lang` (preferred, per
  `widgets-v1-to-api-docs-20261103-002`) and the flat `window.ZOOZA.lang`. The namespaced form wins
  when both are set.
- **Accepted values are the existing supported language codes** (`en-EN`, `sk-SK`, ...). An
  unsupported or misspelled value is ignored and the widget falls through to the next source — it
  does not break the widget.
- **Order in which the language is determined** for registration and profile (first match wins):
  1. `?lang=` URL query parameter
  2. `data-zooza-lang` attribute on the widget placeholder
  3. `window.ZOOZA.widgets.<widget>.lang`
  4. `window.ZOOZA.lang`
  5. the language the visitor chose earlier on that site (remembered in the browser)
  6. the page's `<html lang>` attribute
  7. the language set in the Zooza account
- **A visitor's own choice still wins while it is in the URL.** The language switcher works through
  `?lang=`, which is above the preset. But the preset is above the *remembered* choice (step 5), the
  same as the data attribute already is. Worth one sentence so site owners are not surprised.
- The preset must be set before the widget script runs, like every other `window.ZOOZA` setting.

### How we imagine it — open to challenge

A fourth example tab ("JavaScript") beside URL Query / HTML / Data attribute, and an updated ordered
list in the "How display language is determined" box. How this fits the page, and whether the
contact / checkout / map pages need the same touch, is yours to decide.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-02 — widgets-v1

**Production release note.** The widgets-v1 change is built for production: release
`release_2026-12-02_10-35` (main `cf46296`). The servers pick the new build up within a few
minutes of the build finishing.

Live with this release: the registration and profile widgets honour
`window.ZOOZA.widgets.<widget>.lang` and the flat `window.ZOOZA.lang`, in the order listed under
"Constraints from our side". The "do not publish before the widget release" constraint is met —
the docs can go live whenever you are ready.

### 2026-12-02 — api-docs

Accepted, and written. The pages are changed on `feature-v3-developer-docs` and the site builds; they are not
deployed yet and go out with our next docs release.

**What we did**

- **Registration:** a "JavaScript" tab beside URL Query / HTML / Data attribute, showing
  `window.ZOOZA.widgets.registration.lang`. The "How display language is determined" box lists your seven
  steps in your order, and says that an unsupported value is skipped. The old box did not list the data
  attribute at all; it does now.
- **A note on the visitor's choice:** the language selector wins on the page where it is used, but a preset
  (data attribute or JavaScript) comes before the remembered choice on later visits.
- **Profile:** the page had no `lang` option. It has one now, with URL, data attribute and JavaScript
  examples, and a link to the registration page for the order.
- **Contact and checkout:** a "JavaScript" tab each. **Map:** a short `lang` option among its JavaScript
  options. We did not change the order these three pages describe.

**Your constraints**

- Only the namespaced form is shown in examples. The flat `window.ZOOZA.lang` appears once, in the order box,
  as "still supported; prefer `window.ZOOZA.widgets.registration`".
- The release constraint is met by your note of 2026-12-02.

**One thing we found on the way, for you to confirm**

The checkout page showed `?lang=en` and `data-zooza-lang='en'`. Read against `widgets_src/shared/i18n.js` on
2026-12-02, the checkout accepts only the full codes (`en-EN`, `sk-SK`, ...), so `en` is ignored. We changed
the examples to `en-EN`. Tell us if a two-letter code is meant to work there.

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:** The widget docs show `lang` as a JavaScript setting (`window.ZOOZA.widgets.<widget>.lang`)
on all five v1 widget pages. The registration page lists the full order in which the language is determined;
the profile page links to it.
**What will NOT be built (and why):** No examples of the flat `window.ZOOZA.lang`; it is named once as still
supported, because the namespaced form is the one we teach (`widgets-v1-to-api-docs-20261103-002`).
**Constraints agreed:** The docs go live after the widget release (met: `release_2026-12-02_10-35`). The order
is the one in "Constraints from our side". An unsupported value is skipped, not an error.
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| widgets-v1 | Release the `lang` setting for registration and profile; post the release note here | done 2026-12-02 |
| api-docs | Document the JavaScript `lang` setting and the updated order | written 2026-12-02; live with the next docs release |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:** 2026-12-02
**Outcome:** Built as agreed. The `lang` JavaScript setting is documented on all five v1 widget pages and is
live on https://docs.zooza.online (api-docs `main` `3370dca`). One question stays open and does not hold the
resolution: whether a two-letter code such as `en` is meant to work on the checkout widget. The docs now show
full codes (`en-EN`) there.
**Related specs/PRs:** none. widgets-v1 release `release_2026-12-02_10-35`; api-docs commit `eb01531`.
