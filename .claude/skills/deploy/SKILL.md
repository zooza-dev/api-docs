---
name: deploy
description: "Deploy api-docs to staging (test) or production, and refresh the gateway when a production deploy changes the /v3 document. Use when the user runs /deploy test or /deploy prod, or asks to deploy, ship, release or publish the docs to test/staging/prod. Works out what the deploy means from the current branch (merge feature into test, push test, dispatch the production workflow), gathers pre-flight notes (build, new changelog entries, pinned api-v1 commit not yet released, access changes, spec promotion), shows the action plan for one confirmation, then runs it and watches the Cloudflare Pages build until the site serves the new version."
---

# /deploy — staging or production deploy for api-docs

Usage: `/deploy test` · `/deploy prod` · optional free-text after the target, e.g.
`/deploy prod skip build`, `/deploy prod spec exclude`, `/deploy test no watch`, `/deploy prod no tag`.
Anything the user says in the args is a decision already made. Apply it and don't ask again.

## How deploys work in this repo

Cloudflare Pages (project `api-docs`, Git integration) builds and hosts the site. It runs `npm run build`
on every push to a branch it watches. GitHub Actions builds nothing.

| Target | Mechanism | Result |
|---|---|---|
| **test** (staging) | a `git push` of `test`. Cloudflare builds it as a preview | `https://test.api-docs-200.pages.dev` |
| **prod** | manual dispatch of `deploy-production.yml` ("Deploy to Production") on `main`. The run does `git merge origin/test` on `main` and pushes it; Cloudflare then builds `main` | `https://docs.zooza.online` |

- **Never merge `test` into `main` by hand, and never push `main`.** Production is whatever `origin/test`
  holds when the workflow runs. So a prod deploy ships **everything on `origin/test`**, not only the
  current branch.
- Cloudflare reports each build as a check run named `Cloudflare Pages` on the pushed commit. A green
  workflow run means only that **`main` was pushed**. The deploy is done when that check run succeeds.
- The **last prod deploy** is `origin/main`. The **last staging deploy** is `origin/test`.
- No pull requests. Merges are local merge commits, `Merge <branch> into test`.
- No `Co-Authored-By` trailer on any commit this skill makes (global rule).
- The gateway vendors `static/zooza_api_v3.json` at tags `v3-doc-YYYY.MM.DD-N`. `npm run api:tag` cuts
  one, from a clean `main` equal to `origin/main` only, so a tag can exist only **after** the prod
  workflow has run.
- The partner changelog (`changelog/<year>/<id>.yaml`) goes out with the site. **Confirming a production plan publishes its
  new entries**; there is no second approval. The build refuses a changed document without entries.

### The gateway, when the document changes

A prod deploy that changes `static/zooza_api_v3.json` also refreshes the gateway
(`../zooza-api-gateway`, repo `zooza-dev/zooza-api-gateway`). A deploy that leaves the document alone
never touches the gateway. `/deploy test` never does either: the gateway vendors at a tag, and tags are
cut from `main` only.

| Step | Mechanism |
|---|---|
| vendor | copy the tagged `static/zooza_api_v3.json` unchanged to the gateway's `docs/openapi/zooza_api_v3.json`, commit on its `main` as `Vendor api-docs <tag>`, push |
| build | manual dispatch of `docker-image-prod.yml` ("Build production Docker Image") on the gateway's `main`. It builds `zooza-api-gateway:prod`, the one image every prod region runs (`prod/`, `asia/`, `uk/` in `../zooza-kubernetes`), and creates the gateway tag `release_<YYYY-MM-DD_HH-MM>` |
| rollout | Flux restarts the pods a few minutes after the image push. A green run means **the image is built**, not that the pods serve it. Never run `kubectl rollout restart` |

The file ships inside the image and is read only when the pod's `V3_DOCUMENT_PATH` points at it. That
variable is set in `../zooza-kubernetes/<region>/zooza-api-gateway.yaml`. While it is absent, the pods run
on the gateway's own `config/access.yaml` and the rollout changes nothing the gateway serves or enforces.

## Step 1: Read the state (read-only, run in parallel)

```bash
git fetch origin --tags -q
git branch --show-current
git status --porcelain
git rev-list --left-right --count origin/test...test          # behind / ahead
git rev-list --left-right --count origin/main...origin/test   # what prod lacks
git rev-list --left-right --count origin/<branch>...<branch>  # if the branch has a remote
```

**Hard stops, before anything else:**
- Uncommitted changes to tracked files, staged ones included: stop, list them, and ask whether to commit
  them or to deploy without them. Never stash silently. Untracked files don't block, but mention them.
- The current branch is not `main`, `test` or `feature-*`/`feature/*`/`hotfix-*`/`docs/*`: stop and ask
  what is meant.
- Local `main` is ahead of `origin/main`: stop and report. Nothing should ever be committed to `main`
  locally.

## Step 2: Decide the scenario

| Target | Current branch | Scenario |
|---|---|---|
| test | `feature-*` (etc.) | **T1**: merge the branch into `test`, push `test` |
| test | `test` | **T2**: push `test` |
| test | `main` | stop: there is nothing on `main` to send to staging |
| prod | `feature-*` (etc.) | **P1**: merge the branch into `test`, push `test`, wait for the staging build, dispatch the prod workflow |
| prod | `test` | **P2**: push `test` if it is ahead, wait for the staging build, dispatch the prod workflow |
| prod | `main` | **P3**: dispatch the prod workflow. It ships `origin/test` as it is |

The **deploy range** is the set of commits the deploy ships. It is the basis for every check below:
- T1: `origin/test..<branch>`
- T2: `origin/test..test`
- P1: `origin/main..<branch>` plus `origin/main..origin/test`
- P2: `origin/main..test`
- P3: `origin/main..origin/test`

For P1, say plainly which commits come from the current branch and which were already waiting on
`origin/test` from other branches. The second group ships too.

If the range is empty, say "nothing new to deploy" and ask whether to run the workflow anyway.

## Step 2b: Describe what gets deployed, then wait

Do this **before any pre-flight check or other command**. Write it as plain text in the reply, not
inside tool output, so the user actually sees it:

- **Current branch**, plus how it stands against its remote (ahead / behind), and the same for `test`
  and `main`.
- **Scenario and target**, in one line (e.g. "P1: merge `feature-x` into `test`, push, dispatch the
  production workflow").
- **Range**, with its commit count.
- **Commit list**: `git log --first-parent --oneline <range>`. If it is longer than about 40 lines,
  show the newest 40 and say how many are left out.
- **What changes for readers**, from `git diff --stat <range>`: which of `docs/`, `openapi/`,
  `static/zooza_api_v3.json`, `changelog/`, `api/llm/tools.yaml`, `src/` and the config are touched. One line each.
- **Anything surprising** about the state: a local `test` far behind its remote, commits on
  `origin/test` from other branches, untracked files.

Then ask one `AskUserQuestion`: **Run pre-flight checks** / **Cancel**. Don't run any check until the
user answers. The final confirmation in Step 4 still follows.

## Step 3: Pre-flight checks

Run them all and collect the results. Each one is a **blocker** or a **note**.
Blockers stop the deploy unless the user overrides them in the args or in the confirmation.

### 3a. Merge feasibility (T1, P1) — blocker on conflict

- Local `test` must not be behind `origin/test`. If it is, and
  `git merge-base --is-ancestor test origin/test` is true, it will be fast-forwarded in Step 5. If local
  `test` has commits the remote lacks **and** is behind, stop and report the state. Never rebase `test`.
- Dry-run the merge without touching the tree:
  `git merge-tree $(git merge-base origin/test <branch>) origin/test <branch> | grep -c '^+<<<<<<<'`.
  A count above 0 means conflicts. That is a **blocker**: list the files and stop. Don't resolve
  conflicts inside this skill unless the user asks. A conflict in `static/zooza_api_v3.json` is never
  resolved by hand: merge the inputs, then `npm run api:generate`.

### 3b. Build — blocker on failure

Cloudflare runs `npm run build`, so run the same thing here first, on the current branch:

1. `npm run api:check`: the committed document is exactly what the generator makes from `openapi/`.
2. `npm run build`: the wording and terminology checks, the tool catalogue check, the changelog check, `llms-full.txt` and the
   Docusaurus build.

Any failure is a **blocker**; show the failing lines. Docusaurus warnings about broken anchors into
`/api/reference#…` are expected, because the reference builds its anchors in the browser. Count them in
one line and don't list them.

If the changelog check names differences that no entry covers, offer to write the entries: `npm run changelog:draft`, then the
wording as in CLAUDE.md, "Partner changelog". Show the user the texts, commit them on the current branch and build again.

For P3 the code is already on `origin/test` and Cloudflare has built it: instead of building, read that
commit's `Cloudflare Pages` check run (Step 5, "Watch"). A failed or missing check run is a **blocker**.

`dist/` is gitignored; leave it.

### 3b-2. Changelog entries

`<head>` is what the deploy ships: `<branch>` and also `origin/test` for P1, `test` for P2, `origin/test` for P3.

```bash
git diff --no-renames --name-status origin/main...<head> -- ':(glob)changelog/[0-9]*/*.yaml'
git grep -h "^release: .*@zooza/api" <head> -- changelog     # SDK versions that have an entry
npm view @zooza/api versions --json                          # SDK versions that are public; ignore 0.0.0-stage
```

- `A` is a **new entry**. Read each one and put the full list in the plan (Step 4): impact, title, product, and the effective
  date if it isn't today. Breaking first, then major, then minor. None → say "no new changelog entries".
- `M` is a published entry whose text changes. List it apart from the new ones.
- `D` is a published id that was removed or renamed → **blocker**. Ids are permanent. The build finds this only for
  entries that were there when the last `v3-doc-*` tag was cut.
- A new entry whose `announced` is earlier than today → **note**: partners first see it today. Offer to correct the date. The
  history up to 2026-12-31 was written afterwards and keeps its dates.
- An `sdk-js` entry for a version that isn't public on npm → **blocker** for prod.
- A public SDK version without an entry → **note**. Offer to write it now (Step 5, "SDK changelog entry").

For `/deploy test` only count the new entries, as a note. Nothing is published to partners.

### 3c. Pins — blocker for prod when the pinned commit isn't released

Only when the range changes `openapi/subset.lock.json` or `openapi/examples.lock.json`.

For the subset, read `commit` from `openapi/subset.lock.json`, then in the local api-v1 checkout:

```bash
git -C ../api-v1 fetch origin --tags -q
git -C ../api-v1 merge-base --is-ancestor <commit> origin/main && echo on-main
git -C ../api-v1 tag -l 'release_*' --contains <commit> --sort=creatordate | head -1   # first prod release with it
```

- **prod**: the commit is in no `release_*` tag → **blocker**: "the reference would describe behaviour
  api-v1 has not released". Say whether it is on api-v1's `main` at all, or only on a branch.
- **test**: the same finding is a **note**. Staging may run ahead.
- If `../api-v1` is missing or the commit can't be found there, that is a **note** ("could not check").

For the examples, read `repo` and `commit` from `openapi/examples.lock.json` and check the commit is on
that repo's `origin/main`. Not there → **note**.

### 3d. Access and the document tag — note

- The range changes `openapi/access.json` or `openapi/gateway.json` → **note**, shown prominently: this
  changes which operations partner keys may call, or at what cost. The agreed order for access changes
  is tag → gateway rollout → docs deploy, but the tag can only be cut after the prod workflow has pushed
  `main`. So the docs go live first, and the gateway follows from the tag. Ask the user to confirm the
  gateway side is ready for that.
- The range changes `static/zooza_api_v3.json` (prod only) → add the action "cut and push a
  `v3-doc-*` tag" and the action "refresh the changelog baseline" to the plan in Step 4, unless the args say `no tag`.
  Without a tag the baseline stays as it is: it always matches the newest tag.

### 3d-2. Gateway — only when the range changes `static/zooza_api_v3.json`, prod only

Check with `git diff --quiet <range> -- static/zooza_api_v3.json`. No change → skip this whole section and
say in the plan "document unchanged, gateway not touched". The args `no gateway` or `no tag` skip it too
(no tag means nothing to vendor).

Otherwise add the gateway actions to the plan in Step 4 and run these read-only checks:

```bash
G=../zooza-api-gateway
git -C $G fetch origin --tags -q
git -C $G branch --show-current                         # must be main
git -C $G status --porcelain                            # must be empty
git -C $G rev-list --left-right --count origin/main...main   # must be 0 0
git -C $G tag -l 'release_*' --sort=-creatordate | head -1   # last gateway prod release
git -C $G log --first-parent --oneline <last release>..origin/main
grep -n V3_DOCUMENT_PATH ../zooza-kubernetes/{prod,asia,uk}/zooza-api-gateway.yaml
```

- The gateway checkout is not on a clean `main` equal to `origin/main` → **blocker for the gateway
  actions only**. The docs deploy goes ahead; the gateway is left for the user. Never stash or switch
  branches there.
- Commits on the gateway's `main` since its last release → **note**, listed: the image build ships them
  too, not only the vendored document.
- The range changes `x-zooza-access` on any operation, the operation list, `x-zooza-groups`,
  `x-zooza-tiers` or `x-zooza-access-defaults` → **note**, shown prominently: this rollout changes what
  partner keys may call or what it costs. Compare the two documents with `node`, not by eye.
- `V3_DOCUMENT_PATH` is in no prod region's manifest → **note**: "the pods do not read the vendored
  document yet; the rollout refreshes the copy in the image and nothing else". Offer to skip the image
  build and only vendor.
- The pin blocker from 3c covers the gateway too: an unreleased api-v1 commit means the gateway would
  serve a document ahead of the API.
- `../zooza-api-gateway` is missing → **note**, and the gateway actions are left out.

### 3e. Spec status (P1 only, P2/P3 if the range carries spec ids) — decision

Find the spec(s) behind the range:
- Specs whose frontmatter `feature_branch` equals the branch:
  `grep -rl "feature_branch: *\"\?<branch>" specs/`
- Spec ids in the commit messages:
  `git log <range> --format=%s%n%b | grep -oE 'DOC-[0-9]{8}-[0-9]{3}'`. Resolve each id to its file.

For each spec found that is **not** in `specs/implemented/`:
- Ask whether to promote it to `implemented` (offer: promote / leave as is). Ask about the changelog
  in the same question: **include** / **exclude** / **decide later**, following the `/spec-promote`
  changelog rules. For a cross-repo `feature_branch`, only one repo's spec is `include`.
- Do the promotion **on the feature branch before the merge**: `git mv` into `specs/implemented/`, then
  `git add` the destination (`git mv` stages only the rename, not later edits), set `status`, `updated`
  and `last_verified`, and commit it as `spec: promote <spec_id> to implemented`. It then ships with
  the merge.
- Don't block on unticked acceptance criteria. Just count them in the summary ("7/9 ticked").

If **no spec** is found: a wording fix, a new example or a re-pin needs none; note "no spec, none
needed". A new section, a new guide or a change to how the document is generated → recommend writing
one, with the reason in one line. Never block on this alone.

### 3f. Ignored by design

Don't check or report open handoffs. The user handles those by hand. The pin check in 3c is the only
cross-repo check.

## Step 4: One confirmation

For prod, first write the changelog entries of 3b-2 as plain text in the reply, every new one on its own line, so the user can
read them before confirming. The plan then says how many there are and that confirming publishes them.

Show the plan with **one** `AskUserQuestion` call: the numbered actions exactly as they will run, then
the blockers and notes. Fold the spec decision (3e) into the same call as its own question, so the
user answers everything at once. Example:

```
New changelog entries: confirming publishes them
  breaking  API         Bank transactions: `paired_automatically` is always a number
  major     API         Read incoming bank transactions
  minor     JavaScript  Clearer texts in the editor
Changed entries: none

/deploy prod from feature-v3-developer-docs  (range: origin/main..feature-v3-developer-docs, 4 commits)

Actions
 1. Commit spec promotion DOC-20261122-001 → implemented (changelog: include)
 2. Merge feature-v3-developer-docs into test (no conflicts)
 3. Push test; wait for the Cloudflare staging build (~2 min)
 4. gh workflow run deploy-production.yml --ref main; watch the run, then the Cloudflare build of main
 5. Check https://docs.zooza.online serves the new document and changelog. This publishes 3 changelog entries (1 breaking)
 6. Cut and push tag v3-doc-2026.11.30-1 from main
 7. Refresh the changelog baseline from that tag, commit it on test and push test
 8. Gateway: vendor the document at that tag, run its tests, commit and push its main
 9. Gateway: gh workflow run docker-image-prod.yml --ref main; watch until the image is built

Blockers: none
Notes
 • Gateway: access unchanged (31 operations, same groups and costs); nothing else waiting on its main
 • Subset pinned to api-v1 21cee4452, first released in release_2026-11-30_18-40
 • Build: OK, 9 expected broken-anchor warnings
 • Also ships 2 commits already on origin/test from feature-lead-capture
 • Acceptance criteria 7/9 ticked
```

Options: **Go** / **Go, but don't watch** / **Cancel**. If there is a blocker, the first option becomes
**Override blockers and go**, and you name the blocker.

## Step 5: Execute

Run the actions in order. Stop at the first failure and report where the deploy got to: what is
pushed and what isn't.

- **Merge (T1, P1):**
  `git checkout test && git merge --ff-only origin/test && git merge --no-ff <branch> -m "Merge <branch> into test"`.
  If it conflicts, `git merge --abort` and stop.
- **Push:** `git push origin test`. If the push is rejected because the remote moved, fetch and check
  again. Don't force-push. Never push `main`.
- After the merge, **check out the branch the user started on** again.
- **Watch a Cloudflare build** of a pushed commit (`<sha>` = `git rev-parse origin/test`, or
  `origin/main` after the workflow). Run this in the background (`run_in_background: true`) and wait to
  be notified; don't poll by hand:
  ```bash
  until s=$(gh api repos/zooza-dev/api-docs/commits/<sha>/check-runs \
        --jq '.check_runs[] | select(.name=="Cloudflare Pages") | select(.status=="completed") | .conclusion') \
        && [ -n "$s" ]; do sleep 15; done; echo "$s"
  ```
  The check run appears within about 30 s of the push and finishes in 1–3 min. Anything other than
  `success` is a failure. Give up after 10 min and say so. The check run's `details_url` is the build
  log in the Cloudflare dashboard.
- **When `main` is a fast-forward of `test`** (the new `origin/main` equals `origin/test`, so both
  builds run on the same commit): Cloudflare keeps **one** `Cloudflare Pages` check run per commit, and
  it already holds the staging build's result. Never wait for a second check run; it never comes.
  The production build doesn't show up there, so watch the live site instead, in the background:
  ```bash
  # <url>: a page or file the range changes; <marker>: a string only the new version contains
  end=$((SECONDS+600))
  until curl -fsS "<url>" | grep -qF "<marker>"; do
    [ $SECONDS -gt $end ] && { echo "timeout"; exit 1; }; sleep 15; done; echo "live"
  ```
  When the document changed, compare its hash as in "Verify the site serves it" in the same loop. A
  timeout here means the site doesn't serve the new version yet: open the Cloudflare dashboard
  (`details_url` of the check run) and report, don't call the deploy failed or done.
- **Prod (P1, P2, P3):** dispatch only after the staging build of `origin/test` has succeeded.
  ```bash
  before=$(git rev-parse origin/main)
  gh workflow run deploy-production.yml --ref main
  sleep 5
  gh run list --workflow deploy-production.yml --branch main -L 1 --json databaseId,createdAt,status
  gh run watch <id> --exit-status --interval 5        # about 10 s
  git fetch origin -q && git rev-parse origin/main     # must differ from $before
  ```
  Check that `git merge-base --is-ancestor origin/test origin/main` now holds. Then watch the
  Cloudflare build of the new `origin/main`.
- **Verify the site serves it.** Compare the served document with the committed one:
  ```bash
  curl -fsS https://docs.zooza.online/zooza_api_v3.json | shasum -a 256          # prod
  git show origin/main:static/zooza_api_v3.json | shasum -a 256
  ```
  For staging use `https://test.api-docs-200.pages.dev/zooza_api_v3.json` and `origin/test`. Retry for
  up to a minute before calling it a mismatch, because the edge may still serve the old file. When the
  range doesn't touch the document, fetch one changed page instead and check for a string the range adds.
  With new changelog entries, check that the ids are in `https://docs.zooza.online/changelog.json` (the newest 100).
- **Tag (prod, when planned in 3d):** only after the Cloudflare build of `main` has succeeded.
  ```bash
  git checkout main && git merge --ff-only origin/main
  npm run api:tag                  # creates v3-doc-YYYY.MM.DD-N locally, never pushes
  git push origin <tag>
  git checkout <branch the user started on>
  ```
  If `api:tag` refuses, report its message and leave the tag out. The deploy itself is still done.
- **Changelog baseline (prod, after the tag is pushed):** from now on the build compares the document with this release.
  ```bash
  git checkout test && git merge --ff-only origin/test
  npm run changelog:baseline       # must name the tag that was just pushed
  ```
  Then add `release: <tag>` where it's missing: to every item of `changelog/omitted.yaml` whose difference is in this release
  (the check fails otherwise), and to every entry with `covers` whose id the command just added to `baseline/release.json`.
  ```bash
  npm run changelog:check -- --history     # its own call: read the result before going on
  git add changelog/baseline/zooza_api_v3.json changelog/baseline/release.json <each file you changed>
  git commit -m "Changelog baseline <tag>"
  git push origin test
  git checkout <branch the user started on>
  ```
  - It is committed on `test`, never on `main`, and reaches production with the next deploy. Until then nothing is missing:
    `main` has the old baseline together with the entries that cover the difference. Don't start another deploy for it.
  - The check fails → don't commit. `git restore --staged --worktree changelog/`, go back to the starting branch and report it. The
    deploy, the tag and the gateway steps don't depend on it.
- **Gateway (prod, when planned in 3d-2):** only after the tag is pushed. Check its tree is still a clean
  `main` equal to `origin/main` first.
  ```bash
  G=../zooza-api-gateway
  git show "<tag>:static/zooza_api_v3.json" > $G/docs/openapi/zooza_api_v3.json
  git show "origin/main:static/zooza_api_v3.json" | cmp - $G/docs/openapi/zooza_api_v3.json   # must print nothing
  git -C $G diff --quiet -- docs/openapi/zooza_api_v3.json && echo "already vendored"
  (cd $G && npm test)              # its own call: read the result before going on
  git -C $G add docs/openapi/zooza_api_v3.json
  git -C $G commit -m "Vendor api-docs <tag>"
  git -C $G push origin main
  ```
  - Take the file from the **tag**, never from the working tree. With the tag in a variable write `"${tag}:static/…"`:
    zsh reads `$tag:s…` as a substitution and `git show` then prints the tag's text instead of the file.
  - **Run the tests as a separate command and stop unless they pass.** Never chain them with the push, and never pipe
    them through `grep`, which hides the failure. On 2026-12-31 both mistakes together put a broken file in the image
    and `/v3` answered `503` in all regions for about two minutes.
  - "Already vendored" → make no commit. Build the image only if the gateway's `main` is ahead of its
    last release; otherwise say the gateway is up to date and stop there.
  - `npm test` fails → `git -C $G checkout -- docs/openapi/zooza_api_v3.json`, stop the gateway actions
    and show the failing tests. A document the gateway's own tests refuse would stop the pod at start.
  - Then build and watch, in the background:
    ```bash
    gh workflow run docker-image-prod.yml --ref main -R zooza-dev/zooza-api-gateway
    sleep 5
    gh run list -R zooza-dev/zooza-api-gateway --workflow docker-image-prod.yml --branch main -L 1 --json databaseId,headSha
    gh run watch <id> -R zooza-dev/zooza-api-gateway --exit-status --interval 15
    ```
    The run's `headSha` must equal the gateway's `origin/main`.
  - When the pods read the vendored document, verify after the rollout: the document at
    `https://api.zooza.app/v3/openapi.json` matches the tagged file apart from `servers`. Retry for a few minutes.
    When they don't read it yet, there is nothing to verify; say so.
  - A failure here never undoes the docs deploy. Report the gateway as not refreshed and why.
- **SDK update (prod, when the document changed):** only after all three regions serve the new document. Compare
  `info.x-zooza-revision` with the tag's; retry for up to 10 minutes, in the background:
  ```bash
  want=$(git show "<tag>:static/zooza_api_v3.json" | jq -re '.info["x-zooza-revision"]') || echo "no revision: stop"
  end=$((SECONDS+600))
  until [ "$(for h in api uk.api asia.api; do curl -fsS https://$h.zooza.app/v3/openapi.json | jq -r '.info["x-zooza-revision"]'; done | sort -u)" = "$want" ]; do
    [ $SECONDS -gt $end ] && { echo "timeout"; exit 1; }; sleep 15; done; echo "all regions on $want"
  gh workflow run update.yml --ref main -R zooza-platform/zooza-sdk-js
  ```
  It opens a pull request with the change list and a suggested version. It publishes nothing. If a region is
  behind, don't start it: say which one. The workflow also runs every morning.
- **SDK changelog entry (part of every SDK release):** one `sdk-js` entry per version, `changelog/<year>/<date>-sdk-js-<x-y-z>.yaml`. A version without changes gets none.
  Draft it as soon as the update pull request is open:
  1. Read the change list: `gh pr list -R zooza-platform/zooza-sdk-js --state all --json number,title,headRefName`, then
     `gh pr view <number> -R zooza-platform/zooza-sdk-js --json body --jq .body`. Add what was changed by hand since the last
     release (`git log` between the version tags). A release without an update pull request has only that.
  2. Write **one** entry, with `2026-12-31-sdk-js-0-2-0.yaml` as the model: `product: sdk-js`, no `api_version`, no
     `covers`, `release: '@zooza/api <x.y.z>'`. "Can break code" in the list → `impact: breaking` with an `action`. Say
     what someone who updates the package notices; the API's own entries already describe the API. Keep `draft: true`.
  3. Commit it on its own branch from `test`, `feature-sdk-js-<x-y-z>`, and don't merge it yet: a draft fails the build.
  4. When the version is public on npm (the SDK's Release workflow, then a maintainer's approval), set the id, `announced` and
     `effective` to that day, delete `draft: true`, run `npm run changelog:check`, and deploy the branch. That deploy changes no
     document, so it needs no tag and no gateway step.

## Step 6: Report

When the build finishes:
- On success: what is live and where (the URL), the commit, the Cloudflare build link, the number of changelog entries
  published, and the `v3-doc-*` tag and the refreshed baseline if there are any. For the gateway: the vendoring commit, the run URL, the new
  `release_*` tag, and that Flux rolls the pods a few minutes later — or that it was not touched because
  the document did not change. Then **list the notes again** that still need a hand: a gateway step that
  was skipped or failed, the SDK's update pull request to review, its changelog entry to finish after the SDK release, an api-v1 commit that isn't released yet, examples waiting to be re-recorded.
- On failure: which step failed. For the workflow, `gh run view <id> --log-failed | tail -40`. For a
  Cloudflare build, the check run's `details_url` and its `output.summary`
  (`gh api repos/zooza-dev/api-docs/commits/<sha>/check-runs`). Say what has already been merged or
  pushed. Don't retry without asking.
- A failed Cloudflare build of `main` leaves the previous production version live. Say that.

Keep the report short: what shipped, where, and what the user still has to do by hand.
