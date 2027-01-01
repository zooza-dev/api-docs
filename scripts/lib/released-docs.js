/** The released /v3 documents in git: one per v3-doc tag. Reads local tags only; git fetch --tags gets the others. */

const path = require('path');
const { execFileSync } = require('child_process');
const { compareTags, DOC_TAG } = require('./changelog');

const ROOT = path.resolve(__dirname, '../..');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }).toString();

/** Every document tag, oldest first. */
const documentTags = () => git('tag', '--list', 'v3-doc-*').split('\n').filter((t) => DOC_TAG.test(t)).sort(compareTags);

/** The document at a tag, as the text of the file. */
const documentAt = (tag) => git('show', `${tag}:static/zooza_api_v3.json`);

/** The ids of the changelog records in the repo at a tag. */
const recordsAt = (tag) =>
  git('ls-tree', '-r', '--name-only', tag, '--', 'changelog/')
    .split('\n')
    .map((f) => /^changelog\/\d{4}\/(.+)\.yaml$/.exec(f))
    .filter(Boolean)
    .map((m) => m[1]);

module.exports = { documentTags, documentAt, recordsAt };
