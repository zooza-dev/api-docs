/**
 * Publishes the partner changelog (spec DOC-20261231-002) from changelog/<year>/<id>.yaml:
 *   /changelog         the newest entries; the page reads older ones from the yearly feeds when they're needed
 *   /changelog/<id>    one page per entry
 *   the feeds          see scripts/lib/changelog-feeds.js; written with the build, and served by npm start
 */

const fs = require('fs');
const path = require('path');
const { loadChangelog } = require('../../scripts/lib/changelog');
const { publishedEntries, yearCounts, buildFeeds } = require('../../scripts/lib/changelog-feeds');
const { filtersFor, isUpcoming, todayUtc } = require('../../scripts/lib/changelog-view');

const ON_PAGE = 50;
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const COMPONENTS = '@site/src/components/Changelog';

/** { operationId: { method, path, tag } } of the current document, to link an entry's calls to the reference. */
function operationsOf(doc) {
  const found = {};
  for (const [at, item] of Object.entries(doc.paths || {})) {
    for (const method of METHODS) {
      const op = item[method];
      if (op) found[op.operationId] = { method: method.toUpperCase(), path: at, tag: (op.tags && op.tags[0]) || '' };
    }
  }
  return found;
}

function writeFiles(dir, files) {
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), text);
  }
}

module.exports = function changelogPlugin({ siteDir, siteConfig, generatedFilesDir }) {
  const dir = path.join(siteDir, 'changelog');
  const docFile = path.join(siteDir, 'static/zooza_api_v3.json');
  const site = siteConfig.url + siteConfig.baseUrl.replace(/\/$/, '');
  const devFeeds = path.join(generatedFilesDir, 'changelog-feeds');
  const production = process.env.NODE_ENV === 'production';

  return {
    name: 'changelog',

    getPathsToWatch: () => [`${dir}/**/*.yaml`, docFile],

    loadContent() {
      const { entries, errors } = loadChangelog(dir);
      if (errors.length && production) throw new Error(`The changelog has problems:\n  ${errors.join('\n  ')}`);
      // npm start leaves out what isn't finished, such as a new draft, and shows the rest.
      if (errors.length) console.warn(`[changelog] left out until corrected:\n  ${errors.join('\n  ')}`);
      const good = entries.filter(({ file }) => !errors.some((e) => e.startsWith(`${file}:`)));
      return {
        entries: publishedEntries(good.map(({ entry }) => entry), site),
        operations: operationsOf(JSON.parse(fs.readFileSync(docFile, 'utf8'))),
      };
    },

    async contentLoaded({ content: { entries, operations }, actions: { addRoute, createData } }) {
      const today = todayUtc();
      const upcoming = entries.filter((e) => isUpcoming(e, today));
      const newest = entries.filter((e) => !isUpcoming(e, today)).slice(0, ON_PAGE);
      const list = await createData('list.json', {
        today,
        total: entries.length,
        entries: [...upcoming, ...newest],
        years: yearCounts(entries),
        filters: filtersFor(entries),
        operations,
      });
      addRoute({ path: '/changelog/', component: `${COMPONENTS}/ListPage.js`, modules: { data: list }, exact: true });

      // Every route and data file adds to the script that each page of the site loads, so entries share one per month.
      const months = new Map();
      for (const entry of entries) {
        const month = entry.id.slice(0, 7);
        if (!months.has(month)) months.set(month, { today, entries: {}, operations: {} });
        const data = months.get(month);
        data.entries[entry.id] = entry;
        for (const id of entry.operations || []) if (operations[id]) data.operations[id] = operations[id];
      }
      for (const [month, value] of months) {
        const data = await createData(`${month}.json`, value);
        for (const id of Object.keys(value.entries)) {
          addRoute({ path: `/changelog/${id}/`, component: `${COMPONENTS}/EntryPage.js`, modules: { data }, exact: true });
        }
      }
      if (!production) writeFiles(devFeeds, buildFeeds(entries, site));
    },

    configureWebpack: () => (production ? {} : { devServer: { static: [{ directory: devFeeds, publicPath: siteConfig.baseUrl }] } }),

    postBuild({ outDir, content: { entries } }) {
      writeFiles(outDir, buildFeeds(entries, site));
    },
  };
};
