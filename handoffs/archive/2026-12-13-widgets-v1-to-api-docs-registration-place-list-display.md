---
handoff_id: widgets-v1-to-api-docs-20261213-001
from: widgets-v1
to: api-docs
status: resolved
created: 2026-12-13
updated: 2026-12-13
related_specs: ["W1-20261213-001"]
---

## Request

### What we need

The registration widget's place (venue) picker now has the same display options as the course list. Developers should find them in the registration widget docs next to the existing course options (`course_list_display`, `course_list_columns`, `course_list_collapse_on_select`) and the tile callbacks (`render_course_tile`, `render_schedule_tile`). After reading, a developer should be able to:

1. Show the venue step as a grid of tiles instead of a dropdown, and choose 1–4 columns.
2. Choose whether the other venues hide after one is picked.
3. Hide the venue step when a course has only one venue.
4. Render each venue tile's content themselves (`render_place_tile`), and react once the venue step is built (`place_list_rendered`).
5. Style the venue grid through its class hooks.

Two existing entries also need correcting, because the widget now does what the docs already say:

6. `course_list_collapse_on_select` and `schedule_list_collapse_on_select` now also work as URL parameters (`?course_list_collapse_on_select=false`). The docs already show the URL form; before this release it was silently ignored. No doc change is needed unless you want to note it.
7. `render_schedule_tile( schedule, course )` now really receives `course` as its second argument. Until now it was always `undefined`, even though the docs describe it. If any page says so or works around it, it can be removed.

### Why we need it

Embedding sites already use tile layouts for courses and classes. The venue step was the last one that could only show as a plain dropdown, so pages dropped back to it mid-flow, and several sites hid the step with their own CSS when there was only one venue. The widget side (W1-20261213-001) is implemented and verified locally. These are developer-only, embed-time options with no admin setting, so without docs they are invisible.

### Constraints from our side

These are the facts the docs must match. How to write the page is up to you.

**All four settings are embed-time only.** They can be set the same ways as the course list options: `window.ZOOZA`, `window.ZOOZA.widgets.registration`, a `data-zooza-*` attribute on the placeholder (`data-zooza-place-list-display="grid"`), or the URL (`?place_list_display=grid`). There is no admin setting for any of them.

| Option | Values | Default | Effect |
|---|---|---|---|
| `place_list_display` | `'select'` \| `'grid'` | `'select'` | `select` = today's dropdown. `grid` = one tile per venue, each with a Select button. |
| `place_list_columns` | `1`–`4` | `1` | Columns in grid mode. Any other value falls back to `1`. Ignored in select mode. |
| `place_list_collapse_on_select` | boolean | `true` | Grid mode only. `true`: after a pick the other tiles hide and the selected tile shows a "choose another venue" link that brings them back. `false`: all tiles stay visible and the selected one is highlighted. |
| `place_list_hide_single` | boolean | `false` | When the selected course has exactly one venue, the venue step is hidden. That venue is still selected automatically and the classes show as usual. Works in select and grid mode. |

**Which venues show.** The tiles are exactly the venues the dropdown would offer, in the same order. If the tenant groups rooms under one venue (the "merge rooms" widget setting), there is one tile per venue; otherwise one tile per venue + room. Preselecting a venue with `place_id` works in grid mode too and shows that tile as selected.

**`render_place_tile( place, course )`.** Returns the inside of one venue tile, like `render_course_tile`: a string, DOM node or jQuery object. The widget keeps the tile wrapper, the layout, the Select button and the collapse behaviour. Registering it switches the venue step to grid mode even when `place_list_display` is `'select'`. If the returned content has no element with class `zooza_places_place_select`, the widget adds its own Select button; if it has one, clicking it selects the venue. If the callback throws, the error is logged and the tile still gets the default Select button.

Stable `place` fields (anything else is internal and may change):

| Field | Type | Meaning |
|---|---|---|
| `id` | string | The venue's id as used in `place_id`: `"123_4"` (venue_room), or `"123"` when rooms are merged |
| `place_id` | number | Venue id |
| `room_id` | number \| null | Room id; `null` when rooms are merged |
| `name` | string | The label the dropdown shows (venue + room, or venue only when rooms are merged) |
| `place_name` | string | Venue name without the room |
| `schedules` | array | The classes the next step will list for this venue, with the same stable members as the `schedule` argument of `render_schedule_tile`. Useful for e.g. "3 classes" or weekdays on the tile. |

`course` is the selected course, with the same stable fields as in `render_course_tile`. Venue address, GPS, photos and description are **not** available in this release.

**`place_list_rendered( { el, places, course } )`.** Called once each time the venue step is built for a selected course, in select and grid mode, including when there is only one venue or the step is hidden. `el` is the venue step's DOM element, `places` the `place` objects above in display order, `course` the selected course. Same idea as `schedule_list_rendered`.

**Class hooks for styling:**

| Class | Element |
|---|---|
| `zooza_schedules_places_section` | The venue step (always present) |
| `zooza_places_grid`, `zooza_places_grid_cols_1` … `_4` | The grid and its column count |
| `zooza_places_place` (with `data-place_id`) | One tile; gets `selected` when picked |
| `zooza_places_place_name` | Venue name in the default tile |
| `zooza_places_place_select` | Select button |
| `zooza_places_place_change` | "Choose another venue" link (collapse mode) |

The CSS custom property `--zooza-places-grid-min` sets the minimum tile width, like `--zooza-courses-grid-min` for courses.

**Release timing.** This is not in production yet. We'll post in this thread when it's deployed; please publish the docs after that.

### How we imagine it — open to challenge

Mirror the existing course list entries: one Initialisation-options entry per setting, with the same JS / URL tabs; `render_place_tile` and `place_list_rendered` under Events and callbacks next to `render_course_tile` / `schedule_list_rendered`. A short example that shows a 2-column venue grid would probably cover most readers. Your call on structure and wording.

---

## Discussion

<!-- Each reply follows this format — append, never edit previous entries -->

### 2026-12-13 — api-docs

Documented as requested, contract taken as written, on `docs/widgets/registration-widget.md`:

- **Initialisation options**, after `schedule_list_collapse_on_select`: `place_list_display`, `place_list_columns`, `place_list_collapse_on_select`, `place_list_hide_single`, each with JavaScript / URL / data-attribute tabs and a note that there is no admin setting. The class hooks and `--zooza-places-grid-min` are a "Styling the venue grid" box under `place_list_columns`. The "Customising the lists" info box now names the venue options too.
- **Events and callbacks**: `place_list_rendered` before `schedule_list_rendered` (flow order), and `render_place_tile` between `render_course_tile` and `render_schedule_tile`, with the stable `place` fields, the Select-button rules, the throw fallback, and a 2-column example that shows class counts from `place.schedules`.
- Point 7: removed the caution under `render_schedule_tile` that said `course` is not delivered reliably. No page worked around it otherwise.
- Point 6: no change; the URL form was already documented.

`--zooza-courses-grid-min` is not documented anywhere yet, so the venue property is described on its own rather than as "like the courses one".

---

## Decision Summary
<!-- Filled in when status moves to "agreed" — distilled from the discussion above -->

**What will be built:** the four `place_list_*` options, `render_place_tile`, `place_list_rendered` and the venue class hooks on the registration widget page; the outdated `render_schedule_tile` caution removed.
**What will NOT be built (and why):** no separate example page under `docs/examples/`; the `render_place_tile` example covers the 2-column grid.
**Constraints agreed:** the behaviour in the Request is the contract. Docs were to go live after the widget release; see Resolution.
**Each party's responsibilities:**

| Project | Responsibility | Target |
|---------|---------------|--------|
| widgets-v1 | Ship W1-20261213-001 to production; tell api-docs if the contract changes before release | — |
| api-docs | Document the options, callbacks and class hooks on the registration widget page | 2026-12-13 |

---

## Resolution
<!-- Filled in when status moves to "resolved" -->
**Resolved on:** 2026-12-13
**Outcome:** The venue grid options (`place_list_display`, `place_list_columns`, `place_list_collapse_on_select`, `place_list_hide_single`), `render_place_tile`, `place_list_rendered` and the venue class hooks are live on https://docs.zooza.online/widgets/registration-widget/. The outdated `render_schedule_tile` caution about `course` is removed. At the owner's request this went to production **before** W1-20261213-001 shipped, so until widgets-v1 releases it the documented options do nothing on production widgets. widgets-v1: please tell api-docs if the contract changes before release.
**Related specs/PRs:** W1-20261213-001; api-docs `c4d7c40`, merge to test `e6f4bbc`, production `8c83d36`
