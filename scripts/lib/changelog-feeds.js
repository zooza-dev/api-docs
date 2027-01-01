/**
 * The published changelog (spec DOC-20261231-002), made from the records:
 *   /changelog.json                      format version 1: the newest 100 entries, and links to the yearly files
 *   /changelog/<year>.json               every entry announced in that year
 *   /changelog/atom.xml                  Atom: the newest 100 entries
 *   /changelog/breaking-and-major.xml    Atom: the newest 100 breaking and major ones
 *
 * The JSON format is a contract: notifications and partners read it. It changes only by addition, and an entry's id
 * and url never change. Entries go through forPublishing, so notes for ourselves never get here.
 */

const { forPublishing } = require('./changelog');
const { LABELS, byNewest, formatDate, parts, plain } = require('./changelog-view');

const FORMAT_VERSION = 1;
const NEWEST = 100;
const TITLE = 'Zooza changelog';
const ATOM_FEEDS = [
  { path: 'changelog/atom.xml', title: TITLE, has: () => true },
  { path: 'changelog/breaking-and-major.xml', title: `${TITLE}: breaking and major changes`, has: (e) => e.impact !== 'minor' },
];

/** The records as they are published, newest first, with absolute links. `site` is the address without a slash at the end. */
function publishedEntries(records, site) {
  return records
    .map((record) => {
      const entry = { ...forPublishing(record), url: `${site}/changelog/${record.id}/` };
      // The site's pages end with a slash.
      if (entry.details) entry.details = site + entry.details.replace(/^[^#]+/, '$&/');
      return entry;
    })
    .sort(byNewest);
}

/** [{ year, entries }], newest first. */
function yearCounts(entries) {
  const counts = new Map();
  for (const e of entries) counts.set(e.announced.slice(0, 4), (counts.get(e.announced.slice(0, 4)) || 0) + 1);
  return [...counts].map(([year, n]) => ({ year: Number(year), entries: n })).sort((a, b) => b.year - a.year);
}

const escapeXml = (text) =>
  text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const html = (text) => parts(text).map((p) => (p.code ? `<code>${escapeXml(p.text)}</code>` : escapeXml(p.text))).join('');

function entryHtml(e) {
  const effective = e.effective ? `in effect from ${formatDate(e.effective)}` : 'no date set yet';
  return [
    `<p>${LABELS.impact[e.impact]} change, ${LABELS.product[e.product]}, ${effective}.</p>`,
    `<p>${html(e.summary)}</p>`,
    e.action && `<p><strong>What to do:</strong> ${html(e.action)}</p>`,
    e.details && `<p><a href="${escapeXml(e.details)}">More about this change</a></p>`,
  ].filter(Boolean).join('');
}

function atom({ path, title, has }, entries, site) {
  const list = entries.filter(has).slice(0, NEWEST);
  const time = (date) => `${date}T00:00:00Z`;
  const self = `${site}/${path}`;
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">',
    `  <id>${escapeXml(self)}</id>`,
    `  <title>${escapeXml(title)}</title>`,
    `  <updated>${time(list.length ? list[0].announced : '2026-11-22')}</updated>`,
    '  <author><name>Zooza</name></author>',
    `  <link rel="self" type="application/atom+xml" href="${escapeXml(self)}"/>`,
    `  <link rel="alternate" type="text/html" href="${escapeXml(`${site}/changelog/`)}"/>`,
    ...list.flatMap((e) => [
      '  <entry>',
      `    <id>${escapeXml(e.url)}</id>`,
      `    <title>${escapeXml(plain(e.title))}</title>`,
      `    <updated>${time(e.announced)}</updated>`,
      `    <link rel="alternate" type="text/html" href="${escapeXml(e.url)}"/>`,
      `    <category term="${e.impact}"/>`,
      `    <category term="${e.product}"/>`,
      `    <content type="html">${escapeXml(entryHtml(e))}</content>`,
      '  </entry>',
    ]),
    '</feed>',
    '',
  ].join('\n');
}

/** Every feed as { path: text }, from publishedEntries. */
function buildFeeds(entries, site) {
  const json = (value) => `${JSON.stringify(value, null, 1)}\n`;
  const years = yearCounts(entries);
  const files = {
    'changelog.json': json({
      format_version: FORMAT_VERSION,
      title: TITLE,
      url: `${site}/changelog/`,
      entries: entries.slice(0, NEWEST),
      years: years.map((y) => ({ ...y, url: `${site}/changelog/${y.year}.json` })),
    }),
  };
  for (const { year } of years) {
    files[`changelog/${year}.json`] = json({ format_version: FORMAT_VERSION, year, entries: entries.filter((e) => e.announced.startsWith(`${year}-`)) });
  }
  for (const feed of ATOM_FEEDS) files[feed.path] = atom(feed, entries, site);
  return files;
}

module.exports = { publishedEntries, yearCounts, buildFeeds, ATOM_FEEDS };
