/**
 * The SDK methods, read from the names in the /v3 document (x-zooza-sdk, spec DOC-20261231-001). Used by the
 * <SdkMethods /> table and by its Markdown version in llms-full.txt, so neither can go stale.
 */
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function sdkMethods(doc) {
  const deref = (n) => (n && n.$ref ? n.$ref.split('/').slice(1).reduce((a, k) => a[k], doc) : n);
  const rows = [];
  for (const [path, item] of Object.entries(doc.paths || {})) {
    for (const method of METHODS) {
      const op = item[method];
      const name = op && op['x-zooza-sdk'];
      // The SDK requests tokens itself.
      if (!name || name.resource === 'auth') continue;
      const pages = ['paged', 'registrations'].includes(name.list) && (op.parameters || []).map(deref).some((p) => p.in === 'query' && p.name === 'page');
      rows.push({
        name: `${name.resource}.${name.method}`,
        all: pages ? `${name.resource}.${name.method.replace(/^list/, 'listAll')}` : null,
        tag: (op.tags && op.tags[0]) || '',
        summary: op.summary || '',
        method: method.toUpperCase(),
        path,
      });
    }
  }
  const order = (doc.tags || []).map((t) => t.name);
  return rows.sort((a, b) => order.indexOf(a.tag) - order.indexOf(b.tag));
}

module.exports = { sdkMethods };
