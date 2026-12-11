/* "What should I build next?" — client for the vote Worker, the renderer, and the page wiring.
   Works in the browser (globalThis.EmatilleVotes) and in Node tests. */
(function (root) {
'use strict';

const R = (typeof module !== 'undefined' && module.exports) ? require('./render.js') : root.EmatilleRender;
const COLORS = ['coral', 'blue', 'sage'];
const KEY = (id) => 'ematille.voted.' + id;
const FALLBACK = '<p class="fallback">Votes can\'t load right now. <a href="mailto:hello@ematille.com?subject=Tool%20idea">Suggest an idea by email</a></p>';

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

function createVotesClient({ base, fetch, storage, timeoutMs = 4000 }) {
  const call = (path, opts) => withTimeout(fetch(base + path, opts), timeoutMs);
  const post = (path, body) => call(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const mark = (id) => { try { storage.setItem(KEY(id), '1'); } catch (e) { /* private mode: server still blocks repeats */ } };
  return {
    async list() {
      const r = await call('/ideas', { method: 'GET' });
      if (!r.ok) throw new Error('ideas ' + r.status);
      return (await r.json()).ideas;
    },
    async vote(id) {
      const r = await post('/vote', { id });
      if (r.status === 200) { mark(id); return r.json(); }
      if (r.status === 409) { mark(id); return { error: 'already_voted' }; }
      throw new Error('vote ' + r.status);
    },
    async suggest(text) {
      const r = await post('/suggest', { text });
      if (r.status !== 204) throw new Error('suggest ' + r.status);
    },
    hasVoted(id) {
      try { return storage.getItem(KEY(id)) === '1'; } catch (e) { return false; }
    },
  };
}

function safeStorage(root) {
  try { const s = root.localStorage; s.getItem('ematille.probe'); return s; }
  catch (e) { return { getItem: () => null, setItem: () => {} }; }
}

function renderVotes(ideas, voted) {
  if (!ideas) return FALLBACK;
  if (!ideas.length) return '<p class="fallback">No ideas up for a vote yet. Suggest one below.</p>';
  ideas = ideas.map((i) => Object.assign({}, i, { votes: Math.max(0, Math.floor(Number(i.votes))) || 0 }));
  const top = Math.max(...ideas.map((i) => i.votes));
  return ideas.map((i) => {
    const pct = i.votes > 0 ? Math.max(4, Math.round((i.votes / top) * 100)) : 0;
    const color = COLORS.includes(i.color) ? i.color : 'sage';
    const name = R.escapeHtml(i.name);
    const on = voted.has(i.id);
    const btn = `<button class="up" type="button" data-id="${R.escapeHtml(i.id)}" aria-pressed="${on}"${on ? ' disabled' : ''} ` +
      `aria-label="${on ? 'Voted for' : 'Vote for'} ${name}">${on ? '✓' : '▲'}<small>${i.votes}</small></button>`;
    return `<div class="vote">${btn}<div><div class="name">${name}</div><div class="bar"><i class="c-${color}" data-pct="${pct}"></i></div></div></div>`;
  }).join('');
}

function mount(doc) {
  const meta = doc.querySelector('meta[name="ematille-votes"]');
  const base = meta ? meta.getAttribute('content').replace(/\/$/, '') : '';
  const list = doc.getElementById('vote-list'), form = doc.getElementById('suggest-form'), msg = doc.getElementById('suggest-msg');
  if (!list) return;
  if (!base || base === 'https://votes.invalid') { list.innerHTML = FALLBACK; if (form) form.hidden = true; return; }
  const client = createVotesClient({ base, fetch: root.fetch.bind(root), storage: safeStorage(root) });
  let ideas = [];
  const draw = () => {
    list.innerHTML = renderVotes(ideas, new Set(ideas.filter((i) => client.hasVoted(i.id)).map((i) => i.id)));
    list.querySelectorAll('.bar i').forEach((el) => { el.style.width = el.dataset.pct + '%'; });
  };
  client.list().then((xs) => { ideas = xs; draw(); }, () => { list.innerHTML = FALLBACK; });
  list.addEventListener('click', async (e) => {
    const b = e.target.closest('button.up');
    if (!b || b.disabled) return;
    b.disabled = true;
    try {
      const r = await client.vote(b.dataset.id);
      if (r.votes !== undefined) ideas = ideas.map((i) => (i.id === r.id ? Object.assign({}, i, { votes: r.votes }) : i));
      draw();
    } catch (err) { b.disabled = false; }
  });
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = form.querySelector('input'), button = form.querySelector('button');
    const text = input.value.trim();
    if (!text) { msg.textContent = 'Type an idea first.'; return; }
    button.disabled = true;
    try { await client.suggest(text); input.value = ''; msg.textContent = 'Thanks, I\'ll read it.'; }
    catch (err) { msg.textContent = 'That didn\'t send. Try email instead: hello@ematille.com'; }
    button.disabled = false;
  });
}

const api = { createVotesClient, renderVotes, mount, safeStorage };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EmatilleVotes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
