const test = require('node:test'); const assert = require('node:assert');
const R = require('../js/render.js');
const tools = require('../data/tools.json');
const MAILTO = 'mailto:hello@ematille.com?subject=Tell%20me%20when%20Imprint%20launches';

const soonImprint = tools.map((t) => (t.id === 'imprint' ? Object.assign({}, t, { status: 'soon', chip: 'Coming soon' }) : t));

test('escapes html', () => {
  assert.strictEqual(R.escapeHtml('<img src=x onerror="a">&\''), '&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;');
});

test('renders a card per tool plus next', () => {
  const html = R.renderToolCards(tools);
  assert.strictEqual((html.match(/class="tool"/g) || []).length, 3);
  assert.ok(html.includes('href="/scheme/"'));
  assert.ok(R.renderToolCards(soonImprint).includes('Coming soon'));
  assert.ok(html.includes('href="#vote"'));
});

test('soon tool uses the email link', () => {
  const html = R.renderToolCards(soonImprint);
  assert.ok(html.includes(`href="${MAILTO}"`));
  assert.ok(!html.includes('href="/imprint/"'));
});

test('live Imprint links to its page', () => {
  const html = R.renderToolCards(tools);
  assert.ok(html.includes('href="/imprint/"'));
  assert.ok(!html.includes(MAILTO));
  assert.ok(html.includes('Open Imprint'));
});

test('tool fields are escaped', () => {
  const html = R.renderToolCards([Object.assign({}, tools[0], { name: '<b>x</b>' })]);
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
  assert.ok(!html.includes('<b>x</b>'));
});

test('news formats dates', () => {
  const html = R.renderNews(require('../data/news.json').concat([{ date: 'soon', title: 'Next', body: 'x' }]));
  assert.ok(html.includes('Dec 2026'));
  assert.ok(html.includes('Coming soon'));
  assert.ok(/class="ev hot"[^]*?Dec 2026/.test(html));
  assert.strictEqual((html.match(/class="ev hot"/g) || []).length, 1);
});
