---
title: Developer console
description: The Zooza developer console at developers.zooza.app, where you create API keys, copy widget keys and embed codes, register mobile apps and connect the MCP server. How to get in, and what each area does.
sidebar_label: Developer console
---

# Developer console

The developer console at [developers.zooza.app](https://developers.zooza.app) is where you start building on Zooza.
In it you create API keys, copy your widget key and embed code, register your own mobile app, and connect an AI
assistant to the Zooza MCP server.

## Get in

- **New to Zooza:** sign up at [developer-signup.zooza.online](https://developer-signup.zooza.online). You get a new
  Zooza company with you as its owner, with no data yet. Add a programme before your first calls, so they have
  something to return.
- **Already on Zooza:** sign in at [developers.zooza.app](https://developers.zooza.app) with your usual Zooza login.

Anyone with a Zooza login can sign in. Only a company **owner** can create or change API keys and register mobile
apps.

## Overview

![The developer console overview, with the five areas in the menu on the left](/img/developer-console/overview.png)

The overview lists what you can build on Zooza and links to each area. The menu on the left is the same on every
page: **Overview**, then under **Connect** the four areas below.

## API keys {#api-keys}

![The API keys area, with the button to create a key](/img/developer-console/api-keys.png)

An API key lets your server call the [Zooza API](api/index.md) for your company. An owner creates it here, and the
`client_secret` is shown only once, so copy it straight into your secret store. Your server then exchanges the key
for a token that lasts an hour.

- [Getting started with the API](api/getting-started.md): from a new key to your first call.
- [Keys](api/keys.md): editing, rotating and revoking a key, and when each change takes effect.
- [Access and rate limits](api/access-and-rate-limits.md): what a key may call, and the point budget your company's
  keys share.

Keys work on your live data. There's no test copy of your account yet, so start with read-only calls.

## Widgets {#widgets}

![The Widgets area, with your widgets and the form to add one](/img/developer-console/widgets.png)

Widgets are ready-made booking, calendar, profile and checkout screens that you embed on your own site. This area
shows your **widget key**, a ready **embed code** for each widget, and the npm packages for React, Vue, Svelte and Web
Components. Use one widget per website or domain.

A widget key is not an API key: it only loads widgets and can't call the API. The widget's settings (colours, texts,
form fields) are set in the Zooza app under **Team & Settings > Publish**.

- [Widgets](widgets/index.md): what each widget does and its options.
- [Embed methods](widgets/embed-methods.md): the ways to put a widget on a page.

## Mobile apps {#mobile-apps}

![The Mobile apps area, with the button to register an app](/img/developer-console/mobile-apps.png)

If your company builds its own iOS or Android app on Zooza, an owner registers it here. Registering the app lets
people sign in to it with a passkey, and lets you send it push notifications.

- [Passkeys in your mobile app](api/mobile-apps/passkeys.md)
- [Push notifications](api/mobile-apps/push-notifications.md)

## MCP connector {#mcp-connector}

![The MCP connector area, with the setup steps for Claude and the connector URL](/img/developer-console/mcp-connector.png)

The Zooza MCP server lets an AI assistant read your Zooza data and act on it, signed in with your own Zooza login.
No API key is needed. This area shows the connector URL, step-by-step setup for Claude, ChatGPT, Claude Code and
other MCP clients, and recipes you can copy into a scheduled agent.

- [AI assistants & MCP](ai-assistants.md#zooza-mcp-server): what the server can do, and setup for other clients.
