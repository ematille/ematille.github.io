// Request handling for the vote counter. Storage is injected as a Repo (see memory-repo.js / d1-repo.js).
// Privacy: the visitor's IP is only ever used inside voterHash(); it is never logged, stored or returned.

const MAX_BODY = 2048;
const MAX_SUGGESTION = 280;
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };

export function validateSuggestion(x) {
  const text = typeof x === 'string' ? x.trim() : '';
  if (!text) return { ok: false, error: 'empty' };
  if (text.length > MAX_SUGGESTION) return { ok: false, error: 'too_long' };
  return { ok: true, text };
}

export async function voterHash(secret, ip, scope, now) {
  const month = now.toISOString().slice(0, 7);
  const data = new TextEncoder().encode(`${secret}|${month}|${ip}|${scope}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

function corsHeaders(request, allowedOrigins) {
  const origin = request.headers.get('Origin');
  if (!origin || !allowedOrigins.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function isJson(request) {
  return (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase() === 'application/json';
}

async function readJson(request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return { status: 413 };
  try { return { body: JSON.parse(raw || '{}') }; } catch { return { status: 400 }; }
}

export async function handle(request, { repo, secret, adminToken, allowedOrigins }, now) {
  const cors = corsHeaders(request, allowedOrigins);
  const json = (status, data) => new Response(data === undefined ? null : JSON.stringify(data), { status, headers: Object.assign({}, JSON_HEADERS, cors) });
  const { pathname } = new URL(request.url);
  const ip = request.headers.get('CF-Connecting-IP') || '';

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

  if (request.method === 'GET' && pathname === '/ideas') return json(200, { ideas: await repo.listIdeas() });

  if (request.method === 'POST' && !isJson(request)) return json(415, { error: 'json_only' });
  if (request.method === 'POST' && pathname === '/vote') {
    const { body, status } = await readJson(request);
    if (status) return json(status, { error: status === 413 ? 'too_large' : 'bad_json' });
    const id = typeof body.id === 'string' ? body.id : '';
    const r = await repo.voteOnce(id, await voterHash(secret, ip, id, now), now.getTime());
    if (r.status === 'unknown') return json(404, { error: 'unknown_idea' });
    if (r.status === 'duplicate') return json(409, { error: 'already_voted' });
    return json(200, { id, votes: r.votes });
  }

  if (request.method === 'POST' && pathname === '/suggest') {
    const { body, status } = await readJson(request);
    if (status) return json(status, { error: status === 413 ? 'too_large' : 'bad_json' });
    const v = validateSuggestion(body.text);
    if (!v.ok) return json(400, { error: v.error });
    const r = await repo.addSuggestion(v.text, await voterHash(secret, ip, '_suggest', now), now.getTime());
    if (r === 'limited') return json(429, { error: 'limited' });
    return json(204);
  }

  if (request.method === 'GET' && pathname === '/admin/suggestions') {
    if (!adminToken || request.headers.get('Authorization') !== `Bearer ${adminToken}`) return json(401, { error: 'unauthorized' });
    return json(200, { suggestions: await repo.listSuggestions() });
  }

  return json(404, { error: 'not_found' });
}
