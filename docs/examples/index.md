---
title: Integration examples
description: Real-world patterns for building booking forms, trial sign-ups, branded course tiles and chatbot integrations on top of Zooza widgets and the REST API — with copy-paste code.
sidebar_label: Overview
---

# Integration examples

Each example below is a pattern that Zooza customers run on their own websites today. The brand, data and code are fictional, so you can copy them as a starting point. Every setting and callback they use is documented in the widget and API reference, and linked from each page.

Most examples use the made-up business **Little Movers**, which runs weekly movement classes for babies and children up to 6 years old in several towns. The design examples also use **Studio Nord** (a minimal music and dance school) and **Splash Academy** (a swim school).

:::tip Design gallery
Want to see the range first? The [design gallery](./design-gallery.md) shows every widget in three styles (playful, minimal and bold) for three fictional businesses.
:::

## Booking & trials

- [Multi-step trial booking form](./multi-step-trial-booking.md): a step-by-step sign-up that only offers trial classes. Configuration only, no custom code.
- [Branded course and session tiles](./branded-booking-tiles.md): make the booking widget look like the rest of your site, starting with CSS and then replacing whole tiles with your own templates.
- [Age-group tabs](./age-tabs.md): parents pick their child's age first. Programmes are shown as a row of age tabs read from metadata.
- [Block packages with selection limits](./block-packages.md): blocks grouped by category, with Starter / Plus / Pro packages that cap how many blocks of each category can be chosen.

## Parent zone, enquiries & sales

- [Parent zone designs](./parent-zone.md): the customer profile as a playful dashboard, a minimal account area with a header login menu, or mobile first, styled with theme variables.
- [Contact and lead form designs](./contact-lead-forms.md): a split landing page for trial enquiries, a minimal footer form, and per-venue forms with hidden fields, tracked as lead conversions.
- [Selling passes and vouchers](./checkout-passes.md): a pricing page with Buy links, an embedded product checkout and a branded thank-you screen.

## Listings, timetables & maps

- [Calendar and timetable designs](./calendar-designs.md): a no-code week view with filters, a classic month calendar, and a single-venue timetable with level badges.

- [Branch and franchise location map](./location-map.md): every venue on a map with postcode search, radius filter and the classes at each venue.
- [Weekly timetable with filters](./filtered-timetable.md): a server-rendered, SEO-friendly week view from the REST API, with filters and deep links into booking.
- [Fully custom course catalogue](./custom-catalogue.md): your CMS owns the marketing pages, and Zooza owns classes, availability, waiting lists and booking.

## Apps & integrations

- [Give your AI chatbot the logged-in client](./chatbot-logged-in-client.md): pass the client who is signed in to Zooza into your website chatbot, so it can greet them by name and look up their bookings safely.
- [Package your customisation as a WordPress plugin](./wordpress-plugin.md): a shortcode with per-page settings that survives page builders stripping inline scripts.

## Before you start

1. Create a free account at [developer-signup.zooza.online](https://developer-signup.zooza.online), or sign in to the [developer console](https://developers.zooza.app) if you're already on Zooza.
2. Copy your widget key from **Widgets** in the developer console. For API examples, a company owner creates an API key under **API keys** in the developer console. See [Getting started with the API](../api/getting-started.md).
3. Choose your region's API URL: Europe `https://api.zooza.app`, UK `https://uk.api.zooza.app`, UAE `https://asia.api.zooza.app`.
