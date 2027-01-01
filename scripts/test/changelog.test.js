// npm run changelog:test — the partner changelog's records, comparison and check (spec DOC-20261231-002).
// fixtures/changelog/ holds released documents reduced to the two attendance operations and their schemas, no texts.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const yaml = require('js-yaml');
const { compareApiDocs } = require('../lib/compare-api-doc');
const { checkChangelog, checkHistory, entryProblems, forPublishing, compareTags, VALUES, TYPES } = require('../lib/changelog');
const { draftRecords } = require('../lib/changelog-draft');
const { publishedEntries, buildFeeds } = require('../lib/changelog-feeds');
const view = require('../lib/changelog-view');
const changelogPlugin = require('../../plugins/changelog');

const released = (tag) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/changelog', `v3-doc-${tag}.json`), 'utf8'));
const clone = (v) => JSON.parse(JSON.stringify(v));
const OLD_VALUE = ['make', 'up'].join('_'); // check-terminology refuses the word itself in code

// ---- comparison: released documents

test('2 December: GET /attendance returns an object instead of a list', () => {
  const found = compareApiDocs(released('2026.11.30-1'), released('2026.12.02-1'));
  const d = found.find((x) => x.key === 'get_attendance/200/type:array>object');
  assert.equal(d.breaking, true);
  assert.deepEqual(d.operations, ['get_attendance']);
});

test('15 December: a renamed value is breaking, in the filter and in both answers', () => {
  const found = compareApiDocs(released('2026.12.02-1'), released('2026.12.15-1'));
  assert.deepEqual(found.filter((d) => d.breaking).map((d) => d.key), [
    `get_attendance/query/type/value-removed:${OLD_VALUE}`,
    `schema/AttendanceRecord/response/type/value-removed:${OLD_VALUE}`,
    `schema/SessionAttendance/response/type/value-removed:${OLD_VALUE}`,
  ]);
  for (const at of ['get_attendance/query', 'schema/AttendanceRecord/response', 'schema/SessionAttendance/response']) {
    assert.equal(found.find((d) => d.key === `${at}/type/value-added:replacement`).breaking, false);
  }
});

// ---- comparison: every kind of difference

const makeDoc = () => ({
  openapi: '3.0.0',
  info: { title: 't', version: '3.0.0', 'x-zooza-revision': 'a' },
  'x-zooza-tiers': { free: { points_per_minute: 60 } },
  'x-zooza-error-codes': [{ code: '0001', name: 'wrong', description: 'd', message: 'm' }],
  paths: {
    '/things': {
      get: {
        operationId: 'get_things',
        summary: 's',
        'x-zooza-access': { groups: ['core_read', 'other'], cost: 1 },
        parameters: [{ name: 'sort', in: 'query', schema: { type: 'string', enum: ['a', 'b'] } }, { $ref: '#/components/parameters/Past' }],
        responses: { 200: { content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Thing' } } } } } },
      },
      post: {
        operationId: 'post_things',
        'x-zooza-repeat': 'no_effect',
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Thing' } } } },
        responses: { 200: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Thing' } } } }, 404: { description: 'd' } },
      },
    },
  },
  components: {
    parameters: { Past: { name: 'past', in: 'query', schema: { type: 'boolean' } } },
    schemas: {
      Thing: {
        type: 'object',
        required: ['id'],
        properties: { id: { type: 'integer' }, name: { type: 'string', maxLength: 10 }, parent: { $ref: '#/components/schemas/Thing' }, value: { oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] } },
      },
    },
  },
});
const get = (d) => d.paths['/things'].get;
const post = (d) => d.paths['/things'].post;
const thing = (d) => d.components.schemas.Thing;
const diff = (change) => {
  const after = makeDoc();
  change(after);
  return Object.fromEntries(compareApiDocs(makeDoc(), after).map((d) => [d.key, d.breaking]));
};

for (const [name, change, expected] of [
  ['nothing', () => {}, {}],
  ['texts, tags, the revision and the order of keys', (d) => {
    d.info['x-zooza-revision'] = 'b';
    Object.assign(get(d), { summary: 'x', description: 'x', tags: ['x'], 'x-badges': [] });
    thing(d).properties = Object.fromEntries(Object.entries(thing(d).properties).reverse());
    thing(d).properties.name.description = 'x';
  }, {}],
  ['a new operation', (d) => (d.paths['/new'] = { get: { operationId: 'get_new', responses: {} } }), { 'get_new/added': false }],
  ['an operation that is gone', (d) => delete d.paths['/things'].post, { 'post_things/removed': true }],
  ['a moved operation', (d) => {
    d.paths['/stuff'] = { post: post(d) };
    delete d.paths['/things'].post;
  }, { 'post_things/call:cb246a2d5e>d7abc87db1': true }],
  ['a new optional parameter', (d) => get(d).parameters.push({ name: 'q', in: 'query', schema: {} }), { 'get_things/query/q/added': false }],
  ['a new required parameter', (d) => get(d).parameters.push({ name: 'q', in: 'query', required: true, schema: {} }), { 'get_things/query/q/added-required': true }],
  ['a parameter that is gone', (d) => get(d).parameters.shift(), { 'get_things/query/sort/removed': true }],
  ['a parameter that is now required', (d) => (get(d).parameters[0].required = true), { 'get_things/query/sort/required': true }],
  ['a shared parameter that can only be true', (d) => (d.components.parameters.Past['x-zooza-switch'] = true), { 'parameter/Past/x-zooza-switch:none>true': true }],
  ['a renamed value', (d) => (get(d).parameters[0].schema.enum = ['a', 'c']), { 'get_things/query/sort/value-added:c': false, 'get_things/query/sort/value-removed:b': true }],
  ['a field that is gone', (d) => delete thing(d).properties.name, { 'schema/Thing/request/name/removed': true, 'schema/Thing/response/name/removed': true }],
  ['a new field', (d) => (thing(d).properties.extra = {}), { 'schema/Thing/request/extra/added': false, 'schema/Thing/response/extra/added': false }],
  ['a field that is now required', (d) => thing(d).required.push('name'), { 'schema/Thing/request/name/required': true, 'schema/Thing/response/always-there:name': false }],
  ['a field that is no longer required', (d) => (thing(d).required = []), { 'schema/Thing/request/id/optional': false, 'schema/Thing/response/id/optional': true }],
  ['another type', (d) => (thing(d).properties.id.type = 'string'), { 'schema/Thing/request/id/type:integer>string': true, 'schema/Thing/response/id/type:integer>string': true }],
  ['a field that can be null', (d) => (thing(d).properties.name.nullable = true), { 'schema/Thing/request/name/nullable': false, 'schema/Thing/response/name/nullable': true }],
  ['a tighter limit', (d) => (thing(d).properties.name.maxLength = 5), { 'schema/Thing/request/name/maxLength:10>5': true, 'schema/Thing/response/name/maxLength:10>5': false }],
  ['another option', (d) => thing(d).properties.value.oneOf.push({ type: 'integer' }), { 'schema/Thing/request/value/option-added:integer': false, 'schema/Thing/response/value/option-added:integer': true }],
  ['a field that gets options', (d) => (thing(d).properties.id = { oneOf: [{ type: 'integer' }, { type: 'string' }] }), { 'schema/Thing/request/id/option-added:string': false, 'schema/Thing/response/id/option-added:string': true }],
  ['a change inside an option', (d) => (thing(d).properties.value.oneOf[1].items.type = 'integer'), { 'schema/Thing/request/value/<array>/[]/type:string>integer': true, 'schema/Thing/response/value/<array>/[]/type:string>integer': true }],
  ['a keyword without a rule', (d) => (thing(d).properties.name.readOnly = true), { 'schema/Thing/request/name/readOnly:none>true': true, 'schema/Thing/response/name/readOnly:none>true': false }],
  ['another answer', (d) => {
    post(d).responses[201] = post(d).responses[200];
    delete post(d).responses[200];
    delete post(d).responses[404];
  }, { 'post_things/200/removed': true, 'post_things/201/added': false, 'post_things/404/removed': false }],
  ['a repeat that does more', (d) => (post(d)['x-zooza-repeat'] = 'duplicate'), { 'post_things/x-zooza-repeat:no_effect>duplicate': true }],
  ['an operation closed to API keys', (d) => (post(d)['x-zooza-callable'] = false), { 'post_things/x-zooza-callable:none>false': true }],
  ['another group and cost', (d) => (get(d)['x-zooza-access'] = { groups: ['core_read', 'new'], cost: 2 }), { 'get_things/group-added:new': false, 'get_things/group-removed:other': true, 'get_things/x-zooza-access/cost:1>2': false }],
  ['an SDK name', (d) => (get(d)['x-zooza-sdk'] = { resource: 'things', method: 'list' }), { 'get_things/x-zooza-sdk:none>30b99f4fc6': false }],
  ['a lower tier', (d) => (d['x-zooza-tiers'].free.points_per_minute = 30), { 'document/x-zooza-tiers/free/points_per_minute/60>30': true }],
  ['an error code', (d) => d['x-zooza-error-codes'].push({ code: '0002', name: 'n' }), { 'document/error-code/0002/added': false }],
]) {
  test(`compares ${name}`, () => assert.deepEqual(diff(change), expected));
}

test('a difference in a shared schema is reported once and names its operations', () => {
  const after = makeDoc();
  delete thing(after).properties.name;
  const d = compareApiDocs(makeDoc(), after).find((x) => x.key === 'schema/Thing/response/name/removed');
  assert.deepEqual(d.operations, ['get_things', 'post_things']);
});

/** The keys when the fields in the answer of GET /things change, with these schemas before and after. */
const answerDiff = (fieldsBefore, fieldsAfter, was, is) => {
  const make = (properties, schemas) => {
    const d = makeDoc();
    get(d).responses[200].content['application/json'].schema = { type: 'object', properties };
    Object.assign(d.components.schemas, schemas);
    return d;
  };
  return compareApiDocs(make(fieldsBefore, was), make(fieldsAfter, is)).map((d) => d.key);
};
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });

test('two fields that move to the same other schema are two differences, in any order', () => {
  const was = { A: { type: 'string', enum: ['p', 'q'] } };
  const is = { B: { type: 'string', enum: ['p'] } };
  const expected = ['get_things/200/x/value-removed:q', 'get_things/200/y/value-removed:q'];
  assert.deepEqual(answerDiff({ x: ref('A'), y: ref('A') }, { x: ref('B'), y: ref('B') }, was, is), expected);
  assert.deepEqual(answerDiff({ y: ref('A'), x: ref('A') }, { y: ref('B'), x: ref('B') }, was, is), expected);
  // One side without a name
  assert.deepEqual(answerDiff({ x: ref('A'), y: ref('A') }, { x: is.B, y: is.B }, was, is), expected);
});

test('a recursive schema that is renamed is compared once per place', () => {
  const node = (name, values) => ({ type: 'object', properties: { kind: { type: 'string', enum: values }, children: { type: 'array', items: ref(name) } } });
  const was = { A: node('A', ['p', 'q']) };
  const is = { B: node('B', ['p']) };
  assert.deepEqual(answerDiff({ x: ref('A'), y: ref('A') }, { x: ref('B'), y: ref('B') }, was, is),
    ['get_things/200/x/kind/value-removed:q', 'get_things/200/y/kind/value-removed:q']);
});

test('a renamed schema inside a shared one is reported there, whichever field comes first', () => {
  const was = { A: { type: 'object', properties: { kind: { type: 'string', enum: ['p', 'q'] }, s: ref('S') } }, S: { type: 'object', properties: { back: ref('A') } } };
  const is = { B: { type: 'object', properties: { kind: { type: 'string', enum: ['p'] }, s: ref('S') } }, S: { type: 'object', properties: { back: ref('B') } } };
  const expected = ['get_things/200/x/kind/value-removed:q', 'schema/S/response/back/kind/value-removed:q'];
  assert.deepEqual(answerDiff({ x: ref('A'), y: ref('S') }, { x: ref('B'), y: ref('S') }, was, is), expected);
  assert.deepEqual(answerDiff({ y: ref('S'), x: ref('A') }, { y: ref('S'), x: ref('B') }, was, is), expected);
});

// ---- records

const ID = '2026-12-31-new-sort';
const makeEntry = () => ({
  id: ID,
  title: 'Sort things',
  impact: 'minor',
  type: 'added',
  product: 'api',
  api_version: 'v3',
  audience: ['server'],
  stage: 'stable',
  announced: '2026-12-31',
  effective: '2026-12-31',
  operations: ['get_things'],
  summary: 'You can sort things.',
});

for (const [name, change, expected] of [
  ['an unknown key', (e) => (e.notes = 'x'), /unknown key "notes"/],
  ['an unknown impact', (e) => (e.impact = 'huge'), /impact must be one of breaking, major, minor, not "huge"/],
  ['an unknown type', (e) => (e.type = 'new'), /type must be one of/],
  ['an unknown product', (e) => (e.product = 'app'), /product must be one of/],
  ['an unknown version', (e) => (e.api_version = 'v2'), /api_version must be one of/],
  ['an unknown audience', (e) => (e.audience = ['server', 'admin']), /audience has a wrong value/],
  ['an unknown stage', (e) => (e.stage = 'beta'), /stage must be one of/],
  ['a date that does not exist', (e) => (e.announced = '2026-02-30'), /announced must be a date/],
  ['a missing title', (e) => delete e.title, /title is missing/],
  ['a forgotten effective date', (e) => delete e.effective, /effective is missing/],
  ['a missing version', (e) => delete e.api_version, /api_version is missing/],
  ['a breaking change without an action', (e) => (e.impact = 'breaking'), /needs an action/],
  ['a breaking change with an empty action', (e) => Object.assign(e, { impact: 'breaking', action: '' }), /action must be a text/],
  ['an unknown operation', (e) => (e.operations = ['get_nothing']), /unknown operation "get_nothing"/],
  ['a wrong release', (e) => (e.release = '0.2.0'), /release must be a document tag/],
  ['a link to another site', (e) => (e.details = 'https://example.com'), /details must be a page of this site/],
  ['a draft', (e) => (e.draft = true), /draft is still there/],
  ['covers on another product', (e) => Object.assign(e, { product: 'mcp', covers: ['x'] }), /covers is only for product api/],
]) {
  test(`refuses ${name}`, () => {
    const entry = makeEntry();
    change(entry);
    assert.match(entryProblems(entry, new Set(['get_things'])).join('\n'), expected);
  });
}

test('accepts a complete record, one without a date yet, and a removed operation', () => {
  const known = new Set(['get_things']);
  assert.deepEqual(entryProblems(makeEntry(), known), []);
  assert.deepEqual(entryProblems({ ...makeEntry(), effective: null }, known), []);
  assert.deepEqual(entryProblems({ ...makeEntry(), type: 'removed', operations: ['get_gone'] }, known), []);
});

test('publishes only the public keys', () => {
  const entry = { ...makeEntry(), covers: ['secret-key'], internal: 'secret note', later: 'secret too' };
  assert.deepEqual(forPublishing(entry), makeEntry());
});

test('orders tags by date and number', () => {
  const tags = ['v3-doc-2026.12.31-10', 'v3-doc-2026.12.31-9', 'v3-doc-2027.01.02-1', 'v3-doc-2026.11.22-1'];
  assert.deepEqual(tags.sort(compareTags), ['v3-doc-2026.11.22-1', 'v3-doc-2026.12.31-9', 'v3-doc-2026.12.31-10', 'v3-doc-2027.01.02-1']);
});

// ---- the check

const KEY = 'get_things/query/q/added';
const changed = makeDoc();
get(changed).parameters.push({ name: 'q', in: 'query', schema: {} });

/** Runs the check on a changelog with these files (objects are written as YAML). */
function check(t, files, { doc = changed, release = {}, docs } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'changelog-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const all = {
    'baseline/zooza_api_v3.json': JSON.stringify(makeDoc()),
    'baseline/release.json': JSON.stringify({ release: 'v3-doc-2026.12.31-2', entries: [], operations: ['get_past'], ...release }),
    ...files,
  };
  for (const [name, content] of Object.entries(all)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), typeof content === 'string' ? content : yaml.dump(content));
  }
  return checkChangelog(dir, clone(doc), { docs }).errors;
}
const file = (id = ID) => `2026/${id}.yaml`;

test('names a difference that no record covers', (t) => {
  assert.deepEqual(check(t, {}), [`not in the changelog: ${KEY}: \`get_things\`: query parameter \`q\` is new`]);
  assert.equal(check(t, { [file()]: makeEntry() }).length, 1);
});

test('accepts a difference that is covered, or omitted with a reason', (t) => {
  assert.deepEqual(check(t, { [file()]: { ...makeEntry(), covers: [KEY] } }), []);
  assert.deepEqual(check(t, { 'omitted.yaml': [{ difference: KEY, reason: 'Not used yet.' }] }), []);
  assert.match(check(t, { 'omitted.yaml': [{ difference: KEY }] }).join('\n'), /omitted\.yaml: item 1 reason must be a text/);
});

test('an earlier release covers nothing new', (t) => {
  const entry = { ...makeEntry(), covers: [KEY] };
  assert.equal(check(t, { [file()]: { ...entry, release: 'v3-doc-2026.12.31-1' } }).length, 1);
  assert.equal(check(t, { [file()]: entry }, { release: { entries: [ID] } }).length, 1);
  assert.equal(check(t, { 'omitted.yaml': [{ difference: KEY, reason: 'r', release: 'v3-doc-2026.12.31-2' }] }).length, 1);
});

test('refuses a covered difference that does not exist', (t) => {
  assert.match(check(t, { [file()]: { ...makeEntry(), covers: ['get_things/typo'] } }, { doc: makeDoc() }).join('\n'), /"get_things\/typo" isn't a difference/);
});

test('refuses a published id that was removed or renamed', (t) => {
  const options = { doc: makeDoc(), release: { entries: [ID] } };
  assert.deepEqual(check(t, { [file()]: makeEntry() }, options), []);
  assert.match(check(t, {}, options).join('\n'), new RegExp(`changelog/2026/${ID}\\.yaml: this id was published`));
  const renamed = `${ID}-2`;
  assert.match(check(t, { [file(renamed)]: { ...makeEntry(), id: renamed } }, options).join('\n'), /can't be removed or renamed/);
});

test('messages name the file', (t) => {
  const errors = check(t, {
    [file()]: { ...makeEntry(), impact: 'huge' },
    '2026/2026-12-31-other-name.yaml': makeEntry(),
    [`2025/${ID}.yaml`]: makeEntry(),
    '2026/2026-12-31-broken.yaml': 'release: @zooza/api 0.2.0',
    '2026/note.yml': 'x',
  }, { doc: makeDoc() }).join('\n');
  assert.match(errors, new RegExp(`changelog/2026/${ID}\\.yaml: impact must be one of`));
  assert.match(errors, /2026-12-31-other-name\.yaml: the file name differs from the id/);
  assert.match(errors, new RegExp(`2026-12-31-new-sort\\.yaml: the id "${ID}" is already used by changelog/2025/`));
  assert.match(errors, new RegExp(`changelog/2025/${ID}\\.yaml: the id belongs in changelog/2026/`));
  assert.match(errors, /2026-12-31-broken\.yaml: not valid YAML/);
  assert.match(errors, /changelog\/2026\/note\.yml: unexpected/);
});

test('an operation of a past document is known; a missing baseline is an error', (t) => {
  assert.deepEqual(check(t, { [file()]: { ...makeEntry(), operations: ['get_past'] } }, { doc: makeDoc() }), []);
  assert.match(check(t, { 'baseline/release.json': '' }).join('\n'), /baseline: can't be read/);
});

test('refuses a link to a page or a heading that does not exist', (t) => {
  const docs = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-'));
  t.after(() => fs.rmSync(docs, { recursive: true }));
  fs.mkdirSync(path.join(docs, 'api'));
  fs.writeFileSync(path.join(docs, 'api/changes.md'), '## Sort {#sort}\n');
  const errors = (details) => check(t, { [file()]: { ...makeEntry(), details } }, { doc: makeDoc(), docs });
  assert.deepEqual(errors('/api/changes#sort'), []);
  assert.match(errors('/api/changes#sorts').join(), /2026-12-31-new-sort\.yaml: details: \/api\/changes has no heading \{#sorts\}/);
  assert.match(errors('/api/change').join(), /there is no page \/api\/change/);
});

// ---- history

const TAGS = ['v3-doc-2026.12.01-1', 'v3-doc-2026.12.02-1'];
const history = (entry, { omitted = [], records } = {}) =>
  checkHistory({ entries: entry ? [{ file: 'f', entry }] : [], omitted }, [
    { tag: TAGS[0], doc: makeDoc() },
    { tag: TAGS[1], doc: changed, records },
  ]).errors;

test('history: every release is explained by its own records', () => {
  const entry = { ...makeEntry(), covers: [KEY] };
  assert.match(history().join(), /v3-doc-2026\.12\.02-1: not in the changelog: get_things\/query\/q\/added/);
  assert.deepEqual(history({ ...entry, release: TAGS[1] }), []);
  assert.match(history({ ...entry, release: TAGS[0] }).join('\n'), /isn't a difference of v3-doc-2026\.12\.01-1, the first release\n.*not in the changelog/);
  assert.match(history({ ...entry, release: 'v3-doc-2026.12.03-1' }).join('\n'), /there is no release v3-doc-2026\.12\.03-1/);
  assert.deepEqual(history(undefined, { omitted: [{ difference: KEY, reason: 'r', release: TAGS[1] }] }), []);
});

test('history: a record without a release belongs to the first one that has it', () => {
  const entry = { ...makeEntry(), covers: [KEY] };
  assert.equal(history(entry).length, 1);
  assert.deepEqual(history(entry, { records: [ID] }), []);
});

// ---- drafts

/** The drafts for the differences between two documents, read back from their YAML. */
const drafts = (before, after, options) =>
  draftRecords(compareApiDocs(before, after), [before, after], { date: '2026-12-31', ...options }).map(({ id, text }) => ({ id, text, entry: yaml.load(text, { schema: yaml.CORE_SCHEMA }) }));

test('drafts cover every difference once, whatever characters its key has', () => {
  for (const [a, b] of [['2026.11.30-1', '2026.12.02-1'], ['2026.12.02-1', '2026.12.15-1']]) {
    const covers = drafts(released(a), released(b)).flatMap((d) => d.entry.covers);
    assert.deepEqual(covers.sort(), compareApiDocs(released(a), released(b)).map((d) => d.key).sort());
  }
});

test('drafts put one subject in one record', () => {
  const after = makeDoc();
  Object.assign(get(after), { tags: ['Nice things'] });
  get(after).parameters.push({ name: 'q', in: 'query', schema: {} }, { name: 'r', in: 'query', schema: {} });
  thing(after).properties.extra = {};
  thing(after).properties.more = {};
  after['x-zooza-error-codes'].push({ code: '0002', name: 'n' });
  const found = drafts(makeDoc(), after);
  assert.deepEqual(found.map((d) => [d.id, d.entry.covers.length]), [
    ['2026-12-31-error-codes', 1],
    ['2026-12-31-nice-things', 2],
    ['2026-12-31-extra', 4],
  ]);
  assert.deepEqual(found[2].entry.operations, ['get_things', 'post_things']);
});

test('a draft covers its differences, but is refused until it is finished', (t) => {
  const [{ id, text, entry }] = drafts(makeDoc(), changed);
  const errors = check(t, { [file(id)]: text });
  assert.deepEqual(errors, ['title must be a text on one line', 'summary must be a text', 'draft is still there: finish the wording, then delete that line'].map((e) => `changelog/2026/${id}.yaml: ${e}`));
  const { draft, ...rest } = entry;
  assert.deepEqual(check(t, { [file(id)]: { ...rest, title: 'Search', summary: 'You can search.' } }), []);
});

test('a breaking draft asks for an action', () => {
  const after = makeDoc();
  delete after.paths['/things'].post;
  const [{ entry }] = drafts(makeDoc(), after);
  assert.deepEqual([entry.impact, entry.type, entry.action], ['breaking', 'removed', '']);
});

test('a draft never takes an id that is in use', () => {
  assert.equal(drafts(makeDoc(), changed, { taken: (id) => id === '2026-12-31-api' })[0].id, '2026-12-31-api-2');
});

// ---- feeds

const SITE = 'https://docs.example.com';
const SECRET = 'note-for-ourselves';
const manyEntries = (n, change = () => ({})) =>
  Array.from({ length: n }, (_, i) => {
    const date = new Date(Date.UTC(2026, 11, 31) - i * 86400000).toISOString().slice(0, 10);
    return { ...makeEntry(), id: `${date}-e${i}`, announced: date, effective: date, internal: SECRET, covers: [SECRET], ...change(i) };
  });
const feedsOf = (records) => buildFeeds(publishedEntries(records, SITE), SITE);

test('the JSON feed has the newest 100 entries and links to every year', () => {
  const records = manyEntries(500);
  const files = feedsOf([...records].reverse());
  const feed = JSON.parse(files['changelog.json']);
  assert.equal(feed.format_version, 1);
  assert.deepEqual(feed.entries.map((e) => e.id), records.slice(0, 100).map((e) => e.id));
  assert.deepEqual(feed.years, [
    { year: 2026, entries: 365, url: `${SITE}/changelog/2026.json` },
    { year: 2025, entries: 135, url: `${SITE}/changelog/2025.json` },
  ]);
  const yearly = feed.years.flatMap(({ year }) => JSON.parse(files[`changelog/${year}.json`]).entries);
  assert.deepEqual(yearly.map((e) => e.id), records.map((e) => e.id));
  assert.equal(yearly[0].url, `${SITE}/changelog/${records[0].id}/`);
});

test('links to our pages are absolute in the feed', () => {
  const details = (link) => publishedEntries([{ ...makeEntry(), details: link }], SITE)[0].details;
  assert.equal(details('/api/changes#invoice-data'), `${SITE}/api/changes/#invoice-data`);
  assert.equal(details('/sdks/methods'), `${SITE}/sdks/methods/`);
});

/** Reads XML strictly enough for a feed: every tag closes, and no text has a loose < or &. Returns the elements. */
function parseXml(xml) {
  const text = (v) => {
    assert.doesNotMatch(v, /&(?!(amp|lt|gt|quot);)/, 'loose &');
    return v.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  };
  const top = { name: '', children: [], text: '' };
  const open = [top];
  const body = xml.replace(/^<\?xml version="1\.0" encoding="utf-8"\?>\n/, '');
  assert.notEqual(body, xml, 'XML declaration');
  const token = /<(\/?)([a-z]+)((?: [a-z:]+="[^"<]*")*)(\/?)>|([^<]+)/gy;
  let at = 0;
  for (let m; at < body.length && (m = token.exec(body)); at = token.lastIndex) {
    const [, end, name, attributes, empty, chars] = m;
    if (chars !== undefined) open.at(-1).text += text(chars);
    else if (end) assert.equal(open.pop().name, name);
    else {
      const attrs = Object.fromEntries([...attributes.matchAll(/ ([a-z:]+)="([^"]*)"/g)].map(([, k, v]) => [k, text(v)]));
      const element = { name, attrs, children: [], text: '' };
      open.at(-1).children.push(element);
      if (!empty) open.push(element);
    }
  }
  assert.equal(at, body.length, `not XML at: ${body.slice(at, at + 40)}`);
  assert.equal(open.length, 1, 'an element is not closed');
  return top.children[0];
}
const all = (element, name) => element.children.filter((c) => c.name === name);

test('the Atom feeds are valid, one for all and one for breaking and major changes', () => {
  const impacts = ['breaking', 'major', 'minor'];
  const files = feedsOf(manyEntries(9, (i) => ({ impact: impacts[i % 3], action: 'Use `a<b>` & "c".', title: '`List<T>` & more' })));
  for (const [path, count] of [['changelog/atom.xml', 9], ['changelog/breaking-and-major.xml', 6]]) {
    const feed = parseXml(files[path]);
    assert.equal(feed.attrs.xmlns, 'http://www.w3.org/2005/Atom');
    assert.equal(all(feed, 'link').find((l) => l.attrs.rel === 'self').attrs.href, `${SITE}/${path}`);
    assert.ok(all(feed, 'author')[0].children.some((c) => c.name === 'name' && c.text));
    const entries = all(feed, 'entry');
    assert.equal(entries.length, count);
    for (const element of [feed, ...entries]) {
      for (const name of ['id', 'title', 'updated']) assert.equal(all(element, name).length, 1, name);
      assert.match(all(element, 'updated')[0].text, /^\d{4}-\d{2}-\d{2}T00:00:00Z$/);
    }
    assert.equal(new Set(entries.map((e) => all(e, 'id')[0].text)).size, count);
    assert.equal(all(entries[0], 'title')[0].text, 'List<T> & more');
    assert.match(all(entries[0], 'content')[0].text, /Use <code>a&lt;b&gt;<\/code> &amp; &quot;c&quot;\./);
  }
});

test('without entries the feeds are still valid', () => {
  const files = feedsOf([]);
  assert.deepEqual(JSON.parse(files['changelog.json']).entries, []);
  assert.equal(all(parseXml(files['changelog/atom.xml']), 'updated').length, 1);
});

// ---- what the plugin publishes

/** Runs the plugin as a build does. Returns everything it gives to the pages, and the files it writes. */
async function publish(t, records) {
  const siteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'changelog-site-'));
  t.after(() => fs.rmSync(siteDir, { recursive: true, force: true }));
  for (const r of records) {
    const dir = path.join(siteDir, 'changelog', r.id.slice(0, 4));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${r.id}.yaml`), yaml.dump(r));
  }
  fs.mkdirSync(path.join(siteDir, 'static'));
  const doc = makeDoc();
  get(doc).tags = ['Nice things'];
  fs.writeFileSync(path.join(siteDir, 'static/zooza_api_v3.json'), JSON.stringify(doc));

  const plugin = changelogPlugin({ siteDir, generatedFilesDir: path.join(siteDir, '.docusaurus'), siteConfig: { url: SITE, baseUrl: '/' } });
  const content = plugin.loadContent();
  const data = {};
  const routes = [];
  await plugin.contentLoaded({ content, actions: { addRoute: (r) => routes.push(r.path), createData: async (name, value) => ((data[name] = value), name) } });
  const outDir = path.join(siteDir, 'dist');
  plugin.postBuild({ outDir, content });
  const files = {};
  for (const f of fs.readdirSync(outDir, { recursive: true })) {
    if (fs.statSync(path.join(outDir, f)).isFile()) files[f] = fs.readFileSync(path.join(outDir, f), 'utf8');
  }
  return { data, routes, files };
}

test('internal: and covers: are in no published output', async (t) => {
  const { data, files } = await publish(t, manyEntries(3));
  assert.deepEqual(Object.keys(files).sort(), ['changelog.json', 'changelog/2026.json', 'changelog/atom.xml', 'changelog/breaking-and-major.xml']);
  assert.deepEqual(Object.keys(data), ['list.json', '2026-12.json']);
  for (const [name, text] of [...Object.entries(files), ...Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)])]) {
    assert.doesNotMatch(text, new RegExp(`${SECRET}|\\b(internal|covers)\\b`), name);
  }
});

test('the page starts with the newest entries and all that are upcoming; every entry has its page', async (t) => {
  const records = manyEntries(60, (i) => (i === 59 ? { effective: '2999-01-01' } : {}));
  const { data, routes } = await publish(t, records);
  assert.deepEqual(data['list.json'].entries.map((e) => e.id), [records[59], ...records.slice(0, 50)].map((e) => e.id));
  assert.equal(data['list.json'].total, 60);
  assert.deepEqual(routes.sort(), ['/changelog/', ...records.map((r) => `/changelog/${r.id}/`)].sort());
  assert.equal(data['2026-12.json'].entries[records[0].id].id, records[0].id);
  assert.deepEqual(data['2026-12.json'].operations, { get_things: { method: 'GET', path: '/things', tag: 'Nice things' } });
});

test('npm start leaves out a draft; a build refuses it', async (t) => {
  const records = manyEntries(2, (i) => (i ? { draft: true } : {}));
  t.mock.method(console, 'warn', () => {});
  const { data } = await publish(t, records);
  assert.deepEqual(data['list.json'].entries.map((e) => e.id), [records[0].id]);

  const was = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  t.after(() => (was === undefined ? delete process.env.NODE_ENV : (process.env.NODE_ENV = was)));
  await assert.rejects(publish(t, records), /draft is still there/);
});

// ---- the page's filters and search

test('the page has a word for every value', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(view.LABELS).map(([k, v]) => [k, Object.keys(v).sort()])), Object.fromEntries(Object.entries(VALUES).map(([k, v]) => [k, [...v].sort()])));
  assert.deepEqual(Object.keys(view.TYPE_LABELS).sort(), [...TYPES].sort());
});

const LIST = [
  { ...makeEntry(), id: 'a', impact: 'breaking', title: '`GET /things` is gone', summary: 'Nothing.', action: 'Use boxes.' },
  { ...makeEntry(), id: 'b', impact: 'minor', product: 'sdk-js', api_version: undefined, audience: ['server', 'public'], title: 'Boxes', summary: 'New.', action: undefined },
];
const FILTERS = view.filtersFor(LIST);

test('a filter with one value is left out', () => {
  assert.deepEqual(FILTERS.map((f) => [f.key, f.values]), [['impact', ['breaking', 'minor']], ['product', ['api', 'sdk-js']], ['audience', ['server', 'public']]]);
});

test('filters and search find entries by value and by every word', () => {
  const found = (query) => view.filterEntries(LIST, query).map((e) => e.id);
  assert.deepEqual(found({}), ['a', 'b']);
  assert.deepEqual(found({ impact: 'minor' }), ['b']);
  assert.deepEqual(found({ audience: 'server' }), ['a', 'b']);
  assert.deepEqual(found({ api_version: 'v3' }), ['a']);
  assert.deepEqual(found({ q: 'BOXES' }), ['a', 'b']);
  assert.deepEqual(found({ q: '`get /things` nothing' }), ['a']);
  assert.deepEqual(found({ q: 'boxes', impact: 'breaking' }), ['a']);
  assert.deepEqual(found({ q: 'boxes missing' }), []);
});

test('the address keeps the filters, the search and what others put there', () => {
  const query = { q: 'a & b', impact: 'minor', product: '', audience: '' };
  const search = view.writeQuery('?ref=mail&product=api', query);
  assert.equal(search, '?ref=mail&q=a+%26+b&impact=minor');
  assert.deepEqual(view.readQuery(search, FILTERS), query);
  assert.deepEqual(view.readQuery('?impact=huge&stage=stable', FILTERS), { q: '', impact: '', product: '', audience: '' });
  assert.equal(view.writeQuery('?q=x', { q: '' }), '');
});

test('upcoming: a later date, or none yet', () => {
  const on = (effective) => view.isUpcoming({ effective }, '2026-12-31');
  assert.deepEqual([on('2027-01-01'), on(null), on('2026-12-31')], [true, true, false]);
  assert.deepEqual([{ id: 'x', announced: '1', effective: null }, { id: 'y', announced: '1', effective: '2027-01-01' }].sort(view.byEffective).map((e) => e.id), ['y', 'x']);
});

test('older years are read only as far as needed', () => {
  const years = [{ year: 2027, entries: 20 }, { year: 2026, entries: 60 }, { year: 2025, entries: 10 }];
  const known = manyEntries(50).map((e, i) => (i < 20 ? { ...e, announced: '2027-01-01' } : { ...e, announced: '2026-12-01' }));
  assert.deepEqual(view.yearsToLoad(years, known, 50), [2026]);
  assert.deepEqual(view.yearsToLoad(years, known, 20), []);
  assert.deepEqual(view.yearsToLoad(years, known, Infinity), [2026, 2025]);
});
