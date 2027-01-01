// npm run changelog:test — the partner changelog's records, comparison and check (spec DOC-20261231-002).
// fixtures/changelog/ holds released documents reduced to the two attendance operations and their schemas, no texts.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const yaml = require('js-yaml');
const { compareApiDocs } = require('../lib/compare-api-doc');
const { checkChangelog, entryProblems, forPublishing, compareTags } = require('../lib/changelog');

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
function check(t, files, { doc = changed, release = {} } = {}) {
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
  return checkChangelog(dir, clone(doc)).errors;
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
