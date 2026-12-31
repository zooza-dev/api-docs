---
title: Attendance dashboard
description: An open-source starter app on the Zooza API that gives people outside your team — clients, partners, sponsors — a tailored, read-only attendance report behind a sign-in policy you control. Two views, search, filters and an Excel export, on a Cloudflare Worker with no database.
sidebar_label: Attendance dashboard
---

# Attendance dashboard

**A tailored, read-only report for the people who need your numbers but don't belong in Zooza.**

|  |  |
|---|---|
| **Code** | [github.com/zooza-platform/attendance-dashboard](https://github.com/zooza-platform/attendance-dashboard) (MIT) |
| **Kind** | Zooza is the whole backend: needs a Zooza account and an API key |
| **Stack** | Cloudflare Worker (TypeScript) and a static page (plain JavaScript, no build step). No database |
| **Login** | Cloudflare Access (one-time PIN by email, or your identity provider) |
| **API** | `/v3`, read only, `core_read` group. About 6 points for a month's report |
| **On zooza.dev** | [Build a read-only attendance report for partners](https://zooza.dev/build/attendance-report/) |

![The participants view: a summary strip and one line per participant with their tally and attendance rate](/img/starter-apps/attendance-dashboard/participants.png)

## What it does

Not everyone who needs your data fits a role in Zooza. A company whose staff take your classes wants to know
who turned up. A school that books a programme for its pupils wants a monthly summary. A sponsor, a franchise
investor or an accountant needs figures across the account, but has no business seeing your clients' emails or
payments. A Zooza login gives them too much, and emailing a spreadsheet every month doesn't scale.

The attendance dashboard is one way to solve that: a small app that shows one tailored report, the attendance
of the programmes you choose, to exactly the people your sign-in policy allows. They open a link, sign in with
their email, and see the report, and nothing else:

- **Pick a period**: this month, last month, or any range up to 92 days.
- **Participants view**: one line per participant, with the sessions held, how many they attended, missed
  or were excused from, and their attendance rate. Low rates stand out. Open a line to see each session.
- **Classes view**: a grid per class, with every session as a column and every participant as a row, plus
  the class's usual time, its instructor and its overall rate.
- **Search, instructor filter, sort** by name or by attendance rate, lowest or highest first.
- **Download Excel**: exactly what is on screen, as a summary sheet and a detail sheet with one line per
  participant and session.
- **Make-up and cancelled sessions** are marked as such. A session nobody has marked yet is shown as "not
  marked" and doesn't count against anyone's rate.

![The classes view: one grid per class, sessions as columns and participants as rows](/img/starter-apps/attendance-dashboard/classes.png)

The pattern is the real starter: a key on the server, responses mapped to exactly what the page shows, and a
sign-in policy in front. It fits any read-only view you want to hand to someone outside your team.

## How it is built

```mermaid
flowchart LR
  B[Browser] -->|signed in| A[Cloudflare Access]
  A --> W["Worker<br/>/api/*"]
  W -->|API key, server side| Z[Zooza /v3]
  W -.->|static files| B
```

Three decisions shape the app:

1. **The API key stays on the server.** The browser talks only to the Worker's own `/api/*` routes; only the
   Worker calls Zooza. That's the pattern for any app on the API. See
   [Authentication](../api/authentication.md).
2. **Return only what the page shows.** A registration from the API carries the client's email, phone and
   payment details. The Worker maps each response to the few fields the report needs (a name, a status, a
   session) and drops the rest, so personal data the viewer has no reason to see never reaches the browser.
3. **No database.** Attendance changes after the fact: an instructor marks a session the next day, an absence
   becomes an excuse. So the app reads it fresh on every visit, and there's no copy to keep in sync. At
   about 6 points a month's report, that's affordable.

### Sign-in with Cloudflare Access

The app has no login of its own. [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/)
(Zero Trust) sits in front of it: a policy decides who may open the dashboard, for example everyone with an
email at your client's domain, signing in with a one-time PIN, or your staff through your identity provider.
The Worker doesn't trust the hostname alone. It verifies Access's signed token on every request (issuer
and audience), and refuses everything while Access isn't configured. The repository's
`docs/cloudflare-access.md` walks through the setup, policy examples and service tokens for scripts.

### Which call powers which feature

The Worker makes these calls through the [JavaScript SDK](../sdks/javascript.md).

| Feature | API call | Cost |
|---|---|---|
| Connect with the API key | [`POST /token`](/api/reference#tag/authentication/POST/token): the token lasts 60 minutes and is reused | — |
| Health check: is the key working, how much budget is left | [`GET /me`](/api/reference#tag/authentication/GET/me) | 0 |
| The sessions of the period, with class, instructor and whether they were held or cancelled | [`GET /events`](/api/reference#tag/sessions/GET/events) with `course_id`, `from`, `to`, `sort_by=date_asc` | 2 per page of 1000 |
| Who attended, missed or was excused, including make-up sessions | [`GET /attendance`](/api/reference#tag/attendance/GET/attendance) with `course_id`, `from`, `to`, `attendance`, `sort_by=created_desc` | 2 per page of 1000 |
| Who was expected at each session, to show sessions nobody marked | [`GET /registrations`](/api/reference#tag/registrations/GET/registrations) with `course_id` | 2 per page of 200 |

### Turning attendance records into a report

The attendance list returns only the records that exist. Two rules turn it into a report that matches what
instructors see in the Zooza app:

- **Fill in the expected sessions.** A client registered in a class is expected at every held session of that
  class. Where there's no record, nobody has marked the session yet, so the page shows "not marked". The
  page reads the registrations to know who is expected where (`fillExpected` in `public/report.js`).
- **The newest record wins.** A client and session can have several records, because the history is kept.
  The list is read newest first, and the first record for each pair is the one that counts. Records of a
  deleted registration, and the untouched record of a cancelled one, are left out, as on the session's
  register in Zooza.

A record with `type` `replacement` (or a `replacement_for` session) is a make-up booking: the client came
to this session in place of one they missed. See [Make-up sessions](../make-up-sessions.md).

### Staying within the budget and the platform

- **Paging.** Each list is read in pages until a page comes back short. The page loads attendance one page
  at a time and shows its progress.
- **`429` handling.** When the budget runs low, the API answers `429` with `Retry-After`. The Worker passes
  that on, and the page waits it out with a countdown and carries on. See
  [Access and rate limits](../api/access-and-rate-limits.md).
- **One token per isolate.** The Worker keeps one SDK client, so all requests share its access token. The SDK
  renews the token when it expires.
- **Time zone.** Session times are local to your company. "Has this session happened yet?" is decided in the
  `TIME_ZONE` you set, not in UTC.

## Where to take it further

The app is deliberately small. These are the extensions customers ask for most, and what each would use:

- **One link per client company.** Give each corporate client a dashboard limited to their own programme:
  map the signed-in email's domain to a `course_id` in the Worker. No new API call.
- **A monthly email summary.** A [Cron Trigger](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
  on the first of the month builds last month's report with the same calls and emails the Excel file.
- **Low-attendance alerts.** Flag participants whose rate falls below a threshold across the last few
  sessions, and notify the school's office. Sending messages through Zooza needs a key with a write group.
- **More columns.** Add the instructor's note per session, the venue, or the billing period. Each is a field
  on calls the app already makes: add it to the mapping in `src/report.ts` and to the views.
- **Several companies.** Cache the report per period in Workers KV if many people open the same report.
  Keep in mind that attendance changes after the fact.
- **Your own login.** Replace Cloudflare Access with your identity provider. Keep the rule that every `/api/*`
  request is checked, and that the app refuses everything when login isn't configured.

## Run it locally

You need Node 22, a Zooza company with a programme that has sessions and marked attendance, and an API key
with the `core_read` group (the company owner creates one in the [developer console](https://developers.zooza.app) under **API keys**, see
[Getting started](../api/getting-started.md)).

```bash
git clone https://github.com/zooza-platform/attendance-dashboard.git
cd attendance-dashboard
npm install
cp .dev.vars.example .dev.vars
```

Fill in `.dev.vars`:

| Setting | What |
|---|---|
| `ZOOZA_REGION` | The region your company is in: `eu`, `uk` or `asia` |
| `ZOOZA_CLIENT_ID`, `ZOOZA_CLIENT_SECRET` | The API key |
| `ZOOZA_OWNER_EMAIL` | The email of the company owner the key belongs to |
| `ZOOZA_COURSE_IDS` | The programme to show, or several separated by `\|`. The id is in the programme's address in the Zooza app |
| `TIME_ZONE` | Your company's time zone, such as `Europe/London` |

Then start it:

```bash
npm run dev                      # http://localhost:8787
curl localhost:8787/api/health   # the key's tier and remaining budget
```

`ENVIRONMENT=local` skips the login, because there's no Cloudflare Access in front of a local server. A
local run reads your real data and spends real points.

## Deploy it

The app runs on the Cloudflare Workers free plan:

1. Store the key as Worker secrets: `npx wrangler secret put ZOOZA_CLIENT_ID`, then `ZOOZA_CLIENT_SECRET` and
   `ZOOZA_OWNER_EMAIL`.
2. Put your programme, time zone and title in `wrangler.jsonc`, then `npm run deploy`.
3. Turn on Cloudflare Access for the Worker and add a policy for the people who may see it. Copy the team
   domain and the application's audience tag into `wrangler.jsonc` and deploy again. Until then, the app
   refuses every data request.

The repository's README has the details, including a GitHub Actions workflow that deploys on every push to
`main`.
