---
title: JavaScript and TypeScript SDK
description: Install @zooza/api, connect it to your company, read lists, make changes safely, handle errors and set timeouts. For Node.js and Cloudflare Workers.
sidebar_label: JavaScript and TypeScript
---

# JavaScript and TypeScript SDK

[`@zooza/api`](https://www.npmjs.com/package/@zooza/api) calls the Zooza API from Node.js 22.12 or newer, and from Cloudflare
Workers. Every call is typed. The code is on [GitHub](https://github.com/zooza-platform/zooza-sdk-js) under the MIT licence.

:::note Version 0.x
Method names stay as they are. Types may still get stricter before 1.0.0, so an update can show new type errors in your code.
:::

## Install

```bash
npm install @zooza/api
```

## Connect

You need an [API key](../api/keys.md) and the email of an owner of the company. Keep them in the environment. Locally, use a
`.env` file that is listed in `.gitignore`:

```bash title=".env (git-ignored)"
ZOOZA_CLIENT_ID=zk_…
ZOOZA_CLIENT_SECRET=<client_secret>
ZOOZA_OWNER_EMAIL=owner@yourcompany.example
```

```ts title="zooza.ts"
import { Zooza } from "@zooza/api";

export const zooza = new Zooza({
  region: "eu", // or "uk", "asia": where your company is
  clientId: process.env.ZOOZA_CLIENT_ID!,
  clientSecret: process.env.ZOOZA_CLIENT_SECRET!,
  ownerEmail: process.env.ZOOZA_OWNER_EMAIL!,
});
```

Create one client and import it everywhere, so that all calls share one access token. On Cloudflare Workers, create it on the
first request and keep it in a variable outside the handler. The key works only in its own region.

Check the connection. This call costs no points:

```ts title="check.ts"
import { zooza } from "./zooza.ts";

const key = await zooza.key.get();
console.log(key.region, key.groups, key.points);
```

```bash
node --env-file=.env check.ts
```

Node.js 22.18 and newer runs TypeScript files directly.

## Read data

```ts
const programmes = await zooza.programmes.list();
const session = await zooza.sessions.get(123);

// One page. Pages start at 0.
const page = await zooza.classes.list({ page: 0, page_size: 50 });
console.log(page.total, page.data);

// Every page, in one array.
const venues = await zooza.venues.listAll();
```

- **`listAll()` returns the whole list or throws.** Each page is one call and costs points, so set filters, and a larger
  `page_size` where the operation has one.
- **Registrations come in `results`**, not `data`: `(await zooza.registrations.list()).results`. When `total_capped` is
  `true`, `total` is only a minimum. `listAll()` handles both.
- **Filters** are the query parameters in the [API reference](/api/reference), with the same names.

## Change data

Writes need a key with the `core_write` [access group](../api/access-and-rate-limits.md), and they act on live data.

```ts
await zooza.registrations.update(456, { note: "Prefers mornings" });
```

The SDK never repeats a write after an outage or a timeout, because it can't know whether the change was made. The error
tells you to check first:

```ts
import { ZoozaError } from "@zooza/api";

try {
  await zooza.sessions.update(123, { duration: 60 });
} catch (error) {
  if (error instanceof ZoozaError && error.mayHaveBeenApplied) {
    const session = await zooza.sessions.get(123); // was it changed?
  }
  throw error;
}
```

**Methods that end in `Many`** take several items. Some items can fail or be skipped without the call failing, so read the
answer.

## Errors

Every failed call throws a `ZoozaError`.

| Field | Meaning |
|---|---|
| `status` | The HTTP status, or `undefined` when no answer arrived |
| `code` | A stable [error code](../api/error-codes.md), such as `0065` or `rate_limited`. Use it in your code instead of the message |
| `message` | What happened, for your logs. The API's part is in the company's language |
| `problems` | On a `422`: everything that was wrong with the request. See [Errors](../api/errors.md) |
| `requestId` | Quote it when you contact support |
| `mayHaveBeenApplied` | `true` when a write failed but the change may have been made |
| `repeat` | On a failed write: what sending it again would do if the first one went through. `no_effect`, `duplicate` (a second record) or `side_effect` (such as another email) |
| `retryAfter` | On a `429`: how many seconds to wait |

## What it repeats

| Situation | Reads | Writes |
|---|---|---|
| Expired token (`401`) | new token, once more | new token, once more |
| Over the point budget (`429`) | waits, then repeats | waits, then repeats |
| Outage or no answer | repeats, up to 3 times | never repeats |

It doesn't wait longer than 60 seconds. When the daily budget is used up, the call fails at once.

`zooza.points` shows what was left after the last call that costs points:

```ts
console.log(zooza.points?.minute.remaining, zooza.points?.day.remaining);
```

## Options

| Option | Default | Meaning |
|---|---|---|
| `maxRetries` | `3` | How many times a call may be repeated |
| `maxRetryWait` | `60` | The longest wait before repeating, in seconds |
| `timeout` | `60` | How long one try may take, in seconds |

To cancel a call, pass a signal as the last argument. A write that was already sent may still be made.

```ts
await zooza.classes.list({}, { signal: AbortSignal.timeout(5_000) });
```

## Types

The package exports a type for every request and answer in the API reference:

```ts
import type { GetCoursesResponse } from "@zooza/api";
```

## Next steps

- [All methods](methods.md), with the API call each one makes
- [API reference](/api/reference): parameters, fields, costs
- Questions or a bug? [Open an issue](https://github.com/zooza-platform/zooza-sdk-js/issues). Never include your secret or your clients' data.
