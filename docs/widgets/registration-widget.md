---
title: Registration widget
description: The Zooza registration and booking form widget — settings, initialisation options, analytics events, and callbacks.
sidebar_position: 2
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import AiPrompt from '@site/src/components/AiPrompt';

# Registration/Booking widget

**This widget is used to place the registration / booking form on your website. You can place as many instances of this widget as you wish, there is no limit on this. Each form can have many of its settings overridden per instance. This allows you to pre-filter the classes that are listed in the form, or change its appearance and behaviour based on the use case you're solving.**

:::tip See it in practice
- [Multi-step trial booking](/examples/multi-step-trial-booking)
- [Branded course and session tiles](/examples/branded-booking-tiles)
- [Weekly timetable with filters](/examples/filtered-timetable)
- [Custom course catalogue](/examples/custom-catalogue)
- [Age-group tabs](/examples/age-tabs)
- [Block packages with selection limits](/examples/block-packages)
- [Package your customisation as a WordPress plugin](/examples/wordpress-plugin)
:::

## Installation

### WordPress

When your WordPress plugin is installed, just head to `Settings > Zooza` and from the dropdown of pages, select a page where you want the form to appear.

#### Shortcodes

You can also use shortcodes to place the form anywhere within the page. More configuration options for shortcodes is described below in their respective sections.

```plaintext
[zooza type="registration"]
```

### Wix

In Wix editor, click on Zooza widget. In the `Settings` panel, enter the api key and as a widget choose `Registration`.

### Embed code

Embed this widget with a placeholder element and the Zooza loader. The loader can sit in the `<body>` right after the placeholder, or in the `<head>` so the widget starts loading earlier. See [Choosing an embed method](./embed-methods.md) if you are not sure which one to use.

| Placeholder | Description | Example Value |
|---|---|---|
| `YOUR_API_KEY` | Replace with the API key found in the application under `Publish > Widget`. Appears once, on the placeholder (twice in the legacy script). | `abc123xyz` |
| `ZOOZA_API_URL` | Replace with the Zooza API URL for your region: Europe: `https://api.zooza.app`, UK: `https://uk.api.zooza.app`, UAE: `https://asia.api.zooza.app` | `https://api.zooza.app` |

<Tabs groupId="embed-method">
  <TabItem value="body" label="Body only" default>

Place the placeholder and the loader in the `<body>` of your page, where you want the widget to appear.

```html
<div data-zooza-widget='registration' data-zooza-id='YOUR_API_KEY'></div>
<script async src='ZOOZA_API_URL/widgets/v1/loader.js'></script>
```

Initialisation options can be set directly on the placeholder as [`data-zooza-*` attributes](./embed-methods.md#configuring-a-widget-on-the-placeholder).

  </TabItem>
  <TabItem value="head-body" label="Head + body">

Place the loader in the `<head>` of your page:

```html
<script async src='ZOOZA_API_URL/widgets/v1/loader.js'></script>
```

Then place the placeholder in the `<body>`, where you want the widget to appear:

```html
<div data-zooza-widget='registration' data-zooza-id='YOUR_API_KEY'></div>
```

Initialisation options can be set directly on the placeholder as [`data-zooza-*` attributes](./embed-methods.md#configuring-a-widget-on-the-placeholder).

  </TabItem>
  <TabItem value="legacy" label="Legacy script">

:::note Legacy embed
This is the original embed snippet. It remains fully supported and existing embeds keep working, but it is no longer maintained or developed. New capabilities, such as [`data-zooza-*` attributes](./embed-methods.md#configuring-a-widget-on-the-placeholder), are only available with the placeholder embed.
:::

Place the following snippet directly into the `<body>` of your page, where you want the widget to appear.

```html
<script data-version='v1' data-widget-id='zooza' id='YOUR_API_KEY' type='text/javascript'>
( function() {
function async_load(){
	document.body.setAttribute('data-zooza-api-url', 'ZOOZA_API_URL');
	var s = document.createElement('script'); s.type = 'text/javascript'; s.async = true;
	s.src = document.body.getAttribute('data-zooza-api-url') +
	 '/widgets/v1/?type=registration&ref=' + encodeURIComponent( window.location.href );
	var embedder = document.getElementById( 'YOUR_API_KEY' );
	embedder.parentNode.insertBefore( s, embedder );
}
if ( document.readyState !== 'loading' ) {
	async_load();
} else if ( document.addEventListener ) {
	document.addEventListener( 'DOMContentLoaded', async_load );
} else {
	document.attachEvent( 'onreadystatechange', function() {
		if ( document.readyState === 'complete' ) { async_load(); }
	} );
}
} )();
</script>
```

  </TabItem>
</Tabs>
<AiPrompt task="Embed the registration widget into my site">{`I'm integrating the Zooza registration/booking widget into my website.

Read the full Zooza widget & API documentation first for context:
https://docs.zooza.online/llms-full.txt

Here is the embed snippet I need to install:

<div data-zooza-widget='registration' data-zooza-id='YOUR_API_KEY'></div>
<script async src='ZOOZA_API_URL/widgets/v1/loader.js'></script>

Tasks:
1. Tell me exactly where in my page to place this snippet. Both lines can stay together in the <body>, or the loader <script> can move into <head> so the widget starts loading earlier — recommend what fits my site.
2. Replace YOUR_API_KEY with the key from Publish > Widget in my Zooza app — ask me for it.
3. Set ZOOZA_API_URL to my region: Europe https://api.zooza.app, UK https://uk.api.zooza.app, UAE https://asia.api.zooza.app.`}</AiPrompt>

<AiPrompt task="Style the widget to match my site's design">{`I've embedded the Zooza registration widget on my website and now I want it to match my site's existing design.

Read the Zooza widget documentation for the available CSS hooks and the "Use CSS" option:
https://docs.zooza.online/llms-full.txt

Tasks:
1. Inspect my site's current design tokens — primary colour, fonts, border radius, spacing.
2. Write CSS that styles the Zooza widget form (inputs, labels, the submit button, the course list/grid) to match my brand.
3. Keep the form accessible and responsive on mobile.

My brand: [describe your colours and fonts here, or point me at your stylesheet].`}</AiPrompt>

## Settings

These settings are managed within the Zooza's main application `Publish > Widget > Registration Form`.

### URL

Probably the most important setting there is. This will let Zooza know where your widget resides so that it can [redirect your customers](index.md#importance-of-a-url) to it when necessary.

### Availability

This will affect how the availability information is shown for classes.

| Value | Description | Example Value |
|---|---|---|
| Do not show | Availability information will be hidden | _n/a_ |
| Current status | This will show exact real-time numbered value, thus revealing how many users are already booked out of available capacity | _10/10_ |
| Text information (Default) | This will show text version of the above | _Last spot available_ |

### Submit button

| Value | Description | Example Value |
|---|---|---|
| Register (Default) | Default option | _Register_ |
| Register with obligation to pay | More intensive version of the default value | _Register with obligation to pay_ |

:::info Custom text
If you need custom text, refer to the translations section of this reference.
:::

### Price display for payment schedules

When the widget displays a list of available classes in this overview, it also lists the class price. If you sell courses that require recurring billing, you often don't want to show your customers the total price of the class at this point as it may be irrelevant at this stage. You can turn it off with this setting.

| Value | Description | Example Value |
|---|---|---|
| Total course price (default) | Default option | _300 €_ |
| Hide price | If class has payment schedule enabled the price won't be listed | _n/a_ |

### Course list display

By default, the widget renders the list of available courses as a `<select>` dropdown. If you have a small number of courses and want to make them more visually prominent, you can switch to a built-in tile grid. The grid is unstyled beyond a minimal layout — your site's CSS controls the look.

| Value | Description | Example Value |
|---|---|---|
| Dropdown (Default) | Courses appear as a single `<select>`. Best when you have many courses or want the most compact form. | _Course A / Course B / …_ |
| Grid | Courses appear as tiles in a configurable column grid. Each tile shows the course name, the first 5 lines of its description, and a Select button. | _2 × 2 grid of tiles_ |

:::info Per-page override
The setting above is the tenant-wide default. Individual pages can override it via [JavaScript](./embed-methods.md#setting-options-from-javascript) or URL query — useful when one landing page wants a grid and another wants the dropdown without flipping the tenant setting.

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                course_list_display: 'grid'
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?course_list_display=grid
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-course-list-display='grid'></div>
```

  </TabItem>
</Tabs>

Accepted values: `'select'`, `'grid'`. Anything else is ignored and the tenant setting is used.
:::

:::info Need a fully custom layout?
If the built-in grid doesn't match your design, register the [`render_course_tile`](#render_course_tile) callback to take over rendering of each tile. The widget falls back to the value of this setting whenever the callback isn't registered. Registering `render_course_tile` forces grid mode regardless of the tenant setting or any per-page override.
:::

### Course grid columns

Only applies when **Course list display** is set to **Grid**. Picks the number of columns the grid renders. Use 1 for a single-column list, 2–4 for a wider layout. The setting persists even when you switch the display back to Dropdown, so toggling between modes doesn't lose your column preference.

| Value | Description | Example Value |
|---|---|---|
| 1 (Default) | Single column — equivalent to a vertical list. | _Stacked tiles_ |
| 2 | Two columns. | _2 × N grid_ |
| 3 | Three columns. | _3 × N grid_ |
| 4 | Four columns. | _4 × N grid_ |

:::info Per-page override
The setting above is the tenant-wide default. Individual pages can override it via [JavaScript](./embed-methods.md#setting-options-from-javascript) or URL query.

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                course_list_columns: 3
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?course_list_columns=3
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-course-list-columns='3'></div>
```

  </TabItem>
</Tabs>

Accepted values: `1`, `2`, `3`, `4`. Values outside this range fall back to `1`.
:::

### Transfer the website visitor to the form

This is useful if the registration form is not on the top of the page and users will need to scroll to see it. By default this is turned off.

### Hide field for discount codes

This will hide the discount code form field in the booking form. By default this is turned on.

### Use CSS

This will load default Zooza styling. By default this is turned on. Typically you only want to override couple of styles but if you want, you can turn this off and create your own styling from scratch. However we recommend downloading the default styling and go from there, instead of building everything from scratch.

You can download the default css from this URL:

`API_URL/widgets/v1/css/?widget=YOUR_API_KEY&type=registration`

See [valid options](#embed-code) for `API_URL` and `YOUR_API_KEY` above.

## Initialisation options

You can customise how the widget is initialised per page — from JavaScript, as a [`data-zooza-*` attribute](./embed-methods.md#configuring-a-widget-on-the-placeholder) on the placeholder, or as a URL query parameter. Each option below shows the forms it accepts.

From JavaScript, set options under `window.ZOOZA.widgets.registration` in a `<script>` placed before the loader, so they apply to the registration widget only. See [Setting options from JavaScript](./embed-methods.md#setting-options-from-javascript) for how the namespace works and which form wins when an option is set more than once.

Some older options are still set through `document.zooza`. They are marked as such and keep working.

:::info Customising the course, venue and schedule lists
The widget gives you three ways to control how courses and classes appear:

1. **Admin Settings (with per-page override)** — [Course list display](#course-list-display) and [Course grid columns](#course-grid-columns). Tenant-wide defaults, also overridable per page via JavaScript / URL.
2. **[`course_list_collapse_on_select`](#course_list_collapse_on_select) / [`schedule_list_collapse_on_select`](#schedule_list_collapse_on_select) / [`place_list_collapse_on_select`](#place_list_collapse_on_select)** — JS or URL-query flags for keeping all tiles visible after a selection.
3. **[`render_course_tile`](#render_course_tile) / [`render_place_tile`](#render_place_tile) / [`render_schedule_tile`](#render_schedule_tile) callbacks** — return the inside of a single tile; the widget keeps owning the shell, click delegation, and collapse behaviour.

The venue step has no admin setting: show it as tiles with [`place_list_display`](#place_list_display) and [`place_list_columns`](#place_list_columns), or hide it for single-venue courses with [`place_list_hide_single`](#place_list_hide_single).

Callbacks always win over admin settings — registering `render_course_tile` forces grid mode even if **Course list display** is set to **Dropdown**.
:::

### `filter_courses`

_Type: Array, String_

This will allow you to limit which courses are shown in the booking form.

| Value | Description | Example Value |
|---|---|---|
| `YOUR_COURSE_ID` | Array of course ids. | `[ 123, 1234 ]` For WordPress see note in its tab. |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    document.zooza = {
        filter_courses: [ YOUR_COURSE_ID ]
    }
</script>
```

  </TabItem>
  <TabItem value="wp" label="WordPress">

Enter ids as a string delimited by pipe: `123|123`

```plaintext
[zooza type="registration" filter_courses="YOUR_COURSE_ID"]
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-filter-courses='123,456'></div>
```

Multiple values are comma-separated, not pipe-delimited as in the URL form.

  </TabItem>
</Tabs>

### `course_ids`

_Type: Array, String_

Limit the widget to specific courses. This is the JavaScript form of course filtering, and is the counterpart to [`filter_courses`](#filter_courses).

| Value | Description | Example Value |
|---|---|---|
| `YOUR_COURSE_ID` | Array of course ids. | `123` or `[ 123, 456 ]` |

:::note Placeholder embed ignores the flat form
With the placeholder embed, a flat `window.ZOOZA.course_ids` is ignored on purpose, because other widgets on the page could set it. Use `window.ZOOZA.widgets.registration.course_ids` or the `data-zooza-course-ids` attribute.
:::

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                course_ids: [ YOUR_COURSE_ID ]
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-course-ids='123,456'></div>
```

Multiple values are comma-separated, not pipe-delimited as in the URL form.

  </TabItem>
</Tabs>

### `course_id`

_Type: Integer_

Use this in URL query to filter classes by course. Only single course ID is allowed. You can combine this with `schedule_id` and `place_id` to preselect concrete class.

| Value | Description | Example Value |
|---|---|---|
| `YOUR_COURSE_ID` | Course ID. | `123` |

<Tabs groupId="config-surface">
  <TabItem value="url" label="URL Query">

```plaintext
https://sample-site.com/registration?course_id=YOUR_COURSE_ID
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-course-id='123'></div>
```

  </TabItem>
</Tabs>

### `filter_places`

_Type: Array, String_

This will limit the displayed classes based on given location(s). This filter uses place id thus doesn't allow for filtering to a classroom level.

| Value | Description | Example Value |
|---|---|---|
| `YOUR_PLACE_ID` | Array of place ids. | `[ 123, 1234 ]` For WordPress see note in its tab. |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    document.zooza = {
        filter_places: [ YOUR_PLACE_ID ]
    }
</script>
```

  </TabItem>
  <TabItem value="wp" label="WordPress">

Enter ids as a string delimited by pipe: `123|123`

```plaintext
[zooza type="registration" filter_places="YOUR_PLACE_ID"]
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-filter-places='123,456'></div>
```

Multiple values are comma-separated, not pipe-delimited as in the URL form.

  </TabItem>
</Tabs>

### `place_ids`

_Type: Array, String_

Limit the widget to specific venues. This is the JavaScript form of place filtering, and is the counterpart to [`filter_places`](#filter_places) in the same way [`course_ids`](#course_ids) is the counterpart to [`filter_courses`](#filter_courses).

:::note Placeholder embed ignores the flat form
With the placeholder embed, a flat `window.ZOOZA.place_ids` is ignored on purpose, because other widgets on the page could set it. Use `window.ZOOZA.widgets.registration.place_ids` or the `data-zooza-place-ids` attribute.
:::

| Value | Description | Example Value |
|---|---|---|
| `YOUR_PLACE_ID` | Array of place ids. | `3` or `[ 3, 8 ]` |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                place_ids: [ YOUR_PLACE_ID ]
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-place-ids='3,8'></div>
```

Multiple values are comma-separated, not pipe-delimited as in the URL form.

  </TabItem>
</Tabs>

### `place_id`

_Type: String_

Use this in URL query to filter classes by place. Only single place ID is allowed. You can combine this with `schedule_id` and `course_id` to preselect concrete class.

| Value | Description | Example Value |
|---|---|---|
| `YOUR_PID` | PID consists of `place_id` and a `room_id`. They are concatenated using underscore. If you don't want to specify room, just use zero (`123_0`) | `123_123` |

<Tabs groupId="config-surface">
  <TabItem value="url" label="URL Query">

```plaintext
https://sample-site.com/registration?place_id=YOUR_PID
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-place-id='123'></div>
```

  </TabItem>
</Tabs>

### `schedule_id`

_Type: Integer_

Use this in URL query to filter classes by their ID. Only single class ID is allowed. You **NEED** to combine this with `place_id` and `course_id` to preselect concrete class. All three parameters need to be present if you want to select concrete class.

| Value | Description | Example Value |
|---|---|---|
| `YOUR_CLASS_ID` | Class id | `123` |

<Tabs groupId="config-surface">
  <TabItem value="url" label="URL Query">

```plaintext
https://sample-site.com/registration?schedule_id=YOUR_SCHEDULE_ID
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-schedule-id='123'></div>
```

  </TabItem>
</Tabs>

### `labels_in`

_Type: Array of strings, or pipe-delimited string_

Show only courses tagged with at least one of the listed labels. Values are **label names** as shown in the admin UI — case-sensitive, including spaces and punctuation (e.g. `"Summer 2026"`, `"Kids — beginners"`). Label ids are not accepted here; the legacy id-based label filter is a separate, untouched mechanism.

Composes with [`labels_not_in`](#labels_not_in) (AND), and with [`course_ids`](#course_ids) / [`filter_places`](#filter_places) / [`schedule_id`](#schedule_id) (also AND). An empty array, empty string, or omitted value means no filter.

This option works alongside the [tile-grid course list](#course-list-display) and the [`render_course_tile`](#render_course_tile) callback — label filtering is applied first, then the surviving courses are rendered in whatever display mode you've chosen.

:::info Private labels are silently invisible
Private (admin-only) labels never match for embedders. There is no client-visible difference between "label doesn't exist" and "label exists but is private" — both produce zero matches. If a label is unpublished after the widget is embedded, the courses tagged with it will silently disappear from the list.
:::

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                labels_in: [ "Summer 2026", "Kids — beginners" ]
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?labels_in=Summer 2026|Kids — beginners
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-labels-in='Summer 2026,Autumn 2026'></div>
```

Multiple values are comma-separated, not pipe-delimited as in the URL form.

  </TabItem>
</Tabs>

### `labels_not_in`

_Type: Array of strings, or pipe-delimited string_

Hide courses tagged with any of the listed labels. Values are **label names** as shown in the admin UI — case-sensitive, including spaces and punctuation. Label ids are not accepted.

Composes with [`labels_in`](#labels_in) (AND), and with [`course_ids`](#course_ids) / [`filter_places`](#filter_places) / [`schedule_id`](#schedule_id). An empty array, empty string, or omitted value means no filter.

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                labels_not_in: [ "Archived", "Internal" ]
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?labels_not_in=Archived|Internal
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-labels-not-in='Archived,Internal'></div>
```

Multiple values are comma-separated, not pipe-delimited as in the URL form.

  </TabItem>
</Tabs>

### `metadata_in`

_Type: Object — per-key value is an array of strings or pipe-delimited string_

:::note JavaScript only
This option takes an object keyed by metadata name. It cannot be set as a `data-zooza-*` attribute on a head/body placeholder — HTML attributes are strings. Use a `<script>` block alongside the placeholder.
:::


Show only courses whose metadata matches at least one of the listed values for each listed key. Keys and values are matched **verbatim** against the company's metadata catalogue — case-sensitive, including whitespace and punctuation. Multiple keys compose as **AND across keys** (a course must satisfy every listed key); within a single key the listed values match as **OR** (the course's value for that key must equal one of them).

Composes with [`metadata_not_in`](#metadata_not_in) (AND), with [`labels_in`](#labels_in) / [`labels_not_in`](#labels_not_in), and with the existing id-based filters [`course_ids`](#course_ids) / [`filter_places`](#filter_places) / [`schedule_id`](#schedule_id) (also AND). An empty per-key value drops that key from the wire; an empty top-level config means no metadata filter is applied.

This option works alongside the [tile-grid course list](#course-list-display) and the [`render_course_tile`](#render_course_tile) callback — metadata filtering is applied first, then the surviving courses are rendered. The same data is exposed on `course.metadata` inside the per-tile callback, so you can both filter and display from the same source.

:::info JavaScript form is safe for special characters; URL form is raw
The widget URL-encodes metadata keys and values when constructing the api request from the JavaScript form, so `&`, `=`, `+`, `#`, spaces, and punctuation are all safe to use in `window.ZOOZA.widgets.registration.metadata_in`. The URL Query form is **not** auto-encoded — if you write the URL by hand (or template it server-side), encode `&`, `=`, `#`, and `+` yourself, the same way you would for any query parameter.
:::

:::info Private metadata keys are silently invisible
Private (admin-only) metadata keys never match for embedders. There is no client-visible difference between "key doesn't exist" and "key exists but is private" — both produce zero matches for that key. If a key is unpublished after the widget is embedded, the courses tagged with it will silently fall out of the list.
:::

<Tabs>
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                metadata_in: {
                    color: [ "red", "blue" ],
                    age_band: "6-8"
                }
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?metadata_in[color]=red|blue&metadata_in[age_band]=6-8
```

  </TabItem>
</Tabs>

### `metadata_not_in`

_Type: Object — per-key value is an array of strings or pipe-delimited string_

:::note JavaScript only
This option takes an object keyed by metadata name. It cannot be set as a `data-zooza-*` attribute on a head/body placeholder — HTML attributes are strings. Use a `<script>` block alongside the placeholder.
:::


Hide courses whose metadata matches any of the listed values for the listed keys. Match rules are identical to [`metadata_in`](#metadata_in) — keys and values verbatim, case-sensitive, multiple keys compose as **AND** (a course must avoid every match), values within a single key match as **OR**.

Composes with [`metadata_in`](#metadata_in) (AND), with [`labels_in`](#labels_in) / [`labels_not_in`](#labels_not_in), and with the existing id-based filters [`course_ids`](#course_ids) / [`filter_places`](#filter_places) / [`schedule_id`](#schedule_id). An empty per-key value drops that key from the wire; an empty top-level config means no metadata filter is applied.

<Tabs>
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                metadata_not_in: {
                    archived: [ "true" ]
                }
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?metadata_not_in[archived]=true
```

  </TabItem>
</Tabs>

### `course_list_collapse_on_select`

_Type: Boolean_

By default, when a customer picks a course from the grid, the other tiles are hidden so the form can focus on the next step. The selected tile gets a "back to all courses" affordance the customer can use to change their mind. Set this to `false` to keep every tile visible at all times — useful when you want customers to compare courses side by side as they progress.

Only meaningful when [Course list display](#course-list-display) is set to **Grid**. In Dropdown mode the setting has no effect.

| Value | Description | Example Value |
|---|---|---|
| `true` (Default) | After a customer picks a course, other tiles are hidden until they pick "back to all courses". | _Focused single-tile view_ |
| `false` | All tiles stay visible after a selection; the chosen tile is highlighted with a `selected` class. | _Side-by-side comparison_ |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                course_list_collapse_on_select: false
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?course_list_collapse_on_select=false
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-course-list-collapse-on-select='false'></div>
```

  </TabItem>
</Tabs>

### `schedule_list_collapse_on_select`

_Type: Boolean_

By default, after the customer picks a class from the schedule list, the other classes are hidden and the chosen one stays on screen with a "change" link. Set this to `false` to keep all classes visible — useful when customers should be able to scan the full list as they fill in the form, or when the form sits beside a fixed schedule overview.

| Value | Description | Example Value |
|---|---|---|
| `true` (Default) | After a class is picked, the other tiles collapse. The chosen tile shows a "change" link. | _Focused single-tile view_ |
| `false` | All tiles remain visible after a selection. | _Full schedule stays on screen_ |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                schedule_list_collapse_on_select: false
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?schedule_list_collapse_on_select=false
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-schedule-list-collapse-on-select='false'></div>
```

  </TabItem>
</Tabs>

### `place_list_display`

_Type: String_

Shows the venue step as a dropdown or as a grid of tiles, the same choice [Course list display](#course-list-display) gives for courses. In grid mode each venue gets a tile with a Select button. The tiles are the venues the dropdown would offer, in the same order: one tile per venue when the "merge rooms" widget setting groups rooms under their venue, otherwise one tile per venue and room. A venue preselected with [`place_id`](#place_id) shows as the selected tile.

There is no admin setting for this option; set it per page.

| Value | Description | Example Value |
|---|---|---|
| `'select'` (Default) | The venue step is a dropdown. | _Dropdown_ |
| `'grid'` | One tile per venue, each with a Select button. | _Venue tiles_ |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                place_list_display: 'grid'
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?place_list_display=grid
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-place-list-display='grid'></div>
```

  </TabItem>
</Tabs>

Registering [`render_place_tile`](#render_place_tile) switches the venue step to grid mode even when this option is `'select'`.

### `place_list_columns`

_Type: Integer_

The number of columns in the venue grid. Only applies when [`place_list_display`](#place_list_display) is `'grid'` (or [`render_place_tile`](#render_place_tile) is registered); in dropdown mode it is ignored.

| Value | Description | Example Value |
|---|---|---|
| `1` (Default) | Single column, a vertical list of tiles. | _Stacked tiles_ |
| `2` | Two columns. | _2 × N grid_ |
| `3` | Three columns. | _3 × N grid_ |
| `4` | Four columns. | _4 × N grid_ |

Any other value falls back to `1`.

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                place_list_display: 'grid',
                place_list_columns: 2
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?place_list_display=grid&place_list_columns=2
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-place-list-display='grid'
     data-zooza-place-list-columns='2'></div>
```

  </TabItem>
</Tabs>

:::tip Styling the venue grid
The venue step and its tiles carry these classes, so you can style them from your own stylesheet:

| Class | Element |
|---|---|
| `zooza_schedules_places_section` | The venue step (always present, in dropdown and grid mode) |
| `zooza_places_grid`, `zooza_places_grid_cols_1` … `zooza_places_grid_cols_4` | The grid and its column count |
| `zooza_places_place` (with `data-place_id`) | One venue tile; gets the `selected` class when picked |
| `zooza_places_place_name` | The venue name in the default tile |
| `zooza_places_place_select` | The Select button |
| `zooza_places_place_change` | The "choose another venue" link (collapse mode) |

The CSS custom property `--zooza-places-grid-min` sets the minimum tile width:

```css
.zooza_places_grid {
    --zooza-places-grid-min: 220px;
}
```
:::

### `place_list_collapse_on_select`

_Type: Boolean_

What happens to the other venue tiles after the customer picks one. Grid mode only; in dropdown mode it has no effect.

| Value | Description | Example Value |
|---|---|---|
| `true` (Default) | The other tiles hide. The selected tile shows a "choose another venue" link that brings them back. | _Focused single-tile view_ |
| `false` | All tiles stay visible; the chosen tile is highlighted with a `selected` class. | _Side-by-side comparison_ |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                place_list_collapse_on_select: false
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?place_list_collapse_on_select=false
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-place-list-collapse-on-select='false'></div>
```

  </TabItem>
</Tabs>

### `place_list_hide_single`

_Type: Boolean_

Hides the venue step when the selected course has exactly one venue. That venue is still selected automatically and the classes show as usual, so the customer goes straight from the course to its classes. Works in dropdown and grid mode.

| Value | Description | Example Value |
|---|---|---|
| `false` (Default) | The venue step is always shown, even with a single venue. | _Venue step visible_ |
| `true` | With exactly one venue, the step is hidden and that venue is selected. | _Course → classes_ |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                place_list_hide_single: true
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
?place_list_hide_single=true
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-place-list-hide-single='true'></div>
```

  </TabItem>
</Tabs>

[`place_list_rendered`](#place_list_rendered) still fires when the step is hidden.

### `ps` (Payment schedule type)

_Type: String_

Use this setting either in combination with **f** or as a standalone preset to preselect first instance of available payment schedules by type.

Allowed values:

| Value | Label |
|---|---|
| `single_payment` | Single payment |
| `in_advance` | In advance |
| `by_attendance` | By attendance |
| `pay_as_you_go` | Pay as you go |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                ps: 'pay_as_you_go'
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
https://sample-site.com/registration?ps=pay_as_you_go
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-ps='pay_as_you_go'></div>
```

  </TabItem>
</Tabs>

### `f` (Payment schedule frequency)

_Type: String_

Use this setting either in combination with **ps** or as a standalone preset to preselect first instance of available payment schedules by frequency.

Allowed values:

| Value | Label |
|---|---|
| `monthly` | Monthly |
| `quarterly` | Quarterly |
| `half_yearly` | Half yearly |
| `yearly` | Yearly |
| `after_events` | After events |
| `absolute` | Absolute |
| `segments` | Blocks |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                f: 'yearly'
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
https://sample-site.com/registration?f=yearly
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-f='yearly'></div>
```

  </TabItem>
</Tabs>

### `multi_step_form`

_Type: Bool_

By default the registration form appears as a single step form, that reveals its parts as user navigates through a selection. You can turn this form into multiple steps:

- Course/Class selection
- Personal information
- Product options (optional)
- Payment options

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                multi_step_form: true
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="url" label="URL Query">

```plaintext
https://sample-site.com/registration?multi_step_form=true
```

  </TabItem>
  <TabItem value="wp" label="WordPress">

```plaintext
[zooza type="registration" multistep="true"]
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-multi-step-form='true'></div>
```

  </TabItem>
</Tabs>

### `preferred_currency`

_Type: String (Three letter ISO 4217 code)_

This settings will override default currency shown in the form which is based on your Zooza account's region. Even though the form will display prices for your currency, in order for this to work, your currency also needs to be set up on the course level for every course shown in the booking form. This setting can be done in: `Courses > COURSE > Settings > Price settings > Additional currencies`

:::warning When to use this
This enables you to sell your classes in different currency than defined by your region. If you want to collect money for all bookings in the same currency consider changing the region. This setting is intended for cases where you want to allow dual currency regime on a subset of your products.
:::

| Value | Description | Example Value |
|---|---|---|
| `CODE` | Three letter ISO 4217 currency code | `CZK` |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                preferred_currency: CODE
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-preferred-currency='CZK'></div>
```

  </TabItem>
</Tabs>

### `print_debug`

_Type: Bool_

This will print additional debug information to the browser's console. It is especially useful for tracking translations if you want to replace some of the default texts.

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                print_debug: true|false
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-print-debug='true'></div>
```

  </TabItem>
</Tabs>

### `translations`

_Type: Object_

:::note JavaScript only
This option takes an object of custom strings. It cannot be set as a `data-zooza-*` attribute on a head/body placeholder — HTML attributes are strings. Use a `<script>` block alongside the placeholder.
:::


If you want to replace any of the text used in the booking form, you can do that by providing your own custom translations.

:::note When to use this
Within Zooza's course settings there are plenty of customisation options especially for input fields regarding personal information. You can change them directly in the `Courses > COURSE > Settings > Online registration` or `Courses > COURSE > Settings > Additional fields` without any need for coding.

On top of that, please bear in mind that by providing custom translations you are changing the text value for all products/texts displayed on this widget's instance. Therefore if possible, stay away from changing the meaning of the text or omitting useful information as this may hinder your conversion rates.
:::

| Placeholder | Description | Example Value |
|---|---|---|
| `KEY` | Translation key that appears in the booking form | `registration.step_select_course` |
| `TRANSLATION` | Your custom text that will replace the default translation | `Select course` |

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                translations: {
                    KEY : TRANSLATION
                }
            }
        }
    }
</script>
```

:::note How to find KEY
Enable `print_debug` mode and open your browser's console. You will see printouts like this: `Text Key: notifications.title Translation: Notifications`. The `Text key` is the key used by application and `Translation` is its default translation. Notice that keys appear as you progress through the form. You can identify each key by searching for the Translation in the console.
:::

**Example**

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                translations: {
                    'registration.step_select_course' : 'Select course',
                    'overview.your_discounts' : 'Your discounts',
                    'course_detail.accordion_free_events' : 'Free lessons',
                }
            }
        }
    }
</script>
```

<AiPrompt task="Customise the widget's text labels">{`I want to customise the text labels shown in my Zooza registration widget using the translations option.

Read the Zooza widget documentation for the translations option and how to find translation keys:
https://docs.zooza.online/llms-full.txt

Tasks:
1. Give me a window.ZOOZA.widgets.registration script block with a translations object.
2. Override the labels I list below with my preferred wording, using the correct translation keys.
3. Tell me where to place this script relative to the widget embed snippet.

Labels I want to change:
- [e.g. the "Register" button -> "Book your spot"]
- [add more here]

If you don't know a key, tell me to enable print_debug and read it from the browser console.`}</AiPrompt>

### `registration_display_mode`

_Type: [Enum](../enums.md#registration_display_mode)_

By default, if class supports more registration modes (e.g. Trial registrations or Segments), registration widget will present customer with all available options. If you want to limit this, you can do that using this property.

Example usages:

- Your class contains blocks and you only want your customers to select the blocks
- You offer trial lessons on a landing page for new customers. And you place a second instance of the widget in the members area where you'll offer more options

| Value | Description | Example Value |
|---|---|---|
| `REGISTRATION_DISPLAY_MODE` | [Enum](../enums.md#registration_display_mode) of your choice | `trials_only` |

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                registration_display_mode: REGISTRATION_DISPLAY_MODE
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-registration-display-mode='trials_only'></div>
```

  </TabItem>
</Tabs>

### `lang`

_Type: String (BCP 47 locale code)_

Language of the widget is defined by your Zooza account. You can change this language in `Settings > General > Language`. However, you can override widget's language by setting its `lang` property to one of [supported languages](../enums.md#supported-languages).

| Value | Description | Example Value |
|---|---|---|
| `LANGUAGE_CODE` | [Language code](../enums.md#supported-languages) of your choice | `en-EN` |

<Tabs groupId="config-surface">
  <TabItem value="url" label="URL Query">

```plaintext
https://sample-site.com/registration?lang=LANGUAGE_CODE
```

  </TabItem>
  <TabItem value="html" label="HTML">

```html
<html lang="LANGUAGE_CODE">
</html>
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-lang='en-EN'></div>
```

  </TabItem>
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                lang: 'en-EN'
            }
        }
    }
</script>
```

  </TabItem>
</Tabs>

:::info How display language is determined
Although the widget's language is mainly determined by language set in your account, it is not the only determinant. The widget uses the first of these that gives a supported language:

1. URL Query `lang` parameter
2. `data-zooza-lang` attribute on the placeholder
3. `lang` in `window.ZOOZA.widgets.registration`
4. `lang` in the flat `window.ZOOZA` object _(still supported; prefer `window.ZOOZA.widgets.registration`)_
5. the language the visitor chose earlier on your website, remembered in their browser _(set when they use the language selector at the bottom of the widget)_
6. `lang` attribute of `html` tag
7. language set in the Zooza

A value that is not a [supported language](../enums.md#supported-languages) is skipped, and the widget moves on to the next source.
:::

:::note A preset language and the visitor's own choice
The language selector works through the `lang` URL parameter, so a visitor's choice always wins on the page where they make it. On later visits a language you preset, as a data attribute or in JavaScript, comes before the choice the browser remembered. Leave the language unset if returning visitors should keep the one they picked.
:::

:::info Multilingual websites
If you have multilingual website and you are using a content management system (such as WordPress) then you don't need to set up anything as these systems will typically set current page's language `html` attribute and the widget will automatically use this prior selecting the language defined in your account _(as described in box above)_.
:::

## Campaign attribution (UTM)

Every booking made through the registration widget can record the campaign that brought the customer in. Zooza stores the campaign on the registration, and you can read it back through the API, for example to attribute each confirmed booking to a campaign in your own reporting.

### What a booking records

| Value | Meaning |
|---|---|
| `utm_source` | Where the traffic came from, e.g. `google`, `newsletter` |
| `utm_medium` | The channel, e.g. `cpc`, `email` |
| `utm_campaign` | The campaign name |
| `utm_term` | The paid keyword |
| `utm_content` | The ad or link variant |

Only these five values are recorded on bookings. Click IDs (`gclid`, `fbclid`), the page URL and the referrer are not. (The [contact widget](./contact-widget.md#attribution) records those on enquiries.)

Each value is trimmed, cut to 255 characters, and left out when empty. If none of the five has a value, the booking records no campaign.

The values are returned as `utm_source` … `utm_content` on the registration in [`GET /v3/registrations/{ID}`](/api/reference#tag/registrations/GET/registrations/{ID}). They are `null` when the booking carried no value.

### Where the values come from

For **each value separately**, the widget uses the first source that has one:

1. **Your site** — values your page hands to the widget ([see below](#handing-over-your-own-utm-values)).
2. **First-touch memory** — values the widget remembered from an earlier visit, only if you [turned it on](#remembering-the-first-campaign).
3. **The page URL** — `?utm_source=…&utm_campaign=…` on the page where the widget runs.

Because each value is resolved on its own, a site that hands over only `utm_source` still gets `utm_campaign` from the URL, if it is there.

The values are read when the customer submits the booking, so values you hand over after the page has loaded still count.

### Why your site needs to keep the UTM values

UTM parameters exist only in the address of the page the visitor landed on. Google and Meta do not store them or hand them back, and the browser has no shared place that keeps them. Once the visitor clicks to another page, the UTMs are gone unless code on your site saved them.

So without any work on your side, a booking records a campaign only when the ad links straight to the page with the widget and the visitor books in that same visit. To cover the common journeys:

- **The visitor browses before booking, or comes back later.** Save the UTMs when they land, then hand them to the widget. On the same domain, [first-touch memory](#remembering-the-first-campaign) can do this for you without code.
- **The visitor lands on one domain and books on another** (for example, a landing page on `my-campaign.com`, with the booking form on `my-school.com`). Only your own code can carry the values across. Browser storage is per domain, so the widget cannot do it.

### Handing over your own UTM values

There are two ways to hand over UTMs to the widget. They do the same thing.

**As a setting**, when the values are known before the widget loads:

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                attribution: {
                    utm_source: 'newsletter',
                    utm_campaign: 'spring_sale'
                }
            }
        }
    }
</script>
```

  </TabItem>
</Tabs>

The flat form `window.ZOOZA.attribution` is still supported, but prefer the `widgets.registration` form for new pages. See [Setting options from JavaScript](./embed-methods.md#setting-options-from-javascript).

**By calling `window.ZOOZA.set_attribution()`**, once the widget has loaded, for example after your code has read a cookie:

```javascript
window.ZOOZA.set_attribution({
    utm_source: 'newsletter',
    utm_campaign: 'spring_sale'
});
```

- The method is available only after the registration widget has loaded. Before that, use the setting.
- Each call replaces the values handed over before. Values left out of a call fall back to first-touch memory or the URL.
- Only the five `utm_*` keys are used. Other keys and values that are not strings are ignored.

#### Example: capture on landing, hand over at booking

This snippet does both steps. Add it to **every page** of your site, before the Zooza loader. On a page with UTMs in the address, it saves them in a first-party cookie for 30 days. On the page with the booking form, it hands the saved values to the widget.

```html
<script>
(function () {
    var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    var COOKIE = 'site_utm';
    var DAYS = 30;

    // 1. On landing: save the UTMs from the address, if there are any.
    var params = new URLSearchParams(window.location.search);
    var found = {};
    KEYS.forEach(function (key) {
        var value = params.get(key);
        if (value) { found[key] = value; }
    });
    if (Object.keys(found).length) {
        document.cookie = COOKIE + '=' + encodeURIComponent(JSON.stringify(found)) +
            '; max-age=' + (DAYS * 86400) + '; path=/; SameSite=Lax';
        // To share the cookie across subdomains, add: '; domain=.your-site.com'
    }

    // 2. Hand the saved UTMs to the registration widget.
    var match = document.cookie.match(new RegExp('(?:^|; )' + COOKIE + '=([^;]*)'));
    if (match) {
        try {
            window.ZOOZA = window.ZOOZA || {};
            window.ZOOZA.widgets = window.ZOOZA.widgets || {};
            window.ZOOZA.widgets.registration = window.ZOOZA.widgets.registration || {};
            window.ZOOZA.widgets.registration.attribution = JSON.parse(decodeURIComponent(match[1]));
        } catch (e) { /* ignore a malformed cookie */ }
    }
})();
</script>
```

Adjust it to your needs:

- **Last touch instead of first touch.** As written, every visit that has UTMs overwrites the cookie, so the latest campaign wins. To keep the first campaign, save only when the cookie isn't set yet.
- **Cross-domain journeys.** A cookie can't be read on another domain. Carry the values over in the link to the booking domain, for example `https://my-school.com/book?utm_source=…`. The widget picks them up from the URL, or this snippet saves them on that domain.
- **Other options already on the page.** The snippet adds to `window.ZOOZA` without replacing it. If another `<script>` later assigns `window.ZOOZA = {...}`, put this snippet after it.

:::warning Consent
Saving campaign parameters in the visitor's browser is generally treated as marketing tracking. Do it only if your website has the visitor's consent, for example through your cookie consent manager.
:::

### Remembering the first campaign

For return visits on the **same domain**, the widget can remember campaigns itself, with no code on your side. Turn it on with `attribution_first_touch`:

- The first time the widget loads with UTMs in the URL, it saves them in the visitor's `localStorage` under the key `zooza_registration_first_touch`. Only the five UTM values are saved.
- Later visits without UTMs book with the saved values. Later visits with different UTMs do not overwrite them, so the first campaign wins until the saved values expire.
- `attribution_max_age_days` sets how long they are kept: from 1 to 90 days, 30 by default.
- It is off by default. Nothing is saved unless you turn it on.

Values are saved only on pages where the registration widget is embedded, and only for the domain of that page. First-touch memory does not cover cross-domain journeys. For those, [hand over your own values](#handing-over-your-own-utm-values). They take priority over the remembered ones.

<Tabs groupId="config-surface">
  <TabItem value="js" label="JavaScript">

```javascript
<script>
    window.ZOOZA = {
        widgets: {
            registration: {
                attribution_first_touch: true,
                attribution_max_age_days: 60
            }
        }
    }
</script>
```

  </TabItem>
  <TabItem value="data" label="Data attribute">

```html
<div data-zooza-widget='registration'
     data-zooza-id='YOUR_API_KEY'
     data-zooza-attribution-first-touch='true'
     data-zooza-attribution-max-age-days='60'></div>
```

  </TabItem>
</Tabs>

:::warning Consent
As with your own snippet, turn this on only if your website has the visitor's consent to campaign tracking.
:::

## Analytics

The registration widget sends the events below to every analytics tool it finds on the page. Nothing needs to be set up in Zooza — each event goes to whichever of these is already installed:

- **Google Tag Manager** — pushed to `dataLayer` with the event name in `event`
- **Google Analytics 4** (`gtag`) — sent as `gtag('event', <event name>, <event data>)`
- **Meta Pixel** (`fbq`) — sent as a custom event: `fbq('trackCustom', <event name>, <event data>)`

The same event names and event data are used for all of them.

| Event | Description | Event data |
|---|---|---|
| `zooza_event_form_loaded` | Triggered when the registration form is displayed to the user | `zooza_form_loaded`: true |
| `zooza_event_form_submit_start` | Triggered when the user clicks submit and the form passes validation, **before** the booking is accepted. Not a conversion: the booking can still fail after it | value keys (see below) |
| `zooza_event_form_submit_done` | Triggered when the registration has been accepted. Fires once per successful registration. **Recommended conversion event** | `zooza_form_submit_done`: true + value keys (see below) |
| `zooza_event_form_submit_error` | Triggered when the server rejects the submitted form (e.g. the booking failed) | `zooza_form_submit_error`: true |
| `zooza_event_form_submit_thank_you` | Triggered after `form_submit_done` when the user lands on the confirmation and no payment step follows | `zooza_form_submit_thank_you`: true + value keys (see below) |
| `zooza_event_form_submit_go_to_payment` | Triggered after `form_submit_done` when the user is sent to pay | `zooza_form_submit_go_to_payment`: true + value keys (see below) |
| `zooza_event_payment_response` | Triggered when the user returns from the payment gateway | `zooza_payment_response`: `true` if the payment succeeded, otherwise `false` |
| `zooza_event_confirm_registration` | Triggered when the user clicks the confirmation link in the email | `zooza_registration_id` (int) |
| `zooza_event_enroll_started` | Triggered when the user opens the enrolment link from an email (e.g. after a trial lesson) | `zooza_enroll_started`: true |
| `zooza_event_reenroll_started` | Triggered when the user opens the re-enrolment link from an email | `zooza_reenroll_started`: true |
| `zooza_event_accept_waitlist` | Triggered when a user accepts a spot from a waitlist notification (for make-up lessons) | `zooza_accept_waitlist`: true |
| `zooza_event_turn_off_notifications` | Triggered when the user disables notifications in Full courses | `zooza_turn_off_notifications`: true |
| `zooza_event_turn_off_upcoming_events_notifications` | Triggered when the user disables reminders in Open courses | `zooza_turn_off_upcoming_events_notifications`: true |
| `zooza_event_cancel_event` | Triggered when the user cancels a session via the email link | `zooza_cancel_event`: true |
| `zooza_event_share_link_opened` | Triggered when a Share link is opened | `zooza_share_link_opened`: true |
| `zooza_event_verify_identity_opened` | Triggered when the user opens an identity verification link from an email | `zooza_verify_identity_opened`: true |
| `zooza_event_verify_identity_confirmed` | Triggered when the user completes identity verification | `zooza_verify_identity_confirmed`: true |

For a single registration, `zooza_event_form_submit_go_to_payment` and `zooza_event_form_submit_thank_you` never both fire. It is always one or the other.

### Order value

The order value is sent on `zooza_event_form_submit_start`, `zooza_event_form_submit_done`, `zooza_event_form_submit_go_to_payment` and `zooza_event_form_submit_thank_you`. The amounts match the price summary the user sees in the widget, in the same currency.

| Key | Meaning |
|---|---|
| `zooza_total_price` | Whole order value: what is paid now plus what is paid later (instalments or the rest after a down payment). Includes add-on products and discounts. |
| `zooza_pay_now` | The part due right away. Equal to `zooza_total_price` unless the order is split into instalments or a down payment. |
| `zooza_currency` | ISO currency code, e.g. `EUR`. |

Both amounts are numbers rounded to 2 decimals. A free or trial registration sends `0`.

`zooza_event_payment_response` carries no value. It fires on a new page load after the user returns from the payment gateway, when the order value is no longer available. Use the value recorded at `form_submit_done` or `form_submit_go_to_payment` instead.

In Google Tag Manager, use a **Custom Event** trigger on `zooza_event_form_submit_done` for your conversion tag. Read `zooza_total_price` and `zooza_currency` with **Data Layer Variables** and pass them as the conversion value and currency.

### Meta Pixel events

If Meta Pixel is installed on the page, every event in the table above arrives in Meta as a **custom event** with the same name, for example `zooza_event_form_submit_done`, with the event data as its parameters.

The widget also sends two Meta **standard events** alongside them, with Meta's own `value` and `currency` parameters, so value-based optimisation works without any setup:

| Standard event | Sent together with | Parameters |
|---|---|---|
| `CompleteRegistration` | `zooza_event_form_submit_done` | `value`: `zooza_total_price`; `currency` |
| `InitiateCheckout` | `zooza_event_form_submit_go_to_payment` | `value`: `zooza_pay_now`; `currency` |

The widget does not send `Purchase`. The value is recorded when the registration is accepted, not after the payment.

:::warning Avoid double counting
Use **either** the standard `CompleteRegistration` event **or** a custom conversion built on `zooza_event_form_submit_done` / `zooza_event_form_submit_thank_you` as your conversion, never both. Both fire for the same registration, so optimising on both counts every registration twice. If you already have custom conversions built on the `zooza_event_*` events, either keep them and ignore `CompleteRegistration`, or switch your campaigns to `CompleteRegistration` and retire the custom conversions.
:::

To check your setup, open **Events Manager**, select your Pixel and use **Test events** while you go through a registration. You should see the `zooza_event_*` custom events and `CompleteRegistration` (plus `InitiateCheckout` for paid registrations).

If no Pixel is on the page, the widget logs `Meta Pixel not initialized.` to the browser console. This is harmless and can be ignored.

<AiPrompt task="Track registrations as conversions">{`I want to track registrations made through the Zooza registration widget on my website as conversions, including the order value.

Read the Zooza widget documentation for the registration widget's analytics events:
https://docs.zooza.online/llms-full.txt

My setup: [Google Tag Manager / GA4 via gtag / Meta Pixel — describe what is on your site].

Tasks:
1. Use zooza_event_form_submit_done as the conversion event, with zooza_total_price and zooza_currency as the conversion value.
2. For GTM: show me the Custom Event trigger, the Data Layer Variables for the value and currency, and the conversion tags that use them.
3. If I use Meta Pixel, explain whether to optimise on the standard CompleteRegistration event or a custom conversion, and make sure I don't count registrations twice.`}</AiPrompt>

### Guides

- [How to install Google Tag Manager](https://support.google.com/tagmanager/answer/6103696?hl=en)
- [How to install Meta Pixel](https://www.facebook.com/business/help/952192354843755)

### URL Hashtag-Based Tracking (For Registration Confirmation)

Besides event-based triggers, Zooza also supports conversion tracking via URL fragments (hashtags).

You'll see these appear after key steps in the registration flow. They can be used in Google Analytics, Meta Ads, or other platforms for measuring conversion milestones.

**First Phase – Submitted Form**

| Hashtag | Description |
|---|---|
| `#done` | Registration email sent. At this point, the user is recorded in Zooza and this counts as a conversion. |
| `#registration_failed` | Form submission failed. |

**Second Phase – Confirmed Email**

| Hashtag | Description |
|---|---|
| `#confirm_registration` | Triggered when the user confirms their registration via email. |
| `#confirm_registration_thank_you` | Triggered when the user reaches the final "Thank You" screen (registration complete). |

#### Notes on hashtag tracking

- **Dynamic URLs**: Zooza registration links often include query parameters like `?course_id=123&place_id=456`. Always match using `URL contains #YOUR_HASHTAG`.
- **Use Regex for Flexibility**: For more robust tracking across locations or courses, use regular expressions in your rules.
- **Tracking per Location**: Hashtags don't carry location data. If you need to track conversions per branch or subpage, combine hashtags with UTM parameters or URL path logic. To see the campaign on each booking itself, see [Campaign attribution (UTM)](#campaign-attribution-utm).
- **Thank You Page Tip**: `#confirm_registration_thank_you` only appears when the registration is fully completed. This helps distinguish between users who just clicked the email vs. those who reached the final step.

## Events and callbacks


:::note JavaScript only
Callbacks take functions, so none of them can be set as a `data-zooza-*` attribute on a head/body placeholder. Register them in a `<script>` block alongside the placeholder.
:::
You can hook into widget lifecycle events using the `callback` property of `window.ZOOZA.widgets.registration`.

### `schedule_registration_options_loaded`

This callback is called when registration options are loaded and allows you to manipulate the DOM or widget state. This event happens immediately **after** a class is selected and **before** any further actions. Although it is possible to manipulate the DOM, it is generally better and safer to intercept the data model.

#### Params

The params object contains following attributes:

| Attribute | Description |
|---|---|
| `el` | jQuery element with registration options (`.zooza_trial_registration_wrapper`) |
| `ask_for_trial` | Bool. Whether currently selected class does contain trial sessions |
| `ask_for_segment` | Bool. Whether currently selected class does contain Blocks |

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                schedule_registration_options_loaded: ( params ) => {
                   console.info( 'registration options loaded', params );
                },
            },
        }
    }
};
```

### `place_list_rendered`

Fires once each time the venue step is built for a selected course, in dropdown and grid mode. It also fires when the course has only one venue, and when [`place_list_hide_single`](#place_list_hide_single) hides the step. Use it the way you use [`schedule_list_rendered`](#schedule_list_rendered): add your own content to the venue step, attach analytics, or read which venues are offered.

#### Params

The callback receives a single object argument with the following attributes:

| Attribute | Description |
|---|---|
| `el` | The venue step (`.zooza_schedules_places_section`) as a **plain DOM `Element`**. |
| `places` | The venues in display order. Each entry has the stable fields of the `place` argument of [`render_place_tile`](#render_place_tile). |
| `course` | The selected course. Same stable shape as the `course` arg in [`render_course_tile`](#render_course_tile). |

##### Minimal example — log the venues offered

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                place_list_rendered: ( { el, places, course } ) => {
                    console.info( `"${ course.name }" is offered at ${ places.length } venue(s):`, places.map( ( p ) => p.name ) );
                },
            },
        }
    }
};
```

### `schedule_list_rendered`

Fires immediately after the widget renders the schedule list and appends it to the DOM. Use this hook when you need to run your own DOM work over the rendered tile collection — adding badges or section separators, attaching analytics, observing visibility, anything that needs the tiles to already be on the page.

The callback fires on **every** render of the schedule list, including re-renders that follow a place change. Make sure your handler is idempotent — guard against double-attaching listeners or duplicating injected nodes (the practical example below shows the pattern).

#### Params

The callback receives a single object argument with the following attributes:

| Attribute | Description |
|---|---|
| `el` | The `.zooza_schedules` container as a **plain DOM `Element`** (not a jQuery object). Holds the prepended filter and all rendered `.zooza_schedules_schedule[data-schedule_id]` tiles. |
| `schedules` | Array of schedule objects in render order. The array order lines up 1:1 with the rendered tiles, so `schedules[ i ]` matches the i-th tile inside `el`. Each entry exposes the same stable members documented for [`render_schedule_tile`](#render_schedule_tile)'s `schedule` arg (`id`, `get_date_formatted()`, `get_start_formatted()`, `get_end_formatted()`, `get_price()`, `get_capacity_formatted()`). |
| `course` | The currently selected course. Same stable shape as the `course` arg in [`render_course_tile`](#render_course_tile) (`id`, `name`, `description`, `course_type`, `registration_type`, `metadata`). |

:::info `el` is a plain DOM Element
Unlike [`schedule_registration_options_loaded`](#schedule_registration_options_loaded) (which passes `el` as a jQuery object for legacy reasons), `schedule_list_rendered` passes `el` as a plain DOM `Element`. Embedders without jQuery on their page can use it directly — `querySelectorAll`, `insertBefore`, `classList`, etc. If you do have jQuery available, wrap with `$( el )` if you prefer.
:::

##### Minimal example — log every render

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                schedule_list_rendered: ( { el, schedules, course } ) => {
                    const tiles = el.querySelectorAll( '.zooza_schedules_schedule' );
                    console.info( `Rendered ${ tiles.length } schedules for course "${ course.name }"` );
                },
            },
        }
    }
};
```

##### Practical example — week separators between schedule groups

A common pattern: the schedule list contains several weekly groups whose names start with a numeric prefix (`"1. 22 JUNE - 3 JULY 2026 // 09.00-10.10"`, `"1. 22 JUNE - 3 JULY 2026 // 10.30-11.40"`, …, `"2. 06 JULY - 17 JULY 2026 // 09.00-10.10"`, …). The example below walks the rendered tiles, detects when the leading group number changes, and inserts a separator before the first tile of each new group.

The handler is idempotent: it removes any separators it injected on a previous render before walking the tiles, so a re-render after a place change does not stack duplicates.

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                schedule_list_rendered: ( { el, schedules } ) => {
                    // The callback fires on every render (including re-renders after a
                    // place change), so clear any separators we injected previously.
                    el.querySelectorAll( '.my-week-separator' ).forEach( ( node ) => node.remove() );

                    const tiles = el.querySelectorAll( '.zooza_schedules_schedule' );
                    let last_group = null;

                    tiles.forEach( ( tile, index ) => {
                        const schedule = schedules[ index ];
                        const match = schedule.name && schedule.name.match( /^(\d+)\./ );
                        if ( ! match ) {
                            return;
                        }

                        const group_number = match[ 1 ];
                        if ( group_number === last_group ) {
                            return;
                        }
                        last_group = group_number;

                        const separator = document.createElement( 'div' );
                        separator.className = 'my-week-separator';
                        separator.textContent = schedule.name;
                        tile.parentNode.insertBefore( separator, tile );
                    } );
                },
            },
        }
    }
};
```

The widget exposes `schedule.name` on each entry alongside the stable getters listed in [`render_schedule_tile`](#render_schedule_tile) — it is the human-readable label the widget itself uses on the tile.

### `segment_list_rendered`

Sibling of [`schedule_list_rendered`](#schedule_list_rendered) for the list of **Blocks** shown when a class is sold in blocks (for example with [`registration_display_mode`](#registration_display_mode) set to `segments_only`). Fires immediately after the widget renders the block list and appends it to the DOM. Use it to group blocks under headings, inject your own controls, add badges or attach analytics.

The callback fires **once per render of the block list, including when no block has free capacity**, so you can react to the all-full case too. It fires again whenever the list is re-rendered, so make your handler idempotent. Remove anything you injected on a previous run before adding it again.

#### Params

The callback receives a single object argument with the following attributes:

| Attribute | Description |
|---|---|
| `el` | The `.zooza_segments` container as a **plain DOM `Element`** (not a jQuery object). Holds all rendered `.zooza_segments_segment[data-id]` tiles. |
| `segments` | Array of block objects in render order. `segments[ i ]` matches the i-th tile inside `el`. Each entry has the same stable members as the `segment` in [`render_segment_tile`](#render_segment_tile). |
| `course` | The currently selected course. Same stable shape as the `course` arg in [`render_course_tile`](#render_course_tile). |
| `schedule` | The class the blocks belong to. Same stable members as the `schedule` arg in [`render_schedule_tile`](#render_schedule_tile), plus `schedule.name`. `schedule_list_rendered` has no equivalent, because blocks always belong to one class. |

##### Minimal example — group blocks under headings

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                segment_list_rendered: ( { el, segments } ) => {
                    // Idempotent: clear headings injected by a previous render
                    el.querySelectorAll( '.my-block-heading' ).forEach( ( node ) => node.remove() );

                    const tiles = el.querySelectorAll( '.zooza_segments_segment' );
                    let last_group = null;

                    tiles.forEach( ( tile, index ) => {
                        // e.g. "Technique 1", "Technique 2", "Choreography 1" → group by first word
                        const group = ( segments[ index ].name || '' ).split( ' ' )[ 0 ];
                        if ( group === last_group ) {
                            return;
                        }
                        last_group = group;

                        const heading = document.createElement( 'h4' );
                        heading.className = 'my-block-heading';
                        heading.textContent = group;
                        tile.parentNode.insertBefore( heading, tile );
                    } );
                },
            },
        }
    }
};
```

### `on_segment_selected`

Fires after the customer selects **or** deselects a Block, once the widget has updated the selection. Use it to react to the current selection, for example to enforce your own limits on which combinations of blocks can be chosen.

#### Params

| Attribute | Description |
|---|---|
| `button` | jQuery object of the select control that was clicked |
| `wrapper` | jQuery object of the block tile (`.zooza_segments_segment`). It has the `selected` class when the block is now selected. |

Read the full current selection from the DOM with `document.querySelectorAll( '.zooza_segments_segment.selected' )`, where each tile carries its block id in `data-id`.

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                on_segment_selected: ( { wrapper } ) => {
                    const selected = document.querySelectorAll( '.zooza_segments_segment.selected' );
                    console.info( `Block ${ wrapper.data( 'id' ) } toggled, ${ selected.length } selected` );
                },
            },
        }
    }
};
```

:::note jQuery objects
Like [`schedule_registration_options_loaded`](#schedule_registration_options_loaded), this callback passes jQuery objects for legacy reasons. If you don't use jQuery, take the plain element with `wrapper.get( 0 )`.
:::

### `render_course_tile`

Returns the HTML that goes **inside** a single course tile. The widget owns everything else: the `<div class="zooza_courses_course" data-course_id="<id>">` wrapper, the grid layout, the "Select" CTA, the collapse-on-select, and the "back to all courses" affordance. Register this callback when you want a different look for the courses than the built-in default — your own headings, images, marketing copy, prices, badges, anything.

Registering this callback forces the widget into grid mode even if [Course list display](#course-list-display) is set to **Dropdown** — the hidden `<select name="zooza_courses">` stays in the DOM as the source of truth, but the visible UI is your tiles.

#### Params

The `course` parameter exposes the following stable fields. Anything else is internal and may change between minor versions without a deprecation cycle.

| Field | Type | Note |
|---|---|---|
| `id` | Number | Course id |
| `name` | String | Display name |
| `description` | String | May be empty |
| `course_type` | String | Matches the API enum (`course`, `event`, `online_event`, `photography`, …) |
| `registration_type` | String | `single`, `full2`, or `open` |
| `metadata` | Array | Public metadata entries on the course (see entry shape below). Empty array if the course has no public metadata. The same keys you can filter on with [`metadata_in`](#metadata_in) / [`metadata_not_in`](#metadata_not_in). |

Each entry in `course.metadata` exposes:

| Field | Type | Note |
|---|---|---|
| `key` | String | Metadata key as authored in admin (case-sensitive). |
| `value` | String \| Number \| Boolean \| Object | Typed per `value_type`; the api casts before serialising. |
| `value_type` | String | One of `string`, `int`, `bool`, or `json`. Branch on this if you need exhaustive type handling. |

Each course has at most one entry per key, so `course.metadata.find( m => m.key === 'color' )` is safe.

#### Return

A `string`, DOM `Node`, or jQuery object representing the inside of the tile. Whatever you return is inserted into the widget-built tile wrapper. Anything else (e.g. `undefined`) is treated as "no content" and the tile gets only the auto-appended Select CTA.

##### Minimal example — name and description

The smallest thing that works. The widget auto-appends a default Select CTA at the bottom of the tile because the returned content does not include a `.zooza_courses_course_select` element — so the customer can advance with no extra wiring.

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                render_course_tile: ( course ) => `
                    <h3>${ course.name }</h3>
                    <p>${ ( course.description || '' ).slice( 0, 160 ) }</p>
                `,
            },
        }
    }
};
```

##### Reading metadata — typed values rendered as badges

Metadata entries on `course.metadata` are an array of `{ key, value, value_type }`. A small helper that returns the value for a given key (or `null` if absent) keeps tile templates readable. The widget always returns a `value` typed per `value_type` — `string`, `int`, `bool`, or `json` — so no parsing on your side. See the [Params table](#params) for the stable contract.

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                render_course_tile: ( course ) => {
                    const get_meta = ( key ) => {
                        const entry = ( course.metadata || [] ).find( ( m ) => m.key === key );
                        return entry ? entry.value : null;
                    };

                    const price = get_meta( 'price' );    // value_type: 'string', e.g. "from 34 EUR/month"
                    const size  = get_meta( 'size' );     // value_type: 'int', e.g. 10

                    const price_badge = price !== null
                        ? `<span class="my-badge my-badge-price">${ price }</span>`
                        : '';
                    const size_badge  = size !== null
                        ? `<span class="my-badge my-badge-size">Group size: ${ size }</span>`
                        : '';

                    return `
                        <h3>${ course.name }</h3>
                        <div class="my-meta-row">${ price_badge }${ size_badge }</div>
                        <p>${ ( course.description || '' ).slice( 0, 160 ) }</p>
                    `;
                },
            },
        }
    }
};
```

The same keys you read here are the ones you can filter on with [`metadata_in`](#metadata_in) / [`metadata_not_in`](#metadata_not_in) — filter to a subset of courses, then render the surviving courses' metadata in your own design language.

##### Custom CTA — embedder provides the Select element

If you want the Select CTA inline (different copy, different position, different styling), include any element with `class="zooza_courses_course_select"` in the returned HTML. The widget detects it and skips its auto-append. You don't write a click handler — the widget's delegated click on `.zooza_courses_course_select` reads the course id from the tile wrapper and runs the standard flow.

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                render_course_tile: ( course ) => `
                    <header>
                        <h3>${ course.name }</h3>
                        <button type="button" class="zooza_courses_course_select">Reserve this course</button>
                    </header>
                    <p class="my-course-summary">${ ( course.description || '' ).slice( 0, 200 ) }</p>
                `,
            },
        }
    }
};
```

:::info The class hooks
The widget delegates click on these classes — your tile content can include any element carrying them, and the widget reads `data-course_id` from the closest tile wrapper, never from the click target. No event listeners on your side, no jQuery, no manual selection wiring.

| Class | Action |
|---|---|
| `zooza_courses_course_select` | Pick this course |
| `zooza_courses_course_change` | Back to all courses (collapse mode only) |

If your tile content does not include `zooza_courses_course_select`, the widget auto-appends a default Select CTA so the customer can always advance.
:::

### `render_place_tile`

Returns the HTML that goes **inside** a single venue tile, the same way [`render_course_tile`](#render_course_tile) does for courses. The widget keeps the `<div class="zooza_places_place" data-place_id="<id>">` wrapper, the grid layout, the Select button and the collapse behaviour ([`place_list_collapse_on_select`](#place_list_collapse_on_select)).

Registering this callback switches the venue step to grid mode even when [`place_list_display`](#place_list_display) is `'select'`. The column count still comes from [`place_list_columns`](#place_list_columns).

#### Params

The callback receives `( place, course )`. `place` exposes the following stable fields. Anything else is internal and may change without notice.

| Field | Type | Note |
|---|---|---|
| `id` | String | The venue's id as used in [`place_id`](#place_id): `"123_4"` (venue and room), or `"123"` when rooms are merged |
| `place_id` | Number | Venue id |
| `room_id` | Number \| null | Room id; `null` when rooms are merged |
| `name` | String | The label the dropdown shows: venue and room, or the venue only when rooms are merged |
| `place_name` | String | Venue name without the room |
| `schedules` | Array | The classes the next step lists for this venue. Each entry has the same stable members as the `schedule` argument of [`render_schedule_tile`](#render_schedule_tile), so you can show e.g. "3 classes" or the weekdays on the tile. |

`course` is the selected course, with the same stable fields as in [`render_course_tile`](#render_course_tile).

The venue's address, GPS position, photos and description are not available to the callback.

#### Return

A `string`, DOM `Node`, or jQuery object, the same as [`render_course_tile`](#render_course_tile). Whatever you return is inserted into the tile wrapper.

If the returned content has no element with class `zooza_places_place_select`, the widget adds its own Select button. If it has one, clicking it selects the venue; you don't write a click handler. If the callback throws, the error is logged to the console and the tile gets the default Select button.

##### Example — a 2-column venue grid with class counts

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            place_list_columns: 2,
            callback: {
                render_place_tile: ( place, course ) => `
                    <h3>${ place.place_name }</h3>
                    ${ place.room_id !== null ? `<p>${ place.name }</p>` : '' }
                    <p>${ place.schedules.length } ${ place.schedules.length === 1 ? 'class' : 'classes' }</p>
                    <button type="button" class="zooza_places_place_select">Book here</button>
                `,
            },
        }
    }
};
```

`place_list_display` isn't set: registering the callback already turns on grid mode. Drop the `<button>` to get the widget's default Select button instead. For the classes you can style, see [Styling the venue grid](#place_list_columns).

### `render_schedule_tile`

Mirror of [`render_course_tile`](#render_course_tile) for the schedule list. Returns the HTML that goes inside a single `<div class="zooza_schedules_schedule" data-schedule_id="<id>">` tile. The widget owns the wrapper, the grid layout, the Choose CTA, collapse-on-select, and the change affordance.

#### Params

The callback receives `( schedule, course )`. Anything not listed below is internal and may change between minor versions without a deprecation cycle.

`schedule` exposes:

| Member | Returns | Note |
|---|---|---|
| `id` | Number | Schedule id |
| `get_date_formatted()` | String | Locale-formatted date / date range |
| `get_start_formatted()` | String | Start datetime, locale-formatted |
| `get_end_formatted()` | String | End datetime, locale-formatted |
| `get_price()` | String | Currency-formatted price (e.g. `"10,00 €"`) |
| `get_capacity_formatted()` | String | Localised capacity copy (e.g. `"Spots available"`, `"Full"`) |

`course` is the currently selected course model — same shape as the `course` parameter passed to [`render_course_tile`](#render_course_tile).

#### Return

A `string`, DOM `Node`, or jQuery object — same as [`render_course_tile`](#render_course_tile). Whatever you return is inserted into the widget-built tile wrapper.

##### Minimal example — date and price

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                render_schedule_tile: ( schedule, course ) => `
                    <strong>${ schedule.get_date_formatted() }</strong>
                    <span>${ schedule.get_price() }</span>
                `,
            },
        }
    }
};
```

##### Custom CTA — embedder provides the Choose element

Same pattern as courses: include `class="zooza_schedules_schedule_select"` on any element to take over CTA copy, position, or styling. Optionally include `class="zooza_schedules_schedule_change"` if you want the "change selected class" affordance inline (the widget normally injects it on the selected tile in collapse mode).

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                render_schedule_tile: ( schedule, course ) => `
                    <div class="my-schedule-info">
                        <strong>${ schedule.get_date_formatted() }</strong>
                        <span>${ schedule.get_capacity_formatted() }</span>
                    </div>
                    <button type="button" class="zooza_schedules_schedule_select">Reserve this date</button>
                `,
            },
        }
    }
};
```

:::info The class hooks
The widget delegates click on these classes — your tile content can include any element carrying them, and the widget reads `data-schedule_id` from the closest tile wrapper, never from the click target. No event listeners on your side, no jQuery, no manual selection wiring.

| Class | Action |
|---|---|
| `zooza_schedules_schedule_select` | Pick this class |
| `zooza_schedules_schedule_change` | Change selected class (collapse mode only) |

If your tile content does not include `zooza_schedules_schedule_select`, the widget auto-appends a default Choose CTA so the customer can always advance.
:::

### `render_segment_tile`

Mirror of [`render_schedule_tile`](#render_schedule_tile) for **Blocks**. Returns the HTML that goes inside a single `<div class="zooza_segments_segment" data-id="<id>">` tile. The widget owns the wrapper, its data attributes, the select/deselect click handling and the `selected` class.

Unlike `render_schedule_tile`, the callback receives a **single object** `{ segment, course }`, not positional arguments. Block objects have no reference back to their course, so the course is delivered in the object and is always available.

#### Params

| Attribute | Description |
|---|---|
| `segment` | The block. Stable members: `id`, `name`, `price`, `capacity`, `registrations`, `capacity_left`, `earliest_available_date` (a date string when a full block frees up within the delayed-start window, otherwise `null`). |
| `course` | The currently selected course. Same stable shape as the `course` arg in [`render_course_tile`](#render_course_tile). |

#### Return

A `string`, DOM `Node`, or jQuery object, the same as the other renderers.

##### Minimal example — name and free places

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                render_segment_tile: ( { segment, course } ) => `
                    <div class="my-block">
                        <strong>${ segment.name }</strong>
                        <span>${ segment.capacity_left } places left</span>
                    </div>
                `,
            },
        }
    }
};
```

:::info The select control
The select control for blocks is different from courses and classes. The widget looks for an **`a.zooza_button`** inside your content and uses it as the select/deselect control. If there is none, it appends the default **Choose** button, but only for blocks that can be selected: blocks with `capacity_left > 0`, or with an `earliest_available_date`. Full blocks with no upcoming place get no button, the same as the default tile.
:::

### `render_success_screen`

Replaces the content of the widget's success ("thank you") screens with your own. This is the last thing the customer sees after a successful registration or payment, before they go on to their customer profile. One function handles every success screen: check `args.screen`, customise the screens you care about and return nothing for the rest.

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                render_success_screen: ( args ) => {
                    if ( args.screen !== 'payment_completed' ) {
                        return; // every other screen stays default
                    }
                    return '<h2>Thanks, see you soon!</h2>';
                },
            },
        }
    }
};
```

#### Screens

The callback is called once each time one of these screens renders, and only for the success variant of the screen.

| `screen` | When the customer sees it |
|---|---|
| `registration_confirmed` | The registration is confirmed: through the email confirmation link, instantly after submitting the form, or after entering the PIN. |
| `open_registration_confirmed` | The customer registered for an open (pay-as-you-go) course and the widget shows a screen, because there is something left to pay or a review prompt. |
| `payment_completed` | The customer is back from the card payment and the payment succeeded. |
| `waitlist_accepted` | The customer accepted a waitlist place through the email link. |
| `cancelled_from_session` | The customer cancelled their attendance at a session through the email link. |
| `notifications_unsubscribed` | The customer turned off notifications or upcoming-session emails through the email link. |

The callback is **not** called for:

- error variants: a failed payment, a registration error, a waitlist place that is already gone, and so on,
- the "check your email" / "enter the PIN" step,
- an open-course registration that goes straight on to choosing sessions without showing a screen.

#### Params

The callback receives one object. It has the same shape on every screen: a field that a screen cannot provide is `null`, never missing. Fields outside this list are internal and may change.

| Field | Description |
|---|---|
| `screen` | One of the [screen values](#screens). |
| `registration_id` | The registration, where known. |
| `course` | The selected course, where known. Same stable shape as the `course` arg in [`render_course_tile`](#render_course_tile). |
| `schedule` | The selected class, where known. Same stable members as the `schedule` arg in [`render_schedule_tile`](#render_schedule_tile). |
| `company_name` | The company's name. |
| `qr_code` | HTML of the payment QR code and payment instructions, if there is something left to pay. |
| `review_url` | The link of the review prompt, if the review prompt applies. |
| `urls` | `{ profile, book_sessions, calendar }`: the links the default buttons would use. Each is `null` when the default screen would not show that button. |
| `default` | The default message elements (jQuery), to wrap or reuse in body mode. |
| `locale` | The widget locale, for example `sk-SK`. |

What each screen can fill in, so you don't rely on a field that is always `null` there:

| `screen` | Available |
|---|---|
| `registration_confirmed` | `registration_id` after the email link and the PIN, `null` after instant confirmation. `course` and `schedule` when the customer chose them in the same visit (instant confirmation, PIN), `null` after the email link. `qr_code` and `review_url` when they apply. `urls.profile` when a profile page is configured. |
| `open_registration_confirmed` | `registration_id` and `urls.profile`. `urls.book_sessions` and `urls.calendar` when those booking options are offered. `qr_code` and `review_url` when they apply. |
| `payment_completed` | Mostly only `urls.profile`: the return from the card payment is a fresh page load. `registration_id` only for an open-course registration made in the same visit. |
| `waitlist_accepted`, `notifications_unsubscribed` | Only `urls.profile`, when a profile page is configured. |
| `cancelled_from_session` | `registration_id`, plus `urls.profile` when a profile page is configured. |

#### Return

| You return | What the customer sees |
|---|---|
| Nothing, `null`, `''` or any other value not listed below | The default screen, unchanged. |
| A `string`, DOM `Node` or jQuery object (**body mode**) | Your content replaces the heading, sub-heading and thank-you text. The widget still renders its buttons (go to profile, book sessions, calendar), the payment instructions and QR code, and the review prompt. |
| `{ mode: 'full', content: … }`, where `content` is a string, DOM `Node` or jQuery object (**full mode**) | Your content replaces the entire screen, buttons and payment instructions included. The params contain everything you need to rebuild those parts (`urls`, `qr_code`, `review_url`). |

Your content is wrapped in `<div class="zooza_success_custom zooza_success_custom_{screen}">`, for example `zooza_success_custom_payment_completed`, which you can target in your CSS.

:::info The customer is never stuck
- In full mode, if your content contains no link at all, the widget appends its default primary button (go to profile, or book sessions after an open-course registration) when that link is available.
- If the callback throws, the error is logged to the browser console and the default screen renders.
- Tracking does not depend on the callback: all [analytics and conversion events](#analytics) fire exactly as they do without it, whatever the callback returns.
:::

##### Body mode — your own message, the widget's buttons

The default buttons, payment instructions and review prompt stay. Only the message changes, per screen.

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                render_success_screen: ( args ) => {
                    const course = args.course ? args.course.name : 'your course';

                    switch ( args.screen ) {
                        case 'registration_confirmed':
                            return `<h2>Welcome to ${ course }!</h2>
                                    <p>We've sent the details to your email.</p>`;
                        case 'payment_completed':
                            return '<h2>Payment received, thank you!</h2>';
                        default:
                            return; // the other screens stay default
                    }
                },
            },
        }
    }
};
```

##### Full mode — the whole screen is yours

The widget renders nothing of its own, so rebuild what you need from the params. Show `qr_code` when it is set, so a customer with something left to pay still gets the payment instructions.

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            callback: {
                render_success_screen: ( args ) => {
                    if ( args.screen !== 'registration_confirmed' ) {
                        return;
                    }

                    const profile = args.urls.profile
                        ? `<a class="my-button" href="${ args.urls.profile }">Go to your profile</a>`
                        : '';

                    return {
                        mode: 'full',
                        content: `
                            <div class="my-thank-you">
                                <h2>You're in!</h2>
                                <p>Thanks for registering with ${ args.company_name }.</p>
                                ${ args.qr_code || '' }
                                ${ profile }
                            </div>
                        `,
                    };
                },
            },
        }
    }
};
```

## Data model

Registration widget exposes its model within `document.ZOOZA.model` property. This allows you to override some logical steps decided by the application.

:::warning Advanced usage
Remember that when you override default behaviour of the model, you can break the widget's functionality. On top of that, the validations that are performed on the backend will not respect if you override something in the model.
:::

Most common/useful model methods:

| Method | Description |
|---|---|
| `document.ZOOZA.model.print()` | Will print current state of the model |
| `document.ZOOZA.model.selected_course()` | Will return currently selected course data |
| `document.ZOOZA.model.selected_schedule()` | Will return currently selected class data |

## Examples

### Multi step registration and filtered courses with custom translation

```javascript
window.ZOOZA = {
    widgets: {
        registration: {
            course_ids: [948], // Array of course IDs to filter or preselect
            multi_step_form: true, // Use a single-step or multi-step registration form
            translations: {
                'registration.step_select_course': 'Select a program',
            },
        }
    }
};
```

## Customer journey within registration form

### If booking contains online payment

```mermaid
sequenceDiagram
    participant U as User
    participant W as Website
    participant PG as Payment Gateway
    participant Z as Zooza (Server)

    U->>W: Opens Booking Form
    U->>W: Submit Booking

    W->>PG: Redirect to Payment
    U->>PG: Complete Payment

    alt Payment Success
        PG->>W: Redirect with success
        W->>Z: Notify server (booking + payment success)
    else Payment Failure
        PG->>W: Redirect with failure
        W->>Z: Notify server (booking + payment failed)
    end

    Z-->>U: Sends email/WhatsApp with link

    U->>W: Clicks link from message
    W->>Z: Notify server (link visited)
    Z-->>U: Sends Registration Confirmation (email/WhatsApp)
    W->>U: Display Final Thank You
```

### If booking does not contain online payment

```mermaid
sequenceDiagram
    participant U as User
    participant W as Website
    participant Z as Zooza (Server)

    U->>W: Opens Booking Form
    U->>W: Submit Booking
    W->>Z: Notify server (booking created)

    Z-->>U: Sends email/WhatsApp with link

    U->>W: Clicks link from message
    W->>Z: Notify server (link visited)
    Z-->>U: Sends Registration Confirmation (email/WhatsApp)
    W->>U: Display Final Thank You
```
