#!/usr/bin/env node
/**
 * Fails the build when code uses the old name for a make-up session.
 *
 * Zooza code has one word for it: `replacement` (handoff api-v1-to-api-docs-20261215-001, spec API-20261215-001).
 * `make_up`, `makeup`, `makeUp` and their case variants are aliases: fine in prose, comments and descriptions,
 * never in code (identifiers, wire values, keys, ids, CSS classes). Two meanings share the one word: a
 * replacement seat and a replacement session. The rest of the name tells them apart, never a new word.
 *
 * Checked:
 *  - JS sources (scripts/, src/, sidebars.js, docusaurus.config.js), comments stripped
 *  - CSS (src/css/), comments stripped; here `make-up` counts too, as a class name
 *  - api/llm/tools.yaml keys and ids (the `purpose` prose is skipped)
 *  - our JSON inputs (openapi/*.json) and the generated /v3 document: keys and values, except prose
 *    fields (description, summary, title)
 *  - changelog records, only what is published: code spans in the texts, every other value as a whole
 *  - Markdown pages: code spans and code blocks only (that's where wire values appear)
 *
 * Not checked: the public page slug `make-up-sessions` (a URL that stays, spec Open Question 1), prose.
 *
 * Usage: node scripts/check-terminology.js   (exit 1 on any finding)
 */

const fs = require('fs');
const path = require('path');
const { loadChangelog, forPublishing } = require('./lib/changelog');

const ROOT = path.resolve(__dirname, '..');
const SELF = path.relative(ROOT, __filename);

// make_up, make_ups, makeup, makeups, makeUp, MakeUp, MAKE_UP, MAKEUP, Make_Up …, not inside a longer word.
const OLD = /(?<![A-Za-z])make_?ups?(?![a-z])/i;
const OLD_HYPHEN = /(?<![A-Za-z])make-ups?(?![a-z])/i;
const PROSE_KEYS = new Set(['description', 'summary', 'title']);

function walk(dir, re) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p, re));
    else if (re.test(entry.name)) out.push(p);
  }
  return out;
}

const codeSpans = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const rel = (abs) => path.relative(ROOT, abs);
const findings = [];

function scanLines(file, text, re) {
  text.split('\n').forEach((line, i) => {
    const m = line.match(re);
    if (m) findings.push(`${file}:${i + 1}: "${m[0]}" in: ${line.trim().slice(0, 120)}`);
  });
}

// Blank comments out but keep line numbers.
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

function scanJson(file, value, at) {
  if (Array.isArray(value)) return value.forEach((v, i) => scanJson(file, v, `${at}[${i}]`));
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (OLD.test(k)) findings.push(`${file}: key "${k}" at ${at || '/'}`);
      if (PROSE_KEYS.has(k) && typeof v === 'string') continue;
      scanJson(file, v, `${at}/${k}`);
    }
    return;
  }
  if (typeof value === 'string' && OLD.test(value)) findings.push(`${file}: value "${value.slice(0, 120)}" at ${at}`);
}

// JS
const jsFiles = [
  ...walk(path.join(ROOT, 'scripts'), /\.(c|m)?js$/),
  ...walk(path.join(ROOT, 'src'), /\.(c|m)?jsx?$/),
  path.join(ROOT, 'sidebars.js'),
  path.join(ROOT, 'docusaurus.config.js'),
].filter((f) => rel(f) !== SELF && fs.existsSync(f));
for (const f of jsFiles) scanLines(rel(f), stripComments(fs.readFileSync(f, 'utf8')), OLD);

// CSS
const cssFiles = walk(path.join(ROOT, 'src'), /\.css$/);
for (const f of cssFiles) {
  const text = stripComments(fs.readFileSync(f, 'utf8'));
  scanLines(rel(f), text, OLD);
  scanLines(rel(f), text, OLD_HYPHEN);
}

// Tool catalogue: everything but the purpose prose
const toolsFile = path.join(ROOT, 'api/llm/tools.yaml');
if (fs.existsSync(toolsFile)) {
  const text = fs
    .readFileSync(toolsFile, 'utf8')
    .split('\n')
    .map((l) => (/^\s*(#|purpose:)/.test(l) ? '' : l.replace(/\s#.*$/, '')))
    .join('\n');
  scanLines(rel(toolsFile), text, OLD);
}

// JSON: our inputs, the vendored examples, the generated document
const jsonFiles = [...walk(path.join(ROOT, 'openapi'), /\.json$/), path.join(ROOT, 'static/zooza_api_v3.json')].filter(
  (f) => fs.existsSync(f),
);
for (const f of jsonFiles) scanJson(rel(f), JSON.parse(fs.readFileSync(f, 'utf8')), '');

// Markdown: code only
const mdFiles = [...walk(path.join(ROOT, 'docs'), /\.mdx?$/), path.join(ROOT, 'static/llms.txt'), path.join(ROOT, 'static/agent-setup.md')]
  .filter((f) => fs.existsSync(f))
  // The change notice names the old value on purpose: it's what partners have to search their code for.
  .filter((f) => rel(f) !== 'docs/api/changes.md' && rel(f) !== 'static/llms.txt');
for (const f of mdFiles) {
  const text = fs.readFileSync(f, 'utf8');
  let inFence = false;
  text.split('\n').forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return;
    }
    const code = inFence ? [line] : codeSpans(line);
    for (const c of code) {
      const m = c.match(OLD);
      if (m) findings.push(`${rel(f)}:${i + 1}: "${m[0]}" in code: ${c.slice(0, 120)}`);
    }
  });
}

// Changelog. The record of the rename names the old value on purpose, as the change notice does.
const records = loadChangelog(path.join(ROOT, 'changelog')).entries.filter(({ entry }) => entry.id !== '2026-12-15-attendance-type-replacement');
for (const { file, entry } of records) {
  for (const [k, v] of Object.entries(forPublishing(entry))) {
    const code = ['title', 'summary', 'action'].includes(k) ? codeSpans(String(v)) : [v].flat().map(String);
    for (const c of code) {
      const m = c.match(OLD);
      if (m) findings.push(`${file}: "${m[0]}" in ${k}: ${c.slice(0, 120)}`);
    }
  }
}

if (findings.length) {
  console.error(
    `[check-terminology] ${findings.length} use(s) of the old name for a make-up session in code. ` +
      `Use "replacement" (prose may still say "make-up"):\n  ` + findings.join('\n  '),
  );
  process.exit(1);
}
console.log(`[check-terminology] OK (${jsFiles.length + cssFiles.length + jsonFiles.length + mdFiles.length + records.length + 1} files)`);
