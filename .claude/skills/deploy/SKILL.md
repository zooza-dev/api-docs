---
name: deploy
description: "Deploy api-docs to staging (test) or production. Use when the user runs /deploy test or /deploy prod, or asks to deploy, ship, release or publish the docs to test/staging/prod. Works out what the deploy means from the current branch (merge feature into test, push test, dispatch the production workflow), gathers pre-flight notes (build, pinned api-v1 commit not yet released, access changes, spec promotion), shows the action plan for one confirmation, then runs it and watches the Cloudflare Pages build until the site serves the new version."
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
  `static/zooza_api_v3.json`, `api/llm/tools.yaml`, `src/` and the config are touched. One line each.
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
2. `npm run build`: the wording check, the tool catalogue check, `llms-full.txt` and the Docusaurus build.

Any failure is a **blocker**; show the failing lines. Docusaurus warnings about broken anchors into
`/api/reference#…` are expected, because the reference builds its anchors in the browser. Count them in
one line and don't list them.

For P3 the code is already on `origin/test` and Cloudflare has built it: instead of building, read that
commit's `Cloudflare Pages` check run (Step 5, "Watch"). A failed or missing check run is a **blocker**.

`dist/` is gitignored; leave it.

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
  `v3-doc-*` tag" to the plan in Step 4, unless the args say `no tag`.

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

Show the plan with **one** `AskUserQuestion` call: the numbered actions exactly as they will run, then
the blockers and notes. Fold the spec decision (3e) into the same call as its own question, so the
user answers everything at once. Example:

```
/deploy prod from feature-v3-developer-docs  (range: origin/main..feature-v3-developer-docs, 4 commits)

Actions
 1. Commit spec promotion DOC-20261122-001 → implemented (changelog: include)
 2. Merge feature-v3-developer-docs into test (no conflicts)
 3. Push test; wait for the Cloudflare staging build (~2 min)
 4. gh workflow run deploy-production.yml --ref main; watch the run, then the Cloudflare build of main
 5. Check https://docs.zooza.online serves the new document
 6. Cut and push tag v3-doc-2026.11.30-1 from main

Blockers: none
Notes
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
- **Tag (prod, when planned in 3d):** only after the Cloudflare build of `main` has succeeded.
  ```bash
  git checkout main && git merge --ff-only origin/main
  npm run api:tag                  # creates v3-doc-YYYY.MM.DD-N locally, never pushes
  git push origin <tag>
  git checkout <branch the user started on>
  ```
  If `api:tag` refuses, report its message and leave the tag out. The deploy itself is still done.

## Step 6: Report

When the build finishes:
- On success: what is live and where (the URL), the commit, the Cloudflare build link, and the
  `v3-doc-*` tag if one was pushed. Then **list the notes again** that still need a hand: the gateway
  vendoring the new tag, an api-v1 commit that isn't released yet (staging), examples waiting to be
  re-recorded.
- On failure: which step failed. For the workflow, `gh run view <id> --log-failed | tail -40`. For a
  Cloudflare build, the check run's `details_url` and its `output.summary`
  (`gh api repos/zooza-dev/api-docs/commits/<sha>/check-runs`). Say what has already been merged or
  pushed. Don't retry without asking.
- A failed Cloudflare build of `main` leaves the previous production version live. Say that.

Keep the report short: what shipped, where, and what the user still has to do by hand.
