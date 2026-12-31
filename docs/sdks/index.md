---
title: SDKs
description: Official Zooza API SDKs. What an SDK does for you, which languages are available, and when to call the API directly instead.
sidebar_label: Overview
---

# SDKs

An SDK is a package you install in your server's code to call the [Zooza API](../api/index.md). You call methods such as
`zooza.classes.list()`, and the SDK takes care of the requests.

| Language | Package | Status | Code |
|---|---|---|---|
| [JavaScript and TypeScript](javascript.md) | [`@zooza/api`](https://www.npmjs.com/package/@zooza/api) | Available, version 0.x | [zooza-platform/zooza-sdk-js](https://github.com/zooza-platform/zooza-sdk-js) |

For any other language, call the API directly. [Getting started](../api/getting-started.md) has examples in cURL and
Python, and you can generate a client from the [OpenAPI document](../api/index.md#machine-readable-reference).

## What the SDK does for you

| You would otherwise write | The SDK |
|---|---|
| The token request, and a new one every hour | Gets a token on the first call, shares it between calls and renews it in time |
| Waiting when the [point budget](../api/access-and-rate-limits.md) runs out | Waits up to a minute, then repeats the call. A used-up daily budget fails at once |
| Repeating calls after an outage | Repeats reads. It **never repeats a write**, because that could record a payment twice |
| A loop over pages, with different [list shapes](../api/index.md#good-to-know) | Reads every page with `listAll()`, and fails rather than return part of a list |
| Reading several kinds of error body | Throws one kind of error, with the code, the problems and the request id |

It uses the same names as the Zooza app: programmes, classes, sessions and venues. Fields keep the names shown in the
[API reference](/api/reference), such as `schedule_id`. [All methods](methods.md) lists every method with the API call it makes.

## What stays the same

- **You need an [API key](../api/keys.md)** and the email of an owner of the company.
- **It runs on a server.** The key acts as the company's owner, so it must never reach a browser or a mobile app. For your
  website, use [widgets](../widgets/index.md) or call the API from your own server.
- **Calls cost the same points**, and the key's [access groups](../api/access-and-rate-limits.md) decide what it may call.
- **It works on live data.** There is no sandbox, so try writes carefully.
