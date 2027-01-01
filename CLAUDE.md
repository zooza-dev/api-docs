# Zooza API Documentation

spec_prefix: DOC
project_type: static-api-docs

## Project Type
Docusaurus v3 documentation site for the Zooza platform.

## Tech Stack
- Docusaurus v3 (React/Node.js)
- `@scalar/docusaurus` — renders the `/v3` API reference at `/api/reference` from `static/zooza_api_v3.json`
- `@docusaurus/preset-classic` — includes sitemap, Mermaid diagrams, Prism syntax highlighting
- Algolia DocSearch for search

## Local Development
```bash
npm install
npm start              # dev server at localhost:3000
```

## Build
```bash
npm run build
```
Output goes to `dist/`.

Build pipeline (via `npm run build`):
1. `node scripts/check-api-wording.js` — fails if pages or the `/v3` document mention internals (gateway, api-v1,
   `/v1`, forwarding, `X-ZOOZA-API-KEY`/`X-ZOOZA-TOKEN`). "Payment gateway", "SMS gateway" and `/widgets/v1/` are allowed.
2. `node scripts/check-terminology.js` — fails if code (JS, CSS, JSON inputs, the `/v3` document's values, Markdown
   code spans) uses `make_up`/`makeup`/`makeUp` or a case variant. The code word is `replacement`; "make-up" stays
   fine in prose, and the page slug `make-up-sessions` stays (handoff api-v1-to-api-docs-20261215-001).
3. `node scripts/check-tool-catalogue.js` — fails if `api/llm/tools.yaml` points at an operation not in the document
4. `node scripts/check-changelog.js` — fails if the `/v3` document differs from the last release in a way no changelog
   record covers, or a record is wrong or unfinished
5. `node scripts/build-llms-full.js` — generates `static/llms-full.txt`
6. `docusaurus build --out-dir dist` — builds the static site

## API reference (`/v3` only)
- The docs describe **only the `/v3` API**. The older REST API is never mentioned, not even as legacy. Developers
  never read about the gateway, api-v1 or forwarding (spec DOC-20261118-001).
- Source: `static/zooza_api_v3.json` — **generated** by `npm run api:generate` from `openapi/` (spec
  DOC-20261120-001, handoff zooza-api-gateway-to-api-docs-20261120-001). **Never edit it by hand**; change an input
  and regenerate. `npm run api:check` (and a PR workflow) fails if the file differs from a fresh generation.
- Inputs, merged in this order: `openapi/subset.json` (api-v1's subset, pinned in `subset.lock.json`; update only
  with `npm run api:update-subset -- <commit>`), `gateway.json` (gateway operations), `patch.json` (our prose,
  RFC 7386; may not change types, enums, `required` or other facts), `access.json` (exposure, groups, cost, tiers — owner-approved via `.github/CODEOWNERS`).
- `openapi/sdk.json` names every callable operation for our SDKs (`x-zooza-sdk`, spec DOC-20261231-001). A new operation
  needs an entry, and a released name never changes. `npm run api:test` tests these checks.
- Public SDK pages: `docs/sdks/` (one page per language). The method table comes from the document (`<SdkMethods />`).
  Type-check the code examples against the published package when you change them.
- **The SDKs are managed from here**, one public repo per language: `../zooza-sdk-js` (`zooza-platform/zooza-sdk-js`,
  npm `@zooza/api`). Specs and handoffs about them live in this repo, never there. Behaviour that every SDK must have is
  `openapi/sdk-behaviour.json`; change it here, then copy it to the SDK's `test/behaviour.json`.
- Step 5, examples (spec DOC-20261122-001): `openapi/examples/` is the demo apps' recorded calls, vendored at a
  pinned commit (`npm run api:update-examples -- <commit>`, lock `examples.lock.json`; never edit by hand).
  `openapi/examples.json` picks which go into the reference; the generator checks each against its schema.
- Guides (`docs/api/guides/`) show calls only with `<ApiExample id="<flow>/<file>" />`, never pasted JSON. An unknown
  id or an operation missing from the document fails the build.
- Facts about behaviour come from api-v1 and the gateway in handoffs; the prose is ours.
- The gateway vendors the file at tags `v3-doc-YYYY.MM.DD-N` cut from `main` (`npm run api:tag`). Access changes
  ship in order: tag → gateway rollout → docs deploy.
- Rendered by Scalar at `/api/reference` (config in `docusaurus.config.js`; palette overrides in
  `src/css/custom.css`). Deep links: `/api/reference#tag/<tag-slug>/<METHOD>/<path>`, e.g.
  `/api/reference#tag/registrations/GET/registrations/{ID}`.
- Guide pages: `docs/api/` (overview, getting-started, authentication, access-and-rate-limits, errors, keys, changes).
  Breaking changes partners must act on are announced on `docs/api/changes.md` before they ship.
  Tier and cost numbers live only on `access-and-rate-limits`.
- Agent tool catalogue: `api/llm/tools.yaml` (curated `/v3` operations as tools; groups/costs come from the
  document's `x-zooza-access`).

## Partner changelog
Every change a partner can notice in the API or an SDK has a record (spec DOC-20261231-002). Not the changelog for Zooza's customers.
- Records: `changelog/<year>/<id>.yaml`, one per thing a partner would recognise, not per difference. Keys and allowed values:
  `scripts/lib/changelog.js`. A published id is permanent. Partners never see `covers:` (the differences it records) and
  `internal:` (our notes). A type that only gets more exact, with the same answers, is `major`, not `breaking`. Differences left out on purpose go in `changelog/omitted.yaml`, with a reason.
- After a re-pin or another change of the document: `npm run changelog:draft`, merge or split the drafts, add what api-v1's
  message says about behaviour (no comparison sees that), write the wording, delete `draft: true`, then `npm run changelog:check`.
- `changelog/baseline/` is the last released document. Refresh it after each `v3-doc-*` tag with `npm run changelog:baseline`
  (`/deploy prod` does it); never edit it by hand. `npm run changelog:check -- --history` checks every release (needs the tags).
- An SDK release gets one `sdk-js` record, written from the change list of the SDK's update pull request.
- Confirming `/deploy prod` publishes the new records. `plugins/changelog` makes `/changelog`, a page per record,
  `/changelog.json` (a contract: it changes only by addition) and two Atom feeds. `npm run changelog:test` runs the tests.
- Long instructions stay on `docs/api/changes.md`; the record links there with `details`. Never change its anchors.

## Branch Strategy
- Feature branches → `test` (auto-deploys to staging via GitHub Actions)
- **Do not merge `test` → `main` by hand.** The production workflow performs that
  merge itself — promoting to production means triggering the workflow, nothing more.

## Deployment
Cloudflare Pages project `api-docs` (Git integration with `zooza-dev/api-docs`)
builds and hosts the site. Cloudflare runs `npm run build` (output `dist`,
`NODE_VERSION=20`) on every push it watches — no build or upload happens in
GitHub Actions.
- **Production** — Pages production branch `main` → `https://docs.zooza.online`
  (CNAME `docs` → `api-docs-200.pages.dev` at Websupport, the DNS host for
  `zooza.online`). To release, trigger `deploy-production.yml`
  (`workflow_dispatch`): it only runs `git merge origin/test` on `main` and
  pushes; Cloudflare builds the pushed `main`.
- **Staging** — Pages preview build of the `test` branch →
  `https://test.api-docs-200.pages.dev`.

## Key Directories
- `docs/` — Markdown source files
- `src/` — React components, CSS, theme overrides
- `static/` — Static assets (images, generated `/v3` API document, llms.txt, agent-setup.md, robots.txt)
- `openapi/` — Inputs of the generated `/v3` document (subset + lock, gateway, patch, access, SDK names and behaviour cases, examples + lock)
- `changelog/` — Partner changelog records, `omitted.yaml` and `baseline/` (the last released document)
- `plugins/changelog/` — Publishes the changelog pages and feeds
- `scripts/` — Build and API scripts (`build-llms-full.js`, `generate-api-doc.js`, `update-subset.js`, `update-examples.js`, `tag-api-doc.js`, `check-api-wording.js`, `check-terminology.js`, `check-tool-catalogue.js`, `check-changelog.js`, `draft-changelog.js`, `changelog-baseline.js`)
- `api/llm/tools.yaml` — agent tool catalogue
- `dist/` — Built output (gitignored)
- `.github/workflows/` — CI/CD pipelines

## Brand
- Primary: `#FA6900` (orange) / dark: `#FF8C42`
- Secondary: `#3aa39d` (teal)
- Font: DM Sans (Google Fonts)
- Border radius: 5px

## Algolia Search
Configured in `docusaurus.config.js` under `themeConfig.algolia`.
The existing Algolia crawler needs to be reconfigured for Docusaurus record structure
after the first staging deploy. Update `appId` and `apiKey` with real values.
