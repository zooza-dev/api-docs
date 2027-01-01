#!/usr/bin/env node
/**
 * Refreshes changelog/baseline/ from the newest v3-doc tag (spec DOC-20261231-002). Run it after a tag is cut, and
 * commit the result.
 *
 *   zooza_api_v3.json  the document at that tag
 *   release.json       release: the tag; entries: every changelog id published so far; operations: every operation
 *                      id any released document had
 *
 * Ids are only ever added: a published one is permanent. Reads the local tags; run git fetch --tags first if a tag
 * was cut elsewhere.
 *
 * Usage: node scripts/changelog-baseline.js
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { readBaseline, compareTags, DOC_TAG, BASELINE_DOC, BASELINE_RELEASE } = require('./lib/changelog');
const { operationIds } = require('./lib/compare-api-doc');

const ROOT = path.resolve(__dirname, '..');
const CHANGELOG = path.join(ROOT, 'changelog');
const DIR = path.join(CHANGELOG, 'baseline');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }).toString();
const documentAt = (tag) => git('show', `${tag}:static/zooza_api_v3.json`);

function fail(message) {
  console.error(`[changelog-baseline] ${message}`);
  process.exit(1);
}

const tags = git('tag', '--list', 'v3-doc-*').split('\n').filter((t) => DOC_TAG.test(t)).sort(compareTags);
if (!tags.length) fail('no v3-doc tag here; run git fetch --tags');
const tag = tags.at(-1);

// A baseline that can't be read must not be replaced silently: its ids would be lost.
const old = fs.existsSync(path.join(DIR, BASELINE_RELEASE)) ? readBaseline(CHANGELOG) : { entries: [], operations: [] };
if (old.release && compareTags(tag, old.release) < 0) fail(`the newest tag here is ${tag}, older than the baseline (${old.release}); run git fetch --tags`);

const published = git('ls-tree', '-r', '--name-only', tag, '--', 'changelog/')
  .split('\n')
  .map((f) => /^changelog\/\d{4}\/(.+)\.yaml$/.exec(f))
  .filter(Boolean)
  .map((m) => m[1]);
const sorted = (...lists) => [...new Set(lists.flat())].sort();
const release = {
  release: tag,
  entries: sorted(old.entries, published),
  operations: sorted(old.operations, ...tags.map((t) => operationIds(JSON.parse(documentAt(t))))),
};

fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(path.join(DIR, BASELINE_DOC), documentAt(tag));
fs.writeFileSync(path.join(DIR, BASELINE_RELEASE), `${JSON.stringify(release, null, 2)}\n`);
console.log(`[changelog-baseline] ${tag}: ${release.entries.length} published ids, ${release.operations.length} operations`);
