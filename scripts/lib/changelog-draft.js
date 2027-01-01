/**
 * Drafts changelog records for differences between two API documents (spec DOC-20261231-002).
 *
 * The groups are a first guess at "one thing a partner would recognise". A person merges or splits them, and writes
 * the wording: title, summary and action stay empty, and the line `draft: true` makes changelog:check refuse the file.
 */

const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];
// Marks that a release tends to put on many operations at once: one subject each, whatever they're on.
const MARKS = [
  [/(^|\/)x-zooza-sdk:/, 'sdk-names'],
  [/(^|\/)x-zooza-repeat:/, 'sending-twice'],
  [/(^|\/)x-zooza-switch:/, 'switches'],
  [/(^|\/)always-there:/, 'fields-always-there'],
  [/(^|\/)(group-(added|removed):|x-zooza-access\/)/, 'access'],
  [/^document\/error-code\//, 'error-codes'],
  [/^document\//, 'whole-api'],
];

const slug = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The first tag of every operation, by id. */
function tagsOf(...docs) {
  const tags = new Map();
  for (const doc of docs) {
    for (const item of Object.values(doc.paths || {})) {
      for (const m of METHODS) if (item[m] && item[m].operationId) tags.set(item[m].operationId, (item[m].tags || [])[0]);
    }
  }
  return tags;
}

/** The field or parameter a difference is about, and the place it's in: schema/Class/response/name/added. */
function placeOf(key) {
  const parts = key.replace(/\/content-(added|removed):.*$/, '/content').split('/').slice(0, -1);
  while (parts.length && /^(\[\]|\{\}|<.*>)$/.test(parts.at(-1))) parts.pop();
  return { field: parts.at(-1), place: parts.slice(0, -1).join('/') };
}

/**
 * Groups differences by subject. Returns [{ subject, differences }].
 *   - marks: one group per kind of mark
 *   - fields that appear in the same several places belong together, such as a setting that can be sent and is returned
 *   - everything else: by the tag of its operation, so new calls and parameters of one area are together
 */
function groupDifferences(differences, tags) {
  const places = new Map();
  for (const { key } of differences) {
    const { field, place } = placeOf(key);
    if (!place) continue;
    if (!places.has(field)) places.set(field, new Set());
    places.get(field).add(place);
  }
  const groups = new Map();
  for (const d of differences) {
    const mark = MARKS.find(([re]) => re.test(d.key));
    const { field, place } = placeOf(d.key);
    const shared = place && places.get(field).size > 1 && [...places.get(field)].sort().join();
    const tag = slug(tags.get(d.operations[0]) || '') || 'api';
    const [id, subject] = mark ? [mark[1], mark[1]] : shared ? [`in ${shared}`, slug(field) || tag] : [`tag ${tag}`, tag];
    if (!groups.has(id)) groups.set(id, { subject, differences: [] });
    groups.get(id).differences.push(d);
  }
  return [...groups.values()];
}

function typeOf(differences) {
  const all = (re) => differences.every((d) => re.test(d.key));
  if (all(/\/(added|value-added:[^/]*)$/)) return 'added';
  if (all(/\/(removed|value-removed:[^/]*)$/)) return 'removed';
  if (all(/\/(added|deprecated:none>true)$/)) return 'deprecated';
  return 'changed';
}

function impactOf(differences) {
  if (differences.some((d) => d.breaking)) return 'breaking';
  return differences.some((d) => d.operations.includes(d.key.replace(/\/added$/, ''))) ? 'major' : 'minor';
}

// Plain in YAML when it's certainly read back as the same text.
const scalar = (s) => (/^[A-Za-z][\w./>-]*(:[\w.>+-]+)*$/.test(s) && !/^(true|false|null)$/i.test(s) ? s : JSON.stringify(s));

function draftText(id, date, differences) {
  const impact = impactOf(differences);
  const operations = [...new Set(differences.flatMap((d) => d.operations))].sort();
  return [
    '# Written by npm run changelog:draft. One record is one thing a partner would recognise, so merge or split drafts.',
    '# Write the texts for partners, check impact, type and dates, then delete these comments and the draft line.',
    'draft: true',
    `id: ${id}`,
    'title: ""',
    `impact: ${impact}`,
    `type: ${typeOf(differences)}`,
    'product: api',
    'api_version: v3',
    'audience: [server]',
    'stage: stable',
    `announced: ${date}`,
    `effective: ${date}`,
    ...(operations.length ? ['operations:', ...operations.map((o) => `  - ${scalar(o)}`)] : []),
    'summary: ""',
    ...(impact === 'breaking' ? ['action: ""'] : []),
    'covers:',
    ...differences.flatMap((d) => [`  # ${d.breaking ? 'Breaking. ' : ''}${d.text.replace(/\s+/g, ' ')}`, `  - ${scalar(d.key)}`]),
    '',
  ].join('\n');
}

/** Drafts for these differences: [{ id, text }]. `taken` says whether an id is in use; such a draft gets a number. */
function draftRecords(differences, docs, { date, taken = () => false }) {
  const used = new Set();
  return groupDifferences(differences, tagsOf(...docs)).map((group) => {
    const base = `${date}-${group.subject}`;
    let id = base;
    for (let i = 2; used.has(id) || taken(id); i++) id = `${base}-${i}`;
    used.add(id);
    return { id, text: draftText(id, date, group.differences) };
  });
}

module.exports = { draftRecords };
