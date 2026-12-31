/**
 * The SDK contract part of the /v3 document (spec DOC-20261231-001), used by generate-api-doc.js:
 *   - addSdkNames   writes x-zooza-sdk {resource, method, list?} on every callable operation, from openapi/sdk.json
 *   - patchedFacts  finds facts owned by api-v1 (types, enums, required, …) that an overlay changed
 *   - revision      a hash of the document's own content, for info.x-zooza-revision
 */

const crypto = require('crypto');

const SDK_KEY = 'x-zooza-sdk';
const REVISION_KEY = 'x-zooza-revision';
const NOT_CALLABLE = 'x-zooza-callable';
const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];
const LIST_STYLES = ['paged', 'registrations', 'plain'];
const NAME = /^[a-z][a-zA-Z0-9]*$/;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function deref(doc, node) {
  let n = node;
  for (let i = 0; n && n.$ref && i < 20; i++) {
    n = n.$ref
      .slice(2)
      .split('/')
      .reduce((o, k) => (o ? o[k.replace(/~1/g, '/').replace(/~0/g, '~')] : undefined), doc);
  }
  return n;
}

/** The list style the 200 response's schema has, or undefined when the operation isn't a list. */
function listStyle(doc, method, op) {
  if (method !== 'get') return undefined;
  const response = deref(doc, (op.responses || {})['200']);
  const media = response && response.content && response.content['application/json'];
  const schema = deref(doc, media && media.schema);
  if (!schema) return undefined;
  if (schema.type === 'array') return 'plain';
  const props = schema.properties || {};
  const isArray = (k) => (deref(doc, props[k]) || {}).type === 'array';
  if (props.total && props.page && props.page_size && isArray('data')) return 'paged';
  if (props.total && props.page && props.offset && isArray('results')) return 'registrations';
  return undefined;
}

function addSdkNames(doc, sdk, errors) {
  const where = 'openapi/sdk.json';
  if (sdk.version !== 1) errors.push(`${where}: version must be 1`);
  const entries = isObject(sdk.operations) ? sdk.operations : {};
  const matched = new Set();
  const names = new Map();

  for (const [p, item] of Object.entries(doc.paths || {})) {
    for (const m of METHODS) {
      const op = item[m];
      if (!isObject(op)) continue;
      const id = op.operationId;
      delete op[SDK_KEY];
      const entry = Object.hasOwn(entries, id) ? entries[id] : undefined;
      if (entry !== undefined) matched.add(id);
      if (op[NOT_CALLABLE] === false) {
        if (entry !== undefined) errors.push(`${where}: ${id} isn't callable with a key, so it can't have an SDK name`);
        continue;
      }
      if (!isObject(entry)) {
        errors.push(`${where}: ${id} (${m.toUpperCase()} ${p}) has no entry. Every callable operation needs a resource and a method.`);
        continue;
      }
      const extra = Object.keys(entry).filter((k) => !['resource', 'method', 'list'].includes(k));
      if (extra.length) errors.push(`${where}: ${id} has unknown key(s) ${extra.join(', ')} (only resource, method and list)`);
      for (const k of ['resource', 'method']) {
        if (typeof entry[k] !== 'string' || !NAME.test(entry[k])) errors.push(`${where}: ${id} needs a camelCase ${k}`);
      }
      const name = `${entry.resource}.${entry.method}`;
      if (names.has(name)) errors.push(`${where}: ${name} is used by ${names.get(name)} and ${id}`);
      else names.set(name, id);

      const style = listStyle(doc, m, op);
      if (entry.list !== undefined && !LIST_STYLES.includes(entry.list)) {
        errors.push(`${where}: ${id} list must be one of ${LIST_STYLES.join(', ')}`);
      } else if (entry.list !== style) {
        errors.push(`${where}: ${id} says list ${entry.list || '(none)'}, but its response is ${style || 'not a list'}`);
      }
      op[SDK_KEY] = { resource: entry.resource, method: entry.method, ...(entry.list ? { list: entry.list } : {}) };
    }
  }
  for (const id of Object.keys(entries)) {
    if (!matched.has(id)) errors.push(`${where}: ${id} isn't an operation in the document. A typo, or it was renamed or left out.`);
  }
}

// Scalar or array values under these keys are facts. Under `properties` the same words are field names, whose value
// is an object, so they never match. Examples are data and are skipped.
const FACT_KEYS = new Set([
  'type', 'enum', 'required', 'nullable', 'format', '$ref', 'x-zooza-repeat', 'x-zooza-switch', NOT_CALLABLE,
]);

function collectFacts(node, pointer, out) {
  if (Array.isArray(node)) node.forEach((v, i) => collectFacts(v, `${pointer}/${i}`, out));
  else if (isObject(node)) {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'example' || k === 'examples') continue;
      const at = `${pointer}/${k.replace(/~/g, '~0').replace(/\//g, '~1')}`;
      if (FACT_KEYS.has(k) && !isObject(v)) out.set(at, JSON.stringify(v));
      else collectFacts(v, at, out);
    }
  }
  return out;
}

/** Pointers of facts that differ between the document before and after an overlay: changed, added or removed. */
function patchedFacts(before, after) {
  const a = collectFacts(before, '', new Map());
  const b = collectFacts(after, '', new Map());
  return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k));
}

/** Same content, same revision. The field itself doesn't count. */
function revision(doc) {
  const { [REVISION_KEY]: _omit, ...info } = doc.info || {};
  return crypto.createHash('sha256').update(JSON.stringify({ ...doc, info })).digest('hex').slice(0, 16);
}

module.exports = { addSdkNames, patchedFacts, revision, listStyle, SDK_KEY, REVISION_KEY };
