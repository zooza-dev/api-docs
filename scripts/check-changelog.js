#!/usr/bin/env node
/**
 * Fails the build when the partner changelog is wrong or incomplete (spec DOC-20261231-002):
 *  - a record in changelog/<year>/ has an unknown key or value, or misses something (rules: scripts/lib/changelog.js)
 *  - static/zooza_api_v3.json differs from the last released document in a way that no record names in `covers:`
 *    and changelog/omitted.yaml doesn't list with a reason
 *  - a record published with the last release was removed or renamed
 *  - a record's `details` names a page or a heading that isn't in docs/, or the record is still a draft
 *
 * The last release is read from changelog/baseline/, so this needs no git tags and no network.
 *
 * With --history it also compares every v3-doc tag with the one before it. That needs the tags, so it isn't part of
 * the build; git fetch --tags gets them.
 *
 * Usage: node scripts/check-changelog.js [--history]   (exit 1 on any finding)
 */

const fs = require('fs');
const path = require('path');
const { checkChangelog, checkHistory } = require('./lib/changelog');
const { documentTags, documentAt, recordsAt } = require('./lib/released-docs');

const ROOT = path.resolve(__dirname, '..');
const doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'static/zooza_api_v3.json'), 'utf8'));
const changelog = checkChangelog(path.join(ROOT, 'changelog'), doc, { docs: path.join(ROOT, 'docs') });
const errors = [...changelog.errors];
let summary = `${changelog.entries.length} records, ${changelog.differences.length} differences since the last release`;

if (process.argv.includes('--history')) {
  const tags = documentTags();
  if (tags.length < 2) errors.push('--history needs the v3-doc tags; run git fetch --tags');
  else {
    const history = checkHistory(changelog, tags.map((tag) => ({ tag, doc: JSON.parse(documentAt(tag)), records: recordsAt(tag) })));
    errors.push(...history.errors);
    summary += `, ${history.differences} between ${tags.length} releases from ${tags[0]} to ${tags.at(-1)}`;
  }
}

if (errors.length) {
  console.error(
    `[check-changelog] ${errors.length} problem(s). A difference belongs in the \`covers:\` of a record (npm run ` +
      `changelog:draft writes one), or in changelog/omitted.yaml with a reason:\n  ` + errors.join('\n  '),
  );
  process.exit(1);
}
console.log(`[check-changelog] OK (${summary})`);
