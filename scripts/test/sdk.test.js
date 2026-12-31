// npm run api:test — the SDK contract checks of the /v3 document (spec DOC-20261231-001).
const test = require('node:test');
const assert = require('node:assert/strict');
const { addSdkNames, patchedFacts, revision, SDK_KEY, REVISION_KEY } = require('../lib/sdk');

const json = (schema) => ({ 200: { content: { 'application/json': { schema } } } });
const arr = { type: 'array', items: { type: 'object' } };
const int = { type: 'integer' };
const makeDoc = () => ({
  info: { title: 't' },
  paths: {
    '/schedules': {
      get: { operationId: 'get_schedules', responses: json({ $ref: '#/components/schemas/Page' }) },
      post: { operationId: 'post_schedules', responses: json({ type: 'object' }) },
    },
    '/registrations': {
      get: { operationId: 'get_registrations', responses: json({ properties: { total: int, page: int, offset: int, results: arr } }) },
    },
    '/courses': { get: { operationId: 'get_courses', responses: json(arr) } },
    '/passkeys': { get: { operationId: 'get_passkeys', 'x-zooza-callable': false, responses: json(arr) } },
  },
  components: { schemas: { Page: { type: 'object', properties: { total: int, page: int, page_size: int, data: arr } } } },
});
const makeSdk = () => ({
  version: 1,
  operations: {
    get_schedules: { resource: 'classes', method: 'list', list: 'paged' },
    post_schedules: { resource: 'classes', method: 'create' },
    get_registrations: { resource: 'registrations', method: 'list', list: 'registrations' },
    get_courses: { resource: 'programmes', method: 'list', list: 'plain' },
  },
});
const run = (change = () => {}) => {
  const doc = makeDoc();
  const sdk = makeSdk();
  change(sdk.operations, doc);
  const errors = [];
  addSdkNames(doc, sdk, errors);
  return { doc, errors };
};

test('names every callable operation and leaves the others alone', () => {
  const { doc, errors } = run();
  assert.deepEqual(errors, []);
  assert.deepEqual(doc.paths['/schedules'].get[SDK_KEY], { resource: 'classes', method: 'list', list: 'paged' });
  assert.equal(SDK_KEY in doc.paths['/passkeys'].get, false);
});

for (const [name, change, expected] of [
  ['a missing entry', (o) => delete o.get_courses, /get_courses .*has no entry/],
  ['an unknown operation', (o) => (o.get_nothing = { resource: 'a', method: 'b' }), /get_nothing isn't an operation/],
  ['a duplicate name', (o) => (o.post_schedules.method = 'list'), /classes\.list is used by/],
  ['a name for an operation that is not callable', (o) => (o.get_passkeys = { resource: 'a', method: 'b' }), /isn't callable/],
  ['the wrong list style', (o) => (o.get_schedules.list = 'plain'), /says list plain, but its response is paged/],
  ['a list without a style', (o) => delete o.get_courses.list, /says list \(none\), but its response is plain/],
  ['a style on something that is not a list', (o) => (o.post_schedules.list = 'paged'), /is not a list/],
  ['a name that is not camelCase', (o) => (o.get_courses.resource = 'the_courses'), /camelCase resource/],
  ['an unknown key', (o) => (o.get_courses.lst = 'plain'), /unknown key\(s\) lst/],
]) {
  test(`refuses ${name}`, () => {
    const { errors } = run(change);
    assert.equal(errors.length, 1, errors.join('\n'));
    assert.match(errors[0], expected);
  });
}

test('a patch may change prose and examples, but no fact', () => {
  const schema = () => ({ required: ['id'], properties: { id: int, type: { type: 'string', enum: ['a'], description: 'x' } } });
  const changed = (edit) => {
    const after = schema();
    edit(after);
    return patchedFacts(schema(), after);
  };
  assert.deepEqual(changed((s) => (s.properties.type.description = 'y')), []);
  assert.deepEqual(changed((s) => (s.example = { type: 'b', required: true })), []);
  assert.deepEqual(changed((s) => (s.required = ['id', 'type'])), ['/required']);
  assert.deepEqual(changed((s) => delete s.required), ['/required']);
  assert.deepEqual(changed((s) => (s.properties.type.type = 'integer')), ['/properties/type/type']);
  assert.deepEqual(changed((s) => s.properties.type.enum.push('b')), ['/properties/type/enum']);
  assert.deepEqual(changed((s) => (s['x-zooza-repeat'] = 'no_effect')), ['/x-zooza-repeat']);
  assert.deepEqual(changed((s) => (s['x-zooza-switch'] = true)), ['/x-zooza-switch']);
});

test('the revision follows the content and ignores itself', () => {
  const doc = makeDoc();
  const first = revision(doc);
  doc.info[REVISION_KEY] = first;
  assert.equal(revision(doc), first);
  doc.info.title = 'other';
  assert.notEqual(revision(doc), first);
});
