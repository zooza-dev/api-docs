---
name: publish-starter-app
description: "Publish a Zooza customer app as an open-source starter app in github.com/zooza-platform and document it on docs.zooza.online/starter-apps. Use when the user points at an app repo (\"publish X as a starter app\", \"open-source this app\", \"do what we did with the attendance dashboard for Y\", /publish-starter-app <path>). Checks the app uses only /v3, snapshots its current state into a fresh repo, anonymises and generalises it there, documents it, verifies it with a leak scanner and a real local run, takes pseudonymised screenshots, writes the docs page, and publishes after one confirmation."
---

# /publish-starter-app — a customer app becomes an open-source starter

Usage: `/publish-starter-app <path-to-app-repo> [public-name]`. Anything the user says in the args is a
decision already made.

**The worked example is the attendance dashboard**: source `../ela-javys-dashboard` (private, live at a
customer), public `zooza-platform/attendance-dashboard`, docs page `docs/starter-apps/attendance-dashboard.md`.
When unsure how something should look, look at those.

## The model (decided with the owner, 2026-12-21)

- **Snapshot, not a mirror.** The source app is live and keeps evolving for its customer. We capture its
  current state *once* into a new repo, and the anonymising and generalising happen *there*. The two drift
  apart afterwards, and that's fine: after publishing we only fix bugs the community reports. **Never edit
  the source repo** as part of this skill.
- **Fresh history.** The public repo starts with one commit. The source history names the customer, so it
  never leaves the machine. Copy with `git archive HEAD <allowlist>`: it can't pick up `.dev.vars`,
  `.wrangler/`, `.idea/` or uncommitted work.
- **English only** in the UI, code, comments and docs.
- **No demo mode, no fake API.** There are two kinds of starter app:
  - *Zooza is the whole backend*: it needs a real Zooza account, subscription and key, and shows that
    account's data.
  - *Own backend plus Zooza*: it ships **seed data for its own part only** (migrations and fixtures in the
    repo); the Zooza part still needs a real account.
- **`/v3` only.** The docs describe only `/v3` (see CLAUDE.md), so an app that still calls the older API
  can't be published. Example: musicsquad-mobile (`zooza-solutions/musicsquad-mobile`, code on branch
  `feature-app-v1-prototype`) uses `X-ZOOZA-API-KEY`/`X-ZOOZA-TOKEN` and `/v1` routes, and waits for
  `/v3/customer/*`.
- **Licence MIT**, `Copyright (c) <year> Zooza`. Repo in the `zooza-platform` org, kebab-case, named for
  what the app does (`attendance-dashboard`), not for the customer.

## Steps

Tell the user the plan in a few lines first. Ask (one AskUserQuestion) only for what the args and this file
don't settle: usually the public name, and for an own-backend app what the seed data should contain.

### 1. Gate: is it `/v3` only?

In the source repo, grep code (not docs) for `/v1`, `X-ZOOZA-`, `api-v1` and widget-key auth. List every
API call the app makes (method, path, the feature it serves) and check each against
`static/zooza_api_v3.json`:

```bash
node -e 'const d=require("./static/zooza_api_v3.json");for(const[p,o]of Object.entries(d.paths))for(const[m,x]of Object.entries(o))console.log(m.toUpperCase(),p,x.operationId,JSON.stringify(x["x-zooza-access"]||{}))'
```

If any call is not `/v3`, **stop**: report what's missing. Closing the gap is a handoff to api-v1, never
a workaround. Also check the remote branches: code may live off `main`.

### 2. Inspect and build the denylist

Read the source's README, CLAUDE.md, specs and all code. Write down:

- what it does and for whom (the business story for the docs page);
- which calls power which feature, and their point costs (`x-zooza-access.cost`);
- workarounds for an older state of `/v3` that are now dead (the attendance dashboard had a per-session
  fallback that became unnecessary once `GET /attendance` was published). Drop those;
- **every identifier of the customer and the deployment**: company name and spellings, client names,
  company/programme/class ids, people (instructors, contacts, anyone in test fixtures), domains, workers.dev
  subdomains, Access team domain and AUD, account emails, GitHub org of the source.

Put the identifiers in `<scratchpad>/<public-name>.deny`, one per line. **Never commit the denylist**:
a list of the customer's identifiers in a public repo is the leak.

### 3. Snapshot

```bash
ROOT=/Users/martinrapavy/PhpstormProjects; DST=$ROOT/<public-name>
mkdir $DST && git -C <source> archive HEAD <allowlist…> | tar -x -C $DST && git -C $DST init -q -b main
```

The allowlist is app code, tests, package/lock files, configs, `.nvmrc`, `.gitignore`, the env example and
CI. Leave out `specs/`, `handoffs/`, `CLAUDE.md`, `.claude/`, the source's `docs/` (internal studies) and
`README.md` (rewritten). Guides written fresh for developers can go in the public repo's own `docs/`. The public repo is outside the SDD system: no specs or handoffs folders in it.

### 4. Generalise

- **Hard-coded customer values become settings** with neutral defaults: ids, title and subtitle, time zone,
  region URL. The deployment's config (`wrangler.jsonc`, `.env.example`) ships them empty or generic.
- **A missing setting is a clear error** that names it (the attendance dashboard answers `503
  missing_settings` with the list), never a 500.
- **Every user-facing word in one place** (and a single `LOCALE` for dates and collation), so a fork can
  translate it.
- **Fixtures are fictional**: people, classes, emails, phones (`example.com`, `+44 20 7946 0000`). Keep the
  test assertions; when names change, check sort-order tests still hold.
- **Terminology** follows the API: make-up bookings are `replacement` in code (`npm run build` here fails
  on `makeup` in code spans); "make-up session" is fine in UI text and prose.
- **No internal wording**: no gateway, api-v1, `/v1`, forwarding, upstream, `X-ZOOZA-*`, local Docker
  stack, Postman, spec ids, "owner decided", handoffs. Comments explain the code, not our history.
- **Keep the security rules** the source had (key stays server-side, return only what the page shows,
  login checked on every route, fail closed) and say so in the README.
- Package name, description, `"license": "MIT"`, `repository` pointing at the public repo.
- `.gitignore` covers `.idea/` and `.vscode/`: opening the new folder in an IDE creates them, and the
  source's ignore rules may only be in uncommitted changes, which `git archive` doesn't copy.

### 5. Document the repo

- `README.md` in the house style of `zooza-dev/zooza-mcp-server` (the attendance dashboard's README is the
  template): a centred Zooza logo, an `<h1>` with the app name and a one-line promise, a short tagline,
  shields.io badges (Zooza API v3, MIT, runtime, sign-in, Zooza starter app), a link bar (Documentation ·
  Quickstart · How it works · Deploy · Get a Zooza account), a hero screenshot, then: **What this is** (the
  problem in general terms), **What it does** (features with screenshots), **How it works** (diagram, the
  decisions, sign-in, a "which call powers which feature" table with points), run locally, settings, deploy,
  take it further, make it yours, layout, **Learn more** (links to docs.zooza.online), contributing, licence.
  Self-contained, but docs.zooza.online is the source for more. Screenshots live in the repo under
  `docs/screenshots/` (the same pseudonymised images as the docs page).
- **Tell the use case generically.** The customer's specifics (their industry, the language they teach, their
  client) are the example, not the pitch. Lead with the general problem the app solves, e.g. "someone outside
  your team, or in no Zooza role, needs a tailored view of data across the account", and keep the source
  customer's story out of both the README and the docs page.
- **The login it relies on, step by step.** Zooza-backed starters have no login of their own; ours sit
  behind Cloudflare Access (Zero Trust). Ship `docs/cloudflare-access.md` (copy it from the attendance
  dashboard and adapt it): team domain, the Access application, policy examples, the AUD tag, how to check
  the gate, service tokens. The app must verify the Access token itself and fail closed.
- `LICENSE` (MIT), and `CONTRIBUTING.md` saying we take bug reports and fixes, that features belong in
  forks, that issues must never include keys or personal data, and that security reports go through GitHub's
  private vulnerability reporting.

### 6. Verify

```bash
source ~/.nvm/nvm.sh && nvm use     # the default node may be too old for wrangler
npm ci && npm run typecheck && npm test && npm run build
node .claude/skills/publish-starter-app/scan-public.mjs $DST --deny <scratchpad>/<public-name>.deny
```

The scanner checks every file git would publish, plus the history (exactly one commit, no denylisted
author or message). Prove it bites: run it once against the **source** repo, which must fail loudly.
Then read every file of the public repo yourself, because the scanner only knows the patterns it's given.

**Run it for real.** The user puts a key for a company of their choice into the public repo's `.dev.vars`
(gitignored). **Never ask for the key in chat**, and never print `.dev.vars`. Use a port nobody else is on
(check with `lsof -iTCP:<port> -sTCP:LISTEN`): the source app may be running on the default port with a
**production** key. Only stop processes you started.

### 7. Screenshots (real data, pseudonymised before render)

```bash
P=<scratchpad>/pw; mkdir -p $P && (cd $P && npm init -y >/dev/null && npm i playwright)
node .claude/skills/publish-starter-app/screenshots.mjs <scratchpad>/<public-name>.shots.json --playwright $P
```

The script intercepts the app's own JSON routes in the browser and replaces the fields the config names
(people, classes, organisations, emails) with consistent fictional values, so the images show real data
shapes with no real names. The config lives in the scratchpad; see the header of `screenshots.mjs`. Then
**open every image and look** for anything the rewrite missed: names, emails, ids in URLs, avatars, the
company in a title. Fix the config and retake rather than editing pixels. Images go to
`static/img/starter-apps/<public-name>/` at 1440×900 @2x.

### 8. Docs page

On a `feature-starter-<name>` branch of api-docs (branch from `origin/test`):

- `docs/starter-apps/<public-name>.md`, modelled on `attendance-dashboard.md`: a fact table (code, kind,
  stack, login, API and cost), then **What it does** (the business story, screenshots), **How it is built**
  (decisions, a "which call powers which feature" table with reference deep links
  `/api/reference#tag/<tag-slug>/<METHOD>/<path>`, the non-obvious logic), **Where to take it further**
  (concrete extensions and what each would use), **Run it locally**, **Deploy it**. Describe API calls
  in prose and tables with reference links; no pasted JSON.
- Add a row to the table in `docs/starter-apps/index.md` and the page to `sidebars.js` under "Starter apps".
- **zooza.dev page (optional).** zooza.dev may have a builder page that matches the app. Look for one in
  `https://zooza.dev/sitemap.xml`. If one exists and answers 200, add a `| **On zooza.dev** | [<page title>](<url>) |`
  row to the fact table, under **Code**. If there's none, leave the row out. Never link a page that isn't live yet.
  When zooza_platform reports in a handoff that a matching page has gone live, add the row to the existing app page.
- `node scripts/check-api-wording.js && node scripts/check-terminology.js`, then `npm run build`.
- A spec in `specs/` for the page (DOC prefix), `changelog: include`.

### 9. Publish (confirm first)

Creating a public repo can't be undone in any useful way: once it's pushed, it may be cloned or indexed.
Show the user the file list, the scan result and the screenshots, then ask **one** plain question naming
the repo, for example: "Create the public repo zooza-platform/<name> and push the release commit?"

Then:

```bash
cd $DST && git add <each file by path>
git -c user.name="Zooza" -c user.email="<the identity the user chose>" commit -m "Attendance dashboard 1.0.0"  # app name + version, no customer
node <skill>/scan-public.mjs . --deny <denylist>          # again, now with the history
gh repo create zooza-platform/<name> --public --description "<one line>" --homepage "https://docs.zooza.online/starter-apps/<name>"
git remote add origin git@github.com:zooza-platform/<name>.git && git push -u origin main
git tag v1.0.0 && git push origin v1.0.0
gh repo edit zooza-platform/<name> --add-topic zooza --add-topic starter-app --enable-wiki=false
gh api -X PUT repos/zooza-platform/<name>/private-vulnerability-reporting
```

- The org has **deploy keys disabled**, so there's no publish workflow from the source repo (unlike the
  `api-example-*` mirrors). A snapshot is pushed from this machine, once.
- No `Co-Authored-By` or other attribution trailer (global rule).
- Then deploy the docs with `/deploy test`, and `/deploy prod` when the user asks.

### 10. Afterwards

- Bug fixes go straight to the public repo (a PR there), never via the source.
- Say plainly in the final summary what was published, where, and anything the user still has to do.

## Files in this skill

| File | What |
|---|---|
| `scan-public.mjs` | Refuses a public repo that would leak private files, internal wording, secrets, denylisted terms or history |
| `screenshots.mjs` | Real-data screenshots with identifying fields pseudonymised in the browser before render |
