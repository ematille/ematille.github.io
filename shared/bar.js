/* Shared ematille top bar for tool pages. Usage:
     <div id="ematille-bar" data-tool="scheme"></div>
     <link rel="stylesheet" href="/shared/bar.css"><script src="/shared/bar.js" defer></script>
   Self-contained (no other scripts needed). If anything fails, the bar stays empty and hidden. */
(function (root) {
'use strict';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function renderBar(tools, currentId) {
  if (!Array.isArray(tools) || !tools.length) return '';
  const current = tools.find((t) => t.id === currentId);
  const items = tools.map((t) => {
    const here = t.id === currentId;
    return `<li><a href="${esc(t.href)}"${here ? ' aria-current="page"' : ''}><b>${esc(t.name)}</b><span>${esc(t.tagline)}${t.status === 'soon' ? ' · coming soon' : ''}</span></a></li>`;
  }).join('');
  return `<nav class="emb" aria-label="ematille tools"><a class="emb-home" href="/"><i aria-hidden="true"></i>ematille</a>` +
    `<details class="emb-switch"><summary>${current ? esc(current.name) : 'Tools'}</summary>` +
    `<ul>${items}<li class="emb-all"><a href="/#tools">All tools →</a></li></ul></details></nav>`;
}

async function mount(doc) {
  const el = doc.getElementById('ematille-bar');
  if (!el) return;
  try {
    const r = await root.fetch('/data/tools.json', { cache: 'no-cache' });
    if (!r.ok) return;
    el.innerHTML = renderBar(await r.json(), el.dataset.tool || '');
    const d = el.querySelector('details');
    if (d) doc.addEventListener('click', (e) => { if (!d.contains(e.target)) d.open = false; });
  } catch (e) { /* leave the bar empty */ }
}

const api = { renderBar, mount };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else { root.EmatilleBar = api; mount(root.document); }
})(typeof globalThis !== 'undefined' ? globalThis : this);
