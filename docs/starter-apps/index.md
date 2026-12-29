---
title: Starter apps
description: Open-source apps built on the Zooza API that Zooza customers run in production. Clone one, connect it to your Zooza account and make it your own.
sidebar_label: Overview
---

# Starter apps

Starter apps are complete, working applications that Zooza customers use every day, published as open source
so you can start from working code instead of a blank page. Each one is a small, focused tool built on the
[Zooza API](../api/index.md), with its code on [GitHub](https://github.com/zooza-platform). For what else you
can build on Zooza, with guides per activity and per tool, see [zooza.dev](https://zooza.dev).

Every starter app page covers:

- **What it does**, with screenshots, so you can tell in a minute whether it fits your problem.
- **How it is built**: which API calls each feature relies on, and why.
- **Where to take it further**: the extensions customers ask for most.
- **How to run it**: clone, connect your account, start it locally, deploy.

## Two kinds of starter app

- **Zooza is the whole backend.** The app reads and writes your Zooza data through the API and keeps
  nothing of its own. You need a Zooza account with an active subscription and an API key, and the
  app shows whatever your account holds.
- **Your backend plus Zooza.** The app has its own data as well (a database, files, another service) and
  combines it with Zooza's. Its repository ships seed data for its own part, so it starts with something
  to show. The Zooza part still needs your account and key.

Each app's page says which kind it is.

## The apps

| App | What it does | Kind | Code |
|---|---|---|---|
| [Attendance dashboard](./attendance-dashboard.md) | A tailored, read-only attendance report for clients, partners and others outside your team, with an Excel export | Zooza is the whole backend | [zooza-platform/attendance-dashboard](https://github.com/zooza-platform/attendance-dashboard) |

## Before you start

1. You need a Zooza account. Sign up at [developer-signup.zooza.online](https://developer-signup.zooza.online).
2. The company owner creates an API key in the [developer console](https://developers.zooza.app) under **API keys**. See
   [Getting started with the API](../api/getting-started.md).
3. Each call costs points from your account's budget. Every app page lists what its calls cost; the
   budgets are on [Access and rate limits](../api/access-and-rate-limits.md).
