#!/usr/bin/env node
/**
 * Writes draft changelog records, changelog/<year>/<id>.yaml, for the differences between the last released document
 * (changelog/baseline/) and static/zooza_api_v3.json that no record covers yet (spec DOC-20261231-002).
 *
 * The drafts are grouped by subject, with `covers` filled in. npm run changelog:check refuses them until someone has
 * written the texts and deleted `draft: true`. A file that exists is never changed, so this can be run again.
 *
 * Usage: node scripts/draft-changelog.js
 */

const fs = require('fs');
const path = require('path');
const { checkChangelog, readBaseline } = require('./lib/changelog');
const { draftRecords } = require('./lib/changelog-draft');

const ROOT = path.resolve(__dirname, '..');
const CHANGELOG = path.join(ROOT, 'changelog');
const fileOf = (id) => path.join(CHANGELOG, id.slice(0, 4), `${id}.yaml`);

let baseline;
try {
  baseline = readBaseline(CHANGELOG);
} catch (e) {
  console.error(`[draft-changelog] changelog/baseline can't be read (${e.message}). Restore it, or run npm run changelog:baseline`);
  process.exit(1);
}
const doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'static/zooza_api_v3.json'), 'utf8'));
const { missing } = checkChangelog(CHANGELOG, doc);
const now = new Date();
const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const drafts = draftRecords(missing, [baseline.doc, doc], { date, taken: (id) => baseline.entries.includes(id) || fs.existsSync(fileOf(id)) });

for (const { id, text } of drafts) {
  fs.mkdirSync(path.dirname(fileOf(id)), { recursive: true });
  fs.writeFileSync(fileOf(id), text, { flag: 'wx' });
  console.log(`  ${path.relative(ROOT, fileOf(id))}`);
}
console.log(
  drafts.length
    ? `[draft-changelog] ${drafts.length} draft(s) for ${missing.length} difference(s) since ${baseline.release}. Finish the wording, then run npm run changelog:check`
    : `[draft-changelog] nothing to draft: every difference since ${baseline.release} is recorded`,
);
