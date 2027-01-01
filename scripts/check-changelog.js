#!/usr/bin/env node
/**
 * Fails the build when the partner changelog is wrong or incomplete (spec DOC-20261231-002):
 *  - a record in changelog/<year>/ has an unknown key or value, or misses something (rules: scripts/lib/changelog.js)
 *  - static/zooza_api_v3.json differs from the last released document in a way that no record names in `covers:`
 *    and changelog/omitted.yaml doesn't list with a reason
 *  - a record published with the last release was removed or renamed
 *
 * The last release is read from changelog/baseline/, so this needs no git tags and no network.
 *
 * Usage: node scripts/check-changelog.js   (exit 1 on any finding)
 */

const fs = require('fs');
const path = require('path');
const { checkChangelog } = require('./lib/changelog');

const ROOT = path.resolve(__dirname, '..');
const doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'static/zooza_api_v3.json'), 'utf8'));
const { errors, entries, differences } = checkChangelog(path.join(ROOT, 'changelog'), doc);

if (errors.length) {
  console.error(
    `[check-changelog] ${errors.length} problem(s). A difference belongs in the \`covers:\` of a record, or in ` +
      `changelog/omitted.yaml with a reason:\n  ` + errors.join('\n  '),
  );
  process.exit(1);
}
console.log(`[check-changelog] OK (${entries.length} records, ${differences.length} differences since the last release)`);
