/**
 * What changed between two versions of the /v3 document, as a caller of the API would notice it
 * (spec DOC-20261231-002). Operations are matched by operationId; SDK names aren't needed.
 *
 * Returns a sorted list of differences: { key, breaking, text, operations }.
 *   key         stable: the same difference has the same key in every run. It says where, then what, and includes
 *               the values, so a later change of the same field has another key. Changelog entries name these keys
 *               in `covers:`.
 *   breaking    code that works today can stop working or compiling.
 *   operations  ids of the operations it touches. A change in a shared schema or parameter is one difference.
 *
 * Texts (descriptions, summaries, examples, tags) aren't compared. A keyword without a rule of its own is still
 * reported when it changes, so nothing is skipped silently. What a caller only notices in behaviour needs a person.
 */

const crypto = require('crypto');

const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];
const REPEAT_RANK = { no_effect: 0, side_effect: 1, duplicate: 1 };
const TEXT_KEYS = new Set(['description', 'summary', 'title', 'example', 'examples', 'externalDocs', 'tags']);
// Keywords where a higher (or lower) number refuses more requests.
const LOWER_LIMITS = new Set(['minimum', 'minLength', 'minItems', 'minProperties']);
const UPPER_LIMITS = new Set(['maximum', 'maxLength', 'maxItems', 'maxProperties']);

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const refName = (node) => (node && node.$ref ? node.$ref.split('/').pop() : undefined);
const isText = (k) => TEXT_KEYS.has(k) || (k.startsWith('x-') && !k.startsWith('x-zooza-'));
const union = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])];

/** Same content, same string, whatever the order of the keys. Texts are left out. */
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (isObject(value)) {
    const keys = Object.keys(value).filter((k) => !isText(k)).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  }
  return value === undefined ? 'none' : JSON.stringify(value);
}

/** A value as it appears in a key: itself when short, otherwise a hash. */
function short(value) {
  const s = typeof value === 'string' ? value : canonical(value);
  return /^[\w.+-]{1,40}$/.test(s) ? s : crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);
}

/** A value as it appears in a text. */
function shown(value) {
  if (value === undefined) return 'not set';
  const s = typeof value === 'string' ? value : canonical(value);
  return `\`${s.length > 80 ? `${s.slice(0, 77)}...` : s}\``;
}

/** The values of a pattern for a pipe-separated list, ^(a|b)(\|(a|b))*$, which is an enum in disguise. */
function patternValues(pattern) {
  const m = /^\^\(([\w|]+)\)\(\\\|\(([\w|]+)\)\)\*\$$/.exec(pattern || '');
  return m && m[1] === m[2] ? m[1].split('|') : undefined;
}

function resolve(doc, node) {
  let n = node;
  for (let i = 0; n && n.$ref && i < 20; i++) {
    n = n.$ref
      .slice(2)
      .split('/')
      .reduce((o, k) => (o ? o[k.replace(/~1/g, '/').replace(/~0/g, '~')] : undefined), doc);
  }
  return n;
}

/** The schema with its reference followed and its `allOf` parts put together. */
function flat(doc, node) {
  const s = resolve(doc, node);
  if (!s || !s.allOf) return s;
  const { allOf, ...own } = s;
  const parts = [...allOf.map((part) => flat(doc, part) || {}), own];
  const all = Object.assign({}, ...parts);
  const properties = Object.assign({}, ...parts.map((p) => p.properties));
  const required = [...new Set(parts.flatMap((p) => p.required || []))];
  if (Object.keys(properties).length) all.properties = properties;
  if (required.length) all.required = required;
  return all;
}

const without = (s, key) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== key));
const choices = (s) => s.oneOf || s.anyOf;
const typeOf = (s) => s.type || (s.properties ? 'object' : s.items ? 'array' : 'any');

function operationsOf(doc) {
  const found = new Map();
  for (const [p, item] of Object.entries(doc.paths || {})) {
    for (const m of METHODS) {
      if (!isObject(item[m])) continue;
      const call = `${m.toUpperCase()} ${p}`;
      found.set(item[m].operationId || call, { call, op: item[m], shared: item.parameters || [] });
    }
  }
  return found;
}

/** Every operationId of a document. */
const operationIds = (doc) => [...operationsOf(doc).keys()];

function compareApiDocs(before, after) {
  const found = new Map();
  let operation; // the id of the operation being compared

  function report(at, what, breaking, text) {
    const key = `${at}/${what}`;
    if (!found.has(key)) found.set(key, { key, breaking, text, operations: [] });
    const { operations } = found.get(key);
    if (operation && !operations.includes(operation)) operations.push(operation);
  }

  // A difference below `at`: { at, label }. `at` starts the key, `label` the text.
  const here = (at, label) => ({ at, label });
  const below = (w, name, label) => here(`${w.at}/${name}`, `${w.label}, ${label}`);

  /** Keywords without a rule of their own. */
  function others(was, is, w, handled, breaking = () => false) {
    for (const k of union(was, is)) {
      if (handled.includes(k) || isText(k) || canonical(was[k]) === canonical(is[k])) continue;
      report(w.at, `${k}:${short(was[k])}>${short(is[k])}`, breaking(k, was[k], is[k]),
        `${w.label}: \`${k}\` is now ${shown(is[k])}, was ${shown(was[k])}`);
    }
  }

  function values(was, is, w, side) {
    for (const v of was.filter((x) => !is.includes(x))) {
      report(w.at, `value-removed:${short(v)}`, true, `${w.label}: the value ${shown(v)} is gone`);
    }
    for (const v of is.filter((x) => !was.includes(x))) {
      report(w.at, `value-added:${short(v)}`, false, `${w.label}: ${side === 'request' ? 'takes' : 'can also be'} the new value ${shown(v)}`);
    }
  }

  /**
   * `side` is request or response: what breaks a caller differs.
   * `seen` has the shared schemas compared so far, `above` the pairs this one is inside of. Both end a recursion.
   */
  function schema(old, now, w, side, seen, above = []) {
    if (!old && !now) return;
    if (!old || !now) {
      report(w.at, now ? 'described' : 'not-described', !now, `${w.label} is ${now ? 'now' : 'no longer'} described`);
      return;
    }
    const name = refName(now);
    if (name && name === refName(old)) {
      // A named schema starts a new place, so a change in a shared one is one difference.
      if (seen.has(name)) return;
      seen.add(name);
      w = here(`schema/${name}/${side}`, `\`${name}\` in a ${side}`);
      above = [];
    } else {
      // Anything else is a difference of this place, also when a field next to it changed in the same way.
      const pair = [old.$ref || old, now.$ref || now];
      if (above.some(([a, b]) => a === pair[0] && b === pair[1])) return;
      above = [...above, pair];
    }
    let x = resolve(before, old) || {};
    let y = resolve(after, now) || {};
    if (x.allOf || y.allOf) {
      const parts = (s) => (s.allOf || []).map(refName).join();
      const named = (s) => (s.allOf || []).length > 0 && s.allOf.every((p) => p.$ref);
      if (named(x) && named(y) && parts(x) === parts(y)) {
        x.allOf.forEach((part, i) => schema(part, y.allOf[i], w, side, seen, above));
        x = without(x, 'allOf');
        y = without(y, 'allOf');
      } else {
        x = flat(before, old);
        y = flat(after, now);
      }
    }
    const isRequest = side === 'request';

    if (!choices(x) && !choices(y)) {
      const from = typeOf(x);
      const to = typeOf(y);
      if (from !== to) {
        // Everything below is different too; the type says it all.
        const wider = isRequest ? from === 'integer' && to === 'number' : from === 'number' && to === 'integer';
        report(w.at, `type:${from}>${to}`, !(wider || (isRequest && to === 'any')), `${w.label} is now ${to}, was ${from}`);
        return;
      }
    }

    const nullable = (s) => s.nullable === true || (s.enum || []).includes(null) || (choices(s) || []).some((o) => o.nullable === true);
    if (nullable(x) !== nullable(y)) {
      report(w.at, nullable(y) ? 'nullable' : 'not-nullable', isRequest !== nullable(y),
        `${w.label} ${nullable(y) ? 'can now be' : 'can no longer be'} \`null\``);
    }

    if (choices(x) || choices(y)) {
      options(x, y, w, side, seen, above);
      // With options on one side only, the other side was compared as one of them.
      if (!choices(x) || !choices(y)) return;
    }

    const list = (s) => s.enum && s.enum.filter((v) => v !== null);
    const handled = ['type', 'allOf', 'oneOf', 'anyOf', 'nullable', 'enum', 'required', 'properties', 'items', 'additionalProperties'];
    if (x.enum && y.enum) values(list(x), list(y), w, side);
    else if (x.enum || y.enum) {
      const set = list(y.enum ? y : x);
      report(w.at, `${y.enum ? 'enum-added' : 'enum-removed'}:${short(set)}`, isRequest && Boolean(y.enum),
        y.enum ? `${w.label} can now only be ${set.map(shown).join(', ')}` : `${w.label} is no longer limited to ${set.map(shown).join(', ')}`);
    }
    if (patternValues(x.pattern) && patternValues(y.pattern)) {
      values(patternValues(x.pattern), patternValues(y.pattern), w, side);
      handled.push('pattern');
    }

    fields(x, y, w, side, seen, above);
    if (x.items || y.items) schema(x.items, y.items, below(w, '[]', 'each item'), side, seen, above);
    if (isObject(x.additionalProperties) && isObject(y.additionalProperties)) {
      schema(x.additionalProperties, y.additionalProperties, below(w, '{}', 'each value'), side, seen, above);
    } else if (canonical(x.additionalProperties) !== canonical(y.additionalProperties)) {
      report(w.at, `additionalProperties:${short(x.additionalProperties)}>${short(y.additionalProperties)}`,
        isRequest && y.additionalProperties === false, `${w.label}: other fields are now ${shown(y.additionalProperties)}, were ${shown(x.additionalProperties)}`);
    }
    others(x, y, w, handled, (k, from, to) => {
      if (k === 'format') return from !== undefined && to !== undefined;
      if (!isRequest || to === undefined) return false;
      if (LOWER_LIMITS.has(k)) return from === undefined || to > from;
      if (UPPER_LIMITS.has(k)) return from === undefined || to < from;
      return !['default', 'deprecated'].includes(k) && to !== false;
    });
  }

  function options(x, y, w, side, seen, above) {
    // A schema without options counts as its own only option. Whether it may be null was compared already.
    const index = (doc, s) => {
      const byName = new Map();
      for (const o of choices(s) || [without(s, 'nullable')]) {
        const name = refName(o) || typeOf(flat(doc, o) || {});
        let key = name;
        for (let i = 2; byName.has(key); i++) key = `${name}-${i}`;
        byName.set(key, o);
      }
      return byName;
    };
    const was = index(before, x);
    const is = index(after, y);
    for (const name of was.keys()) {
      if (!is.has(name)) report(w.at, `option-removed:${name}`, side === 'request', `${w.label} can no longer be ${name}`);
    }
    for (const [name, option] of is) {
      if (!was.has(name)) report(w.at, `option-added:${name}`, side === 'response', `${w.label} can now also be ${name}`);
      else schema(was.get(name), option, below(w, `<${name}>`, `as ${name}`), side, seen, above);
    }
  }

  function fields(x, y, w, side, seen, above) {
    const isRequest = side === 'request';
    const must = (s, name) => (s.required || []).includes(name);
    for (const name of union(x.properties, y.properties)) {
      const was = (x.properties || {})[name];
      const is = (y.properties || {})[name];
      const field = here(`${w.at}/${name}`, `${w.label}: \`${name}\``);
      if (!is) report(field.at, 'removed', true, `${field.label} is gone`);
      else if (!was) {
        const needed = isRequest && must(y, name);
        report(field.at, needed ? 'added-required' : 'added', needed, `${field.label} is new${needed ? ' and required' : ''}`);
      } else schema(was, is, field, side, seen, above);
    }
    // `required` may also name a field that isn't described, so it's compared on its own.
    const always = [];
    for (const name of new Set([...(x.required || []), ...(y.required || [])])) {
      const from = must(x, name);
      const to = must(y, name);
      const described = (s) => Boolean((s.properties || {})[name]);
      if (from === to || described(x) !== described(y)) continue;
      if (!isRequest && to) {
        always.push(name);
        continue;
      }
      const text = isRequest ? (to ? 'is now required' : 'is no longer required') : 'may now be missing';
      report(`${w.at}/${name}`, to ? 'required' : 'optional', isRequest === to, `${w.label}: \`${name}\` ${text}`);
    }
    // One difference per object: a document that starts listing them does it for hundreds of fields at once.
    if (always.length) {
      always.sort();
      report(w.at, `always-there:${short(always.length === 1 ? always[0] : always)}`, false, `${w.label}: now always there: ${always.map((n) => `\`${n}\``).join(', ')}`);
    }
  }

  function parameters(a, b, w) {
    const index = (doc, { op, shared }) => {
      const byName = new Map();
      for (const node of [...shared, ...(op.parameters || [])]) {
        const p = resolve(doc, node);
        if (p) byName.set(`${p.in}/${p.name}`, { node, p });
      }
      return byName;
    };
    const was = index(before, a);
    const is = index(after, b);
    for (const key of new Set([...was.keys(), ...is.keys()])) {
      const old = was.get(key);
      const now = is.get(key);
      const { p } = now || old;
      let at = here(`${w.at}/${key}`, `${w.label}: ${p.in} parameter \`${p.name}\``);
      if (!now) report(at.at, 'removed', true, `${at.label} is gone`);
      else if (!old) report(at.at, p.required ? 'added-required' : 'added', Boolean(p.required), `${at.label} is new${p.required ? ' and required' : ''}`);
      else {
        const name = refName(now.node);
        if (name && name === refName(old.node)) at = here(`parameter/${name}`, `Parameter \`${p.name}\``);
        if (Boolean(old.p.required) !== Boolean(p.required)) {
          report(at.at, p.required ? 'required' : 'optional', Boolean(p.required), `${at.label} is ${p.required ? 'now' : 'no longer'} required`);
        }
        if (old.p.schema || p.schema) schema(old.p.schema, p.schema, at, 'request', new Set());
        content(old.p, p, at, 'request');
        others(old.p, p, at, ['name', 'in', 'required', 'schema', 'content'], (k, from, to) => k !== 'deprecated' && to !== undefined && to !== false);
      }
    }
  }

  function content(x, y, w, side) {
    for (const type of union(x.content, y.content)) {
      const was = (x.content || {})[type];
      const is = (y.content || {})[type];
      // JSON is what every call uses; another type is part of the place.
      const at = type === 'application/json' ? w : below(w, type, type);
      if (!was || !is) report(w.at, `content-${is ? 'added' : 'removed'}:${type}`, !is, `${w.label}: ${type} is ${is ? 'new' : 'gone'}`);
      else {
        schema(was.schema, is.schema, at, side, new Set());
        others(was, is, at, ['schema']);
      }
    }
  }

  function body(a, b, w) {
    const was = resolve(before, a.op.requestBody);
    const is = resolve(after, b.op.requestBody);
    const at = here(`${w.at}/request`, `${w.label}, request`);
    if (!was && !is) return;
    if (!was || !is) {
      const needed = Boolean(is && is.required);
      report(at.at, is ? (needed ? 'added-required' : 'added') : 'removed', !is || needed, `${w.label} ${is ? 'now takes' : 'no longer takes'} a body`);
      return;
    }
    if (Boolean(was.required) !== Boolean(is.required)) {
      report(at.at, is.required ? 'required' : 'optional', Boolean(is.required), `${w.label}: the body is ${is.required ? 'now' : 'no longer'} required`);
    }
    content(was, is, at, 'request');
    others(was, is, at, ['content', 'required']);
  }

  function responses(a, b, w) {
    for (const status of union(a.op.responses, b.op.responses)) {
      const old = (a.op.responses || {})[status];
      const now = (b.op.responses || {})[status];
      let at = here(`${w.at}/${status}`, `${w.label}, answer ${status}`);
      if (!old || !now) {
        report(at.at, now ? 'added' : 'removed', !now && /^2/.test(status), `${w.label}: the answer ${status} is ${now ? 'new' : 'gone'}`);
        continue;
      }
      const name = refName(now);
      if (name && name === refName(old)) at = here(`response/${name}`, `Answer \`${name}\``);
      const was = resolve(before, old) || {};
      const is = resolve(after, now) || {};
      content(was, is, at, 'response');
      headers(was, is, at);
      others(was, is, at, ['content', 'headers']);
    }
  }

  function headers(x, y, w) {
    for (const name of union(x.headers, y.headers)) {
      const old = (x.headers || {})[name];
      const now = (y.headers || {})[name];
      let at = here(`${w.at}/header/${name}`, `${w.label}: header \`${name}\``);
      if (!old || !now) {
        report(at.at, now ? 'added' : 'removed', !now, `${at.label} is ${now ? 'new' : 'gone'}`);
        continue;
      }
      if (refName(now) && refName(now) === refName(old)) at = here(`header/${refName(now)}`, `Header \`${name}\``);
      const was = resolve(before, old) || {};
      const is = resolve(after, now) || {};
      schema(was.schema, is.schema, at, 'response', new Set());
      others(was, is, at, ['schema']);
    }
  }

  function marks(a, b, w) {
    const repeat = [a.op['x-zooza-repeat'], b.op['x-zooza-repeat']];
    if (repeat[0] !== repeat[1]) {
      const [from, to] = repeat;
      report(w.at, `x-zooza-repeat:${short(from)}>${short(to)}`, from !== undefined && (to === undefined || REPEAT_RANK[to] > REPEAT_RANK[from]),
        `${w.label}: sending it twice is now ${shown(to)}, was ${shown(from)}`);
    }
    const access = [a.op['x-zooza-access'] || {}, b.op['x-zooza-access'] || {}];
    const [had, has] = access.map((x) => x.groups || []);
    // One group of the list is enough, so only a list that gets shorter (or starts) shuts anyone out.
    for (const g of had.filter((x) => !has.includes(x))) report(w.at, `group-removed:${g}`, has.length > 0, `${w.label}: the access group \`${g}\` no longer allows it`);
    for (const g of has.filter((x) => !had.includes(x))) report(w.at, `group-added:${g}`, !had.length, `${w.label}: the access group \`${g}\` now allows it`);
    others(access[0], access[1], below(w, 'x-zooza-access', 'access'), ['groups']);
    others(a.op, b.op, w, ['operationId', 'parameters', 'requestBody', 'responses', 'x-zooza-repeat', 'x-zooza-access'], (k, from, to) => {
      if (k === 'x-zooza-callable') return to === false;
      if (k === 'x-zooza-sdk') return from !== undefined;
      return k === 'security';
    });
  }

  function wholeDocument() {
    const w = here('document', 'The API');
    others(before, after, w, ['openapi', 'info', 'paths', 'components', 'x-zooza-access-defaults', 'x-zooza-tiers', 'x-zooza-groups',
      'x-zooza-token-endpoint', 'x-zooza-error-codes'], (k) => ['servers', 'security'].includes(k));
    others({ version: (before.info || {}).version }, { version: (after.info || {}).version }, w, []);
    const schemes = [before, after].map((d) => (d.components || {}).securitySchemes || {});
    others(schemes[0], schemes[1], below(w, 'securitySchemes', 'authentication'), [], (k, from) => from !== undefined);

    // Limits: numbers, one or two levels deep. A lower one can stop a caller that fits today.
    const numbers = (node, prefix, out) => {
      for (const [k, v] of Object.entries(node || {})) {
        if (isObject(v)) numbers(v, `${prefix}/${k}`, out);
        else if (!isText(k)) out.set(`${prefix}/${k}`, v);
      }
      return out;
    };
    for (const k of ['x-zooza-access-defaults', 'x-zooza-tiers', 'x-zooza-token-endpoint']) {
      const was = numbers(before[k], k, new Map());
      const is = numbers(after[k], k, new Map());
      for (const at of new Set([...was.keys(), ...is.keys()])) {
        const [from, to] = [was.get(at), is.get(at)];
        if (from === to) continue;
        const limit = k !== 'x-zooza-access-defaults';
        report(`document/${at}`, `${short(from)}>${short(to)}`, limit && from !== undefined && (to === undefined || to < from),
          `The API: \`${at}\` is now ${shown(to)}, was ${shown(from)}`);
      }
    }
    const groups = [before['x-zooza-groups'] || {}, after['x-zooza-groups'] || {}];
    for (const g of union(...groups)) {
      if (groups.every((x) => x[g])) others(groups[0][g], groups[1][g], here(`document/group/${g}`, `The access group \`${g}\``), []);
      else report(`document/group/${g}`, groups[1][g] ? 'added' : 'removed', !groups[1][g], `The access group \`${g}\` is ${groups[1][g] ? 'new' : 'gone'}`);
    }
    const codes = [before, after].map((d) => Object.fromEntries((d['x-zooza-error-codes'] || []).map((c) => [c.code, c])));
    for (const c of union(...codes)) {
      const [was, is] = codes.map((x) => x[c]);
      const at = here(`document/error-code/${c}`, `The error code \`${c}\``);
      if (!was || !is) report(at.at, is ? 'added' : 'removed', !is, `${at.label} is ${is ? 'new' : 'gone'}`);
      else others(was, is, at, ['area'], (k) => k === 'name');
    }
  }

  wholeDocument();
  const a = operationsOf(before);
  const b = operationsOf(after);
  for (const id of new Set([...a.keys(), ...b.keys()])) {
    operation = id;
    const was = a.get(id);
    const is = b.get(id);
    if (!is) report(id, 'removed', true, `\`${id}\` (${was.call}) is gone`);
    else if (!was) report(id, 'added', false, `\`${id}\` (${is.call}) is new`);
    else {
      const w = here(id, `\`${id}\``);
      if (was.call !== is.call) report(id, `call:${short(was.call)}>${short(is.call)}`, true, `${w.label} is now ${is.call}, was ${was.call}`);
      marks(was, is, w);
      parameters(was, is, w);
      body(was, is, w);
      responses(was, is, w);
    }
  }
  return [...found.values()].sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
}

module.exports = { compareApiDocs, operationIds };
