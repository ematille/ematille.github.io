import test from 'node:test';
import assert from 'node:assert';
import { handle, validateSuggestion, voterHash } from '../src/logic.js';
import { createMemoryRepo } from '../src/memory-repo.js';

const IDEAS = [
  { id: 'cover', name: 'Cover designer', color: 'coral', sort: 1 },
  { id: 'words', name: 'Word-count tracker', color: 'blue', sort: 2 },
];
const NOW = new Date('2026-12-11T12:00:00Z');
const env = (repo) => ({ repo, secret: 's3cret', adminToken: 'admintok', allowedOrigins: ['https://ematille.com', 'http://localhost:8080'] });
const req = (method, path, { body, ip = '1.2.3.4', origin = 'https://ematille.com', headers = {} } = {}) =>
  new Request('https://votes.example' + path, {
    method, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
    headers: Object.assign({ 'CF-Connecting-IP': ip, Origin: origin, 'Content-Type': 'application/json' }, headers),
  });
const fresh = () => env(createMemoryRepo(IDEAS));

test('lists ideas with zero votes', async () => {
  const r = await handle(req('GET', '/ideas'), fresh(), NOW);
  assert.strictEqual(r.status, 200);
  const { ideas } = await r.json();
  assert.strictEqual(ideas.length, 2);
  assert.ok(ideas.every((i) => i.votes === 0));
  assert.deepStrictEqual(ideas.map((i) => i.id), ['cover', 'words']);
});

test('vote counts once', async () => {
  const r = await handle(req('POST', '/vote', { body: { id: 'cover' } }), fresh(), NOW);
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(await r.json(), { id: 'cover', votes: 1 });
});

test('duplicate vote is rejected', async () => {
  const e = fresh();
  await handle(req('POST', '/vote', { body: { id: 'cover' } }), e, NOW);
  const r = await handle(req('POST', '/vote', { body: { id: 'cover' } }), e, NOW);
  assert.strictEqual(r.status, 409);
  assert.deepStrictEqual(await r.json(), { error: 'already_voted' });
  const { ideas } = await (await handle(req('GET', '/ideas'), e, NOW)).json();
  assert.strictEqual(ideas.find((i) => i.id === 'cover').votes, 1);
});

test('same ip can vote on another idea', async () => {
  const e = fresh();
  await handle(req('POST', '/vote', { body: { id: 'cover' } }), e, NOW);
  const r = await handle(req('POST', '/vote', { body: { id: 'words' } }), e, NOW);
  assert.strictEqual(r.status, 200);
});

test('unknown idea', async () => {
  const r = await handle(req('POST', '/vote', { body: { id: 'nope' } }), fresh(), NOW);
  assert.strictEqual(r.status, 404);
  assert.deepStrictEqual(await r.json(), { error: 'unknown_idea' });
});

test('hash is stable within a month and changes next month', async () => {
  const a = await voterHash('s', '1.2.3.4', 'cover', new Date('2026-12-01T00:00:00Z'));
  const b = await voterHash('s', '1.2.3.4', 'cover', new Date('2026-12-31T23:00:00Z'));
  const c = await voterHash('s', '1.2.3.4', 'cover', new Date('2027-01-01T00:00:00Z'));
  assert.strictEqual(a, b);
  assert.notStrictEqual(a, c);
  assert.match(a, /^[0-9a-f]{32}$/);
});

test('hash contains no ip', async () => {
  const h = await voterHash('s', '1.2.3.4', 'cover', NOW);
  assert.ok(!h.includes('1.2.3.4'));
});

test('suggestion validation', () => {
  assert.deepStrictEqual(validateSuggestion('  '), { ok: false, error: 'empty' });
  assert.deepStrictEqual(validateSuggestion(undefined), { ok: false, error: 'empty' });
  assert.deepStrictEqual(validateSuggestion('x'.repeat(281)), { ok: false, error: 'too_long' });
  assert.deepStrictEqual(validateSuggestion(' ' + 'x'.repeat(280) + ' '), { ok: true, text: 'x'.repeat(280) });
});

test('suggest stores text and returns 204', async () => {
  const e = fresh();
  const r = await handle(req('POST', '/suggest', { body: { text: 'A cover designer' } }), e, NOW);
  assert.strictEqual(r.status, 204);
  const s = await e.repo.listSuggestions();
  assert.strictEqual(s[0].text, 'A cover designer');
});

test('suggest rejects empty with 400', async () => {
  const r = await handle(req('POST', '/suggest', { body: { text: ' ' } }), fresh(), NOW);
  assert.strictEqual(r.status, 400);
  assert.deepStrictEqual(await r.json(), { error: 'empty' });
});

test('suggestions limited to 10 per month', async () => {
  const e = fresh();
  for (let i = 0; i < 10; i++) assert.strictEqual((await handle(req('POST', '/suggest', { body: { text: 'idea ' + i } }), e, NOW)).status, 204);
  const r = await handle(req('POST', '/suggest', { body: { text: 'one more' } }), e, NOW);
  assert.strictEqual(r.status, 429);
  assert.deepStrictEqual(await r.json(), { error: 'limited' });
});

test('admin needs token', async () => {
  const e = fresh();
  await handle(req('POST', '/suggest', { body: { text: 'secret idea' } }), e, NOW);
  assert.strictEqual((await handle(req('GET', '/admin/suggestions'), e, NOW)).status, 401);
  assert.strictEqual((await handle(req('GET', '/admin/suggestions', { headers: { Authorization: 'Bearer wrong' } }), e, NOW)).status, 401);
  const r = await handle(req('GET', '/admin/suggestions', { headers: { Authorization: 'Bearer admintok' } }), e, NOW);
  assert.strictEqual(r.status, 200);
  const { suggestions } = await r.json();
  assert.strictEqual(suggestions[0].text, 'secret idea');
  assert.ok(!('hash' in suggestions[0]));
});

test('cors only for allowed origins', async () => {
  const ok = await handle(req('GET', '/ideas'), fresh(), NOW);
  assert.strictEqual(ok.headers.get('Access-Control-Allow-Origin'), 'https://ematille.com');
  const bad = await handle(req('GET', '/ideas', { origin: 'https://evil.example' }), fresh(), NOW);
  assert.strictEqual(bad.headers.get('Access-Control-Allow-Origin'), null);
});

test('options preflight', async () => {
  const r = await handle(req('OPTIONS', '/vote'), fresh(), NOW);
  assert.strictEqual(r.status, 204);
  assert.ok(r.headers.get('Access-Control-Allow-Methods').includes('POST'));
});

test('large body rejected', async () => {
  const r = await handle(req('POST', '/suggest', { body: JSON.stringify({ text: 'x'.repeat(3000) }) }), fresh(), NOW);
  assert.strictEqual(r.status, 413);
});

test('bad json is a 400', async () => {
  const r = await handle(req('POST', '/vote', { body: '{nope' }), fresh(), NOW);
  assert.strictEqual(r.status, 400);
});

test('unknown route is 404', async () => {
  const r = await handle(req('GET', '/nothing'), fresh(), NOW);
  assert.strictEqual(r.status, 404);
});

test('prune forgets old hashes', async () => {
  const repo = createMemoryRepo(IDEAS);
  const t0 = Date.parse('2026-10-01T00:00:00Z');
  await repo.voteOnce('cover', 'h1', t0);
  for (let i = 0; i < 10; i++) await repo.addSuggestion('old idea ' + i, 'h2', t0);
  assert.strictEqual(await repo.addSuggestion('blocked', 'h2', t0), 'limited');
  await repo.prune(t0 + 1);
  assert.strictEqual((await repo.voteOnce('cover', 'h1', t0 + 2)).status, 'ok');
  assert.strictEqual(await repo.addSuggestion('allowed again', 'h2', t0 + 2), 'ok');
  assert.strictEqual((await repo.listSuggestions()).length, 11);
});

test('POST without a JSON content type is refused (blocks cross-site simple requests)', async () => {
  const e = fresh();
  const r = await handle(req('POST', '/vote', { body: { id: 'cover' }, headers: { 'Content-Type': 'text/plain' } }), e, NOW);
  assert.strictEqual(r.status, 415);
});
