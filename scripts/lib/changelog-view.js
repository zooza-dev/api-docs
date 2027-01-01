/**
 * What the changelog page does with published entries (spec DOC-20261231-002): order, filters, search and the address.
 * Runs in the build and in the browser, so it uses nothing from Node.
 */

// The filters, in the order of the page, with the words for every value a record can have.
const LABELS = {
  impact: { breaking: 'Breaking', major: 'Major', minor: 'Minor' },
  product: { api: 'API', 'sdk-js': 'JavaScript SDK', widgets: 'Widgets', mcp: 'MCP server', webhooks: 'Webhooks', console: 'Developer console' },
  api_version: { v3: 'v3', v4: 'v4' },
  audience: { server: 'Servers', staff: 'Staff', customer: 'Customers', public: 'Public' },
  stage: { edge: 'Edge', stable: 'Stable' },
};
const FILTER_NAMES = { impact: 'Impact', product: 'Product', api_version: 'API version', audience: 'Audience', stage: 'Stage' };
const TYPE_LABELS = { added: 'Added', changed: 'Changed', deprecated: 'Deprecated', removed: 'Removed', fixed: 'Fixed' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 2026-12-31 → 31 December 2026, the same in the build and in every browser. */
function formatDate(date) {
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

const todayUtc = () => new Date().toISOString().slice(0, 10);

/** Not in effect yet, or announced without a date. */
const isUpcoming = (entry, today) => !entry.effective || entry.effective > today;

/** A record's text without the backticks around code. */
const plain = (text) => text.replace(/`/g, '');

/** A record's text as [{ code, text }]. Code in backticks is the only markup records use. */
const parts = (text) =>
  text
    .split(/`([^`]+)`/)
    .map((t, i) => ({ code: i % 2 === 1, text: t }))
    .filter((p) => p.text);

const IMPACT_ORDER = Object.keys(LABELS.impact);
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Newest first; within a day what matters most, then by id. */
const byNewest = (a, b) =>
  compare(b.announced, a.announced) || IMPACT_ORDER.indexOf(a.impact) - IMPACT_ORDER.indexOf(b.impact) || compare(a.id, b.id);

/** What comes first, first; without a date last. */
const byEffective = (a, b) => compare(a.effective || '9999', b.effective || '9999') || byNewest(a, b);

const valuesOf = (entry, key) => (entry[key] === undefined ? [] : [entry[key]].flat());

/** The filters worth showing: [{ key, name, values }], only those with more than one value in the entries. */
function filtersFor(entries) {
  return Object.keys(LABELS)
    .map((key) => {
      const used = new Set(entries.flatMap((e) => valuesOf(e, key)));
      return { key, name: FILTER_NAMES[key], values: Object.keys(LABELS[key]).filter((v) => used.has(v)) };
    })
    .filter((f) => f.values.length > 1);
}

/** The filters and the search of an address. What the page doesn't offer is ignored: nobody could see or undo it. */
function readQuery(search, filters) {
  const params = new URLSearchParams(search);
  const query = { q: params.get('q') || '' };
  for (const { key, values } of filters) query[key] = values.includes(params.get(key)) ? params.get(key) : '';
  return query;
}

/** The address's query with the filters and the search in it. Parameters of others stay. */
function writeQuery(search, query) {
  const params = new URLSearchParams(search);
  for (const key of ['q', ...Object.keys(LABELS)]) {
    const value = (query[key] || '').trim();
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const text = params.toString();
  return text && `?${text}`;
}

const isFiltered = (query) => Object.values(query).some((v) => v.trim());

/** The entries that have the chosen values, and every word of the search in their title, summary or action. */
function filterEntries(entries, query) {
  const words = plain(query.q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const chosen = Object.keys(LABELS).filter((key) => query[key]);
  return entries.filter((e) => {
    if (!chosen.every((key) => valuesOf(e, key).includes(query[key]))) return false;
    if (!words.length) return true;
    const text = plain([e.title, e.summary, e.action || ''].join('\n')).toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

/**
 * The yearly files to read before `count` entries can be shown, newest first. `years` is [{ year, entries }], where
 * `entries` is how many that year has; `known` are the entries already here.
 */
function yearsToLoad(years, known, count) {
  const have = new Map();
  for (const e of known) have.set(e.announced.slice(0, 4), (have.get(e.announced.slice(0, 4)) || 0) + 1);
  let newer = 0;
  return years
    .filter(({ entries }) => {
      const needed = newer < count;
      newer += entries;
      return needed;
    })
    .filter(({ year, entries }) => (have.get(String(year)) || 0) < entries)
    .map(({ year }) => year);
}

module.exports = {
  LABELS, TYPE_LABELS, formatDate, todayUtc, isUpcoming, plain, parts, byNewest, byEffective,
  filtersFor, readQuery, writeQuery, isFiltered, filterEntries, yearsToLoad,
};
