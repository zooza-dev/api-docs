/**
 * The partner changelog's records (spec DOC-20261231-002): one file per change, changelog/<year>/<id>.yaml.
 *   - loadChangelog   reads and validates the records and changelog/omitted.yaml
 *   - checkChangelog  also finds differences between the last released document and the current one that no record
 *                     covers, and published ids that are gone
 *   - checkHistory    the same for every released document, each against the one before it
 *   - forPublishing   the record as partners may see it. Everything published must go through it.
 *
 * Also in changelog/:
 *   omitted.yaml   differences left out on purpose: a list of { difference, reason, release? }
 *   baseline/      the last released document, and what was published with it (npm run changelog:baseline)
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { compareApiDocs, operationIds } = require('./compare-api-doc');

const BASELINE_DOC = 'zooza_api_v3.json';
const BASELINE_RELEASE = 'release.json';

const ID = /^(\d{4})-\d{2}-\d{2}(-[a-z0-9]+)+$/;
const DOC_TAG = /^v3-doc-(\d{4})\.(\d{2})\.(\d{2})-(\d+)$/;
const SDK_RELEASE = /^@zooza\/api \d+\.\d+\.\d+$/;
const PAGE = /^(\/[a-z0-9-]+)+(#[a-z0-9-]+)?$/;
const IMPACTS = ['breaking', 'major', 'minor'];
const TYPES = ['added', 'changed', 'deprecated', 'removed', 'fixed'];
const PRODUCTS = ['api', 'sdk-js', 'widgets', 'mcp', 'webhooks', 'console'];
const API_VERSIONS = ['v3', 'v4'];
const AUDIENCES = ['server', 'staff', 'customer', 'public'];
const STAGES = ['edge', 'stable'];
const VERSIONED = ['api', 'webhooks'];

// What a partner can filter by.
const VALUES = { impact: IMPACTS, product: PRODUCTS, api_version: API_VERSIONS, audience: AUDIENCES, stage: STAGES };

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const text = (v) => (isText(v) ? undefined : 'must be a text');
const line = (v) => (isText(v) && !v.trim().includes('\n') ? undefined : 'must be a text on one line');
const oneOf = (list) => (v) => (list.includes(v) ? undefined : `must be one of ${list.join(', ')}, not ${JSON.stringify(v)}`);
const date = (v) => (isDate(v) ? undefined : `must be a date (YYYY-MM-DD), not ${JSON.stringify(v)}`);
const listOf = (check) => (v) => {
  if (!Array.isArray(v) || !v.length) return 'must be a list with at least one value';
  const wrong = v.map(check).find(Boolean);
  if (wrong) return `has a wrong value: it ${wrong}`;
  const twice = v.find((x, i) => v.indexOf(x) !== i);
  return twice === undefined ? undefined : `has ${JSON.stringify(twice)} twice`;
};

// Every key a record may have. Only the ones marked `public` are ever published.
const FIELDS = {
  id: { public: true, required: true, check: (v) => (typeof v === 'string' && ID.test(v) && isDate(v.slice(0, 10)) ? undefined : 'must be a date and a short name, such as 2026-12-31-invoice-data') },
  title: { public: true, required: true, check: line },
  impact: { public: true, required: true, check: oneOf(IMPACTS) },
  type: { public: true, required: true, check: oneOf(TYPES) },
  product: { public: true, required: true, check: oneOf(PRODUCTS) },
  api_version: { public: true, check: oneOf(API_VERSIONS) },
  audience: { public: true, required: true, check: listOf(oneOf(AUDIENCES)) },
  stage: { public: true, required: true, check: oneOf(STAGES) },
  announced: { public: true, required: true, check: date },
  // Must be there, so that nobody forgets it, but may be empty: no date yet.
  effective: { public: true, required: true, check: (v) => (v === null ? undefined : date(v)) },
  operations: { public: true, check: listOf(line) },
  release: { public: true, check: line },
  summary: { public: true, required: true, check: text },
  action: { public: true, check: text },
  // A page of this site with more about the change, such as its instructions on /api/changes.
  details: { public: true, check: (v) => (typeof v === 'string' && PAGE.test(v) ? undefined : 'must be a page of this site, such as /api/changes#invoice-data') },
  covers: { check: listOf(line) },
  internal: { check: text },
  // Set by changelog:draft. Any value is refused, so a draft can't be released.
  draft: { check: () => 'is still there: finish the wording, then delete that line' },
};

function isDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Orders document tags by date and number; undefined when one isn't a document tag. */
function compareTags(a, b) {
  const [x, y] = [a, b].map((t) => (DOC_TAG.exec(t || '') || []).slice(1).map(Number));
  if (!x.length || !y.length) return undefined;
  const i = x.findIndex((n, at) => n !== y[at]);
  return i < 0 ? 0 : x[i] - y[i];
}

/** What's wrong with one record, without its file's name. `known` is a set of operation ids, if they're to be checked. */
function entryProblems(entry, known) {
  if (!isObject(entry)) return ['must be a record with keys such as id and title'];
  const problems = [];
  for (const k of Object.keys(entry)) if (!Object.hasOwn(FIELDS, k)) problems.push(`unknown key "${k}"`);
  for (const [k, field] of Object.entries(FIELDS)) {
    if (!Object.hasOwn(entry, k)) {
      if (field.required) problems.push(`${k} is missing`);
      continue;
    }
    const wrong = field.check(entry[k]);
    if (wrong) problems.push(`${k} ${wrong}`);
  }
  if (entry.impact === 'breaking' && !Object.hasOwn(entry, 'action')) problems.push('a breaking change needs an action: what must a partner do?');
  if (PRODUCTS.includes(entry.product)) {
    if (VERSIONED.includes(entry.product) !== Object.hasOwn(entry, 'api_version')) {
      problems.push(`api_version ${VERSIONED.includes(entry.product) ? 'is missing' : `is only for ${VERSIONED.join(' and ')}`}`);
    }
    if (entry.product === 'api' && isText(entry.release) && !DOC_TAG.test(entry.release)) problems.push('release must be a document tag, such as v3-doc-2026.12.31-2');
    if (entry.product === 'sdk-js' && isText(entry.release) && !SDK_RELEASE.test(entry.release)) problems.push('release must be a version, such as "@zooza/api 0.2.0"');
    if (entry.product !== 'api' && Object.hasOwn(entry, 'covers')) problems.push('covers is only for product api: it names differences between API documents');
  }
  // An operation that is gone may be named by its `removed` record, and by records written while it existed.
  if (known && entry.type !== 'removed' && Array.isArray(entry.operations)) {
    for (const id of entry.operations) if (isText(id) && !known.has(id)) problems.push(`unknown operation "${id}"`);
  }
  return problems;
}

function readYaml(file, name, errors) {
  try {
    // CORE_SCHEMA: a date stays the text that was written.
    return yaml.load(fs.readFileSync(file, 'utf8'), { schema: yaml.CORE_SCHEMA });
  } catch (e) {
    errors.push(`${name}: not valid YAML: ${e.message.split('\n')[0]}`);
    return undefined;
  }
}

/** Reads changelog/. Returns { entries: [{ file, entry }], omitted, errors }; `file` is the name used in messages. */
function loadChangelog(dir, { operations } = {}) {
  const errors = [];
  const entries = [];
  const byId = new Map();
  const known = operations && new Set(operations);
  const list = (d) => fs.readdirSync(d, { withFileTypes: true }).filter((e) => !e.name.startsWith('.')).sort((a, b) => (a.name < b.name ? -1 : 1));

  for (const year of fs.existsSync(dir) ? list(dir) : []) {
    if (['baseline', 'omitted.yaml'].includes(year.name)) continue;
    if (!year.isDirectory() || !/^\d{4}$/.test(year.name)) {
      errors.push(`changelog/${year.name}: unexpected. Records go in changelog/<year>/<id>.yaml`);
      continue;
    }
    for (const f of list(path.join(dir, year.name))) {
      const file = `changelog/${year.name}/${f.name}`;
      if (!f.isFile() || !f.name.endsWith('.yaml')) {
        errors.push(`${file}: unexpected. Records go in changelog/<year>/<id>.yaml`);
        continue;
      }
      const before = errors.length;
      const entry = readYaml(path.join(dir, year.name, f.name), file, errors);
      if (errors.length > before) continue;
      errors.push(...entryProblems(entry, known).map((p) => `${file}: ${p}`));
      if (!isObject(entry) || !isText(entry.id)) continue;
      if (f.name !== `${entry.id}.yaml`) errors.push(`${file}: the file name differs from the id "${entry.id}"`);
      if (ID.test(entry.id) && !entry.id.startsWith(`${year.name}-`)) errors.push(`${file}: the id belongs in changelog/${entry.id.slice(0, 4)}/`);
      if (byId.has(entry.id)) errors.push(`${file}: the id "${entry.id}" is already used by ${byId.get(entry.id)}`);
      else byId.set(entry.id, file);
      entries.push({ file, entry });
    }
  }
  return { entries, omitted: loadOmitted(path.join(dir, 'omitted.yaml'), errors), errors };
}

function loadOmitted(file, errors) {
  const name = 'changelog/omitted.yaml';
  if (!fs.existsSync(file)) return [];
  const list = readYaml(file, name, errors) ?? [];
  if (!Array.isArray(list)) {
    errors.push(`${name}: must be a list`);
    return [];
  }
  const keys = { difference: line, reason: text, release: (v) => (DOC_TAG.test(v) ? undefined : 'must be a document tag') };
  return list.filter((o, i) => {
    const where = `${name}: item ${i + 1}`;
    if (!isObject(o)) {
      errors.push(`${where} must have a difference and a reason`);
      return false;
    }
    const problems = Object.keys(o).filter((k) => !Object.hasOwn(keys, k)).map((k) => `has an unknown key "${k}"`);
    for (const [k, check] of Object.entries(keys)) {
      if (k === 'release' && !Object.hasOwn(o, k)) continue;
      const wrong = check(o[k]);
      if (wrong) problems.push(`${k} ${wrong}`);
    }
    errors.push(...problems.map((p) => `${where} ${p}`));
    return !problems.length;
  });
}

/** What's wrong with a record's `details`: the page or its heading isn't in docs/. */
function detailsProblem(link, docs) {
  const [page, anchor] = link.split('#');
  const file = [`${page}.md`, `${page}.mdx`, `${page}/index.md`].map((f) => path.join(docs, f)).find((f) => fs.existsSync(f));
  if (!file) return `details: there is no page ${page}`;
  if (anchor && !fs.readFileSync(file, 'utf8').includes(`{#${anchor}}`)) return `details: ${page} has no heading {#${anchor}}`;
  return undefined;
}

/** The record as partners may see it: known public keys only, so `internal`, `covers` and anything new stay out. */
function forPublishing(entry) {
  return Object.fromEntries(Object.entries(FIELDS).filter(([k, f]) => f.public && entry[k] !== undefined).map(([k]) => [k, entry[k]]));
}

function readBaseline(dir) {
  const at = (name) => path.join(dir, 'baseline', name);
  const doc = JSON.parse(fs.readFileSync(at(BASELINE_DOC), 'utf8'));
  const release = JSON.parse(fs.readFileSync(at(BASELINE_RELEASE), 'utf8'));
  if (!DOC_TAG.test(release.release) || !Array.isArray(release.entries) || !Array.isArray(release.operations)) {
    throw new Error(`${BASELINE_RELEASE} needs release, entries and operations`);
  }
  return { doc, ...release };
}

/**
 * Checks the whole changelog against the current document. Returns { errors, entries, omitted, differences, missing };
 * `missing` has the differences nothing explains. With `docs`, the folder of the pages, links to them are checked too.
 *
 * Only what's new since the baseline can explain a difference. A record or an omission of an earlier release has
 * explained its own, and the same difference can come back later.
 */
function checkChangelog(dir, doc, { docs } = {}) {
  let baseline;
  try {
    baseline = readBaseline(dir);
  } catch (e) {
    return { errors: [`changelog/baseline: can't be read (${e.message}). Restore it, or run npm run changelog:baseline`], entries: [], omitted: [], differences: [], missing: [] };
  }
  const { entries, omitted, errors } = loadChangelog(dir, { operations: [...baseline.operations, ...operationIds(baseline.doc), ...operationIds(doc)] });

  for (const { file, entry } of docs ? entries : []) {
    const wrong = typeof entry.details === 'string' && PAGE.test(entry.details) && detailsProblem(entry.details, docs);
    if (wrong) errors.push(`${file}: ${wrong}`);
  }

  const ids = new Set(entries.map(({ entry }) => entry.id));
  for (const id of baseline.entries) {
    if (!ids.has(id)) errors.push(`changelog/${id.slice(0, 4)}/${id}.yaml: this id was published with ${baseline.release} and must stay. It can't be removed or renamed.`);
  }

  const differences = compareApiDocs(baseline.doc, doc);
  const open = new Set(differences.map((d) => d.key));
  const explained = new Set();
  const released = (release) => compareTags(release, baseline.release) <= 0;
  const explain = (file, key) => {
    explained.add(key);
    if (!open.has(key)) errors.push(`${file}: "${key}" isn't a difference between ${baseline.release} and static/zooza_api_v3.json. A typo, or it was released: then add its release.`);
  };
  for (const { file, entry } of entries) {
    if (baseline.entries.includes(entry.id) || released(entry.release) || !Array.isArray(entry.covers)) continue;
    for (const key of entry.covers) explain(file, key);
  }
  for (const o of omitted) if (!released(o.release)) explain('changelog/omitted.yaml', o.difference);

  const missing = differences.filter((d) => !explained.has(d.key));
  for (const d of missing) errors.push(`not in the changelog: ${d.key}${d.breaking ? ' (breaking)' : ''}: ${d.text}`);
  return { errors, entries, omitted, differences, missing };
}

/**
 * Checks every released document against the one before it. Returns { errors, differences }, the number of them.
 *
 *   releases   [{ tag, doc, records }], oldest first; `records` are the ids in the repo at that tag
 *
 * A record belongs to the release it names, or else to the first one that has it. In none yet: checkChangelog's job.
 */
function checkHistory({ entries, omitted }, releases) {
  const errors = [];
  const explained = new Map(releases.map(({ tag }) => [tag, []]));
  const explain = (file, release, keys) => {
    if (!release) return;
    if (!explained.has(release)) errors.push(`${file}: there is no release ${release}`);
    else explained.get(release).push(...keys.map((key) => ({ file, key })));
  };
  for (const { file, entry } of entries) {
    if (entry.product !== 'api') continue;
    const first = releases.find((r) => (r.records || []).includes(entry.id));
    explain(file, entry.release || (first && first.tag), Array.isArray(entry.covers) ? entry.covers : []);
  }
  for (const o of omitted) explain('changelog/omitted.yaml', o.release, [o.difference]);

  let differences = 0;
  releases.forEach(({ tag, doc }, i) => {
    const found = i ? compareApiDocs(releases[i - 1].doc, doc) : [];
    const keys = new Set(found.map((d) => d.key));
    const named = new Set(explained.get(tag).map(({ key }) => key));
    differences += found.length;
    for (const { file, key } of explained.get(tag)) {
      if (!keys.has(key)) errors.push(`${file}: "${key}" isn't a difference of ${tag}${i ? ` from ${releases[i - 1].tag}` : ', the first release'}`);
    }
    for (const d of found) if (!named.has(d.key)) errors.push(`${tag}: not in the changelog: ${d.key}${d.breaking ? ' (breaking)' : ''}: ${d.text}`);
  });
  return { errors, differences };
}

module.exports = { loadChangelog, checkChangelog, checkHistory, entryProblems, forPublishing, readBaseline, compareTags, DOC_TAG, VALUES, TYPES, BASELINE_DOC, BASELINE_RELEASE };
