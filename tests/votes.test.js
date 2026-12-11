const test = require('node:test'); const assert = require('node:assert');
const V = require('../js/votes.js');

const memStorage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const IDEAS = [{ id: 'cover', name: 'Cover designer', color: 'coral', votes: 4 }, { id: 'words', name: 'Word count', color: 'blue', votes: 1 }];

test('list returns ideas', async () => {
  const c = V.createVotesClient({ base: 'https://v.example', fetch: async (url) => { assert.strictEqual(url, 'https://v.example/ideas'); return resp(200, { ideas: IDEAS }); }, storage: memStorage() });
  assert.deepStrictEqual(await c.list(), IDEAS);
});

test('list failure renders fallback', async () => {
  const c = V.createVotesClient({ base: 'https://v.example', fetch: async () => { throw new Error('offline'); }, storage: memStorage() });
  await assert.rejects(c.list());
  const html = V.renderVotes(null, new Set());
  assert.ok(html.includes('Suggest an idea by email'));
  assert.ok(html.includes('mailto:hello@ematille.com?subject=Tool%20idea'));
});

test('list times out after 4s', async () => {
  const c = V.createVotesClient({ base: 'https://v.example', fetch: () => new Promise(() => {}), storage: memStorage(), timeoutMs: 10 });
  await assert.rejects(c.list());
});

test('vote stores voted on 200', async () => {
  const st = memStorage();
  const c = V.createVotesClient({ base: 'https://v.example', fetch: async (url, opts) => { assert.strictEqual(opts.method, 'POST'); assert.deepStrictEqual(JSON.parse(opts.body), { id: 'cover' }); return resp(200, { id: 'cover', votes: 5 }); }, storage: st });
  assert.deepStrictEqual(await c.vote('cover'), { id: 'cover', votes: 5 });
  assert.strictEqual(c.hasVoted('cover'), true);
  assert.strictEqual(st.getItem('ematille.voted.cover'), '1');
});

test('already_voted marks voted', async () => {
  const c = V.createVotesClient({ base: 'https://v.example', fetch: async () => resp(409, { error: 'already_voted' }), storage: memStorage() });
  assert.deepStrictEqual(await c.vote('cover'), { error: 'already_voted' });
  assert.strictEqual(c.hasVoted('cover'), true);
  const html = V.renderVotes(IDEAS, new Set(['cover']));
  const btn = html.match(/<button[^>]*data-id="cover"[^>]*>[^]*?<\/button>/)[0];
  assert.ok(btn.includes('aria-pressed="true"'));
  assert.ok(btn.includes('Voted'));
  assert.ok(btn.includes('disabled'));
});

test('vote failure throws and does not mark voted', async () => {
  const c = V.createVotesClient({ base: 'https://v.example', fetch: async () => resp(500, {}), storage: memStorage() });
  await assert.rejects(c.vote('cover'));
  assert.strictEqual(c.hasVoted('cover'), false);
});

test('suggest posts text', async () => {
  let sent;
  const c = V.createVotesClient({ base: 'https://v.example', fetch: async (url, opts) => { sent = [url, JSON.parse(opts.body)]; return resp(204); }, storage: memStorage() });
  await c.suggest('A cover designer');
  assert.deepStrictEqual(sent, ['https://v.example/suggest', { text: 'A cover designer' }]);
});

test('suggest failure throws', async () => {
  const c = V.createVotesClient({ base: 'https://v.example', fetch: async () => resp(429, { error: 'limited' }), storage: memStorage() });
  await assert.rejects(c.suggest('x'));
});

test('escapes idea names', () => {
  const html = V.renderVotes([{ id: 'x"', name: '<img src=x onerror=alert(1)>', color: 'sage', votes: 0 }], new Set());
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('data-id="x&quot;"'));
});

test('zero votes shows empty bars', () => {
  const html = V.renderVotes([{ id: 'a', name: 'A', color: 'sage', votes: 0 }], new Set());
  assert.ok(html.includes('data-pct="0"'));
});

test('bars scale to the top idea with a 4% floor', () => {
  const html = V.renderVotes([{ id: 'a', name: 'A', color: 'coral', votes: 100 }, { id: 'b', name: 'B', color: 'blue', votes: 1 }], new Set());
  assert.ok(html.includes('data-pct="100"'));
  assert.ok(html.includes('data-pct="4"'));
});

test('empty list message', () => {
  assert.ok(V.renderVotes([], new Set()).includes('No ideas up for a vote yet. Suggest one below.'));
});

test('unknown color falls back to sage', () => {
  assert.ok(V.renderVotes([{ id: 'a', name: 'A', color: 'red;x', votes: 1 }], new Set()).includes('class="c-sage"'));
});

test('safeStorage survives a browser that blocks site storage', () => {
  const root = {}; Object.defineProperty(root, 'localStorage', { get() { throw new Error('SecurityError'); } });
  const st = V.safeStorage(root);
  assert.strictEqual(st.getItem('x'), null);
  st.setItem('x', '1');
});

test('vote counts are coerced to numbers', () => {
  const html = V.renderVotes([{ id: 'a', name: 'A', color: 'sage', votes: '<b>5</b>' }], new Set());
  assert.ok(!html.includes('<b>'));
});
