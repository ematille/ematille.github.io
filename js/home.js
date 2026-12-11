/* Connects the data files (and, when loaded, the vote client) to the home page. */
(function () {
'use strict';
const R = window.EmatilleRender;
const $ = (id) => document.getElementById(id);
const FAIL = '<p class="loadfail">Couldn\'t load this right now. <a href="/scheme/">Open Scheme</a></p>';

async function loadJson(path) {
  const r = await fetch(path, { cache: 'no-cache' });
  if (!r.ok) throw new Error(path + ' ' + r.status);
  return r.json();
}

async function fill(id, path, render) {
  try { $(id).innerHTML = render(await loadJson(path)); } catch (e) { $(id).innerHTML = FAIL; }
}

fill('tool-cards', '/data/tools.json', R.renderToolCards);
fill('news-list', '/data/news.json', R.renderNews);
if (window.EmatilleVotes && window.EmatilleVotes.mount) window.EmatilleVotes.mount(document);
})();
