const test = require('node:test'); const assert = require('node:assert');
const fs = require('node:fs'); const path = require('node:path'); const vm = require('node:vm');

function runActivate(cacheNames) {
  const listeners = {}; const deleted = []; let unregistered = false;
  const self = {
    addEventListener: (t, f) => { listeners[t] = f; }, skipWaiting: () => {},
    registration: { unregister: async () => { unregistered = true; } },
    clients: { matchAll: async () => [] },
  };
  const caches = { keys: async () => cacheNames, delete: async (k) => { deleted.push(k); return true; } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8'), { self, caches });
  let p; listeners.activate({ waitUntil: (x) => { p = x; } });
  return p.then(() => ({ deleted, unregistered }));
}

test('retirement worker deletes only the old app caches, never the new one', async () => {
  const r = await runActivate(['scheme-app-v8', 'scheme-app-v9', 'scheme-app-v10', 'imprint-v1']);
  assert.deepStrictEqual(r.deleted.sort(), ['scheme-app-v8', 'scheme-app-v9']);
  assert.strictEqual(r.unregistered, true);
});
