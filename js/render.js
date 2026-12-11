/* Pure HTML builders for the home page. Works in the browser (globalThis.EmatilleRender) and in Node tests. */
(function (root) {
'use strict';

const IMPRINT_MAILTO = 'mailto:hello@ematille.com?subject=Tell%20me%20when%20Imprint%20launches';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const THUMBS = {
  scheme: '<div class="thumb th1" aria-hidden="true">Whose woods these are I think I <span class="hl r1">know</span>.<br>His house is in the village <span class="hl r1">though</span>;</div>',
  imprint: '<div class="thumb th2" aria-hidden="true"><div class="mb">Chapter<br>One</div><div class="mr"><div>CHAPTER ONE</div></div></div>',
  next: '<div class="thumb th3" aria-hidden="true">your idea here</div>',
};

function card(href, thumb, name, chip, chipClass, description, action) {
  return `<a class="tool" href="${escapeHtml(href)}">${thumb}<div class="tb"><div class="row"><h3>${escapeHtml(name)}</h3>` +
    `<span class="${chipClass}">${escapeHtml(chip)}</span></div><p>${escapeHtml(description)}</p><span class="go">${escapeHtml(action)}</span></div></a>`;
}

function renderToolCards(tools) {
  const cards = tools.map((t) => {
    const soon = t.status === 'soon';
    const href = soon && t.id === 'imprint' ? IMPRINT_MAILTO : t.href;
    return card(href, THUMBS[t.preview] || '', t.name, t.chip, soon ? 'chip soon' : 'chip', t.description, t.action);
  });
  cards.push(card('#vote', THUMBS.next, 'Next tool', 'You decide', 'chip',
    'The next thing gets built by vote. Tell me what would make writing easier for you.', 'Vote below'));
  return cards.join('');
}

function formatDate(d) {
  const m = /^(\d{4})-(\d{2})$/.exec(d);
  if (m) return `${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  return d === 'soon' ? 'Coming soon' : String(d);
}

function renderNews(items) {
  return items.map((it, i) => `<div class="${i === 0 ? 'ev hot' : 'ev'}"><time>${escapeHtml(formatDate(it.date))}</time>` +
    `<b>${escapeHtml(it.title)}</b><span>${escapeHtml(it.body)}</span></div>`).join('');
}

const api = { escapeHtml, renderToolCards, renderNews, IMPRINT_MAILTO };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EmatilleRender = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
