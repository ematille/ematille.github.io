const test = require('node:test'); const assert = require('node:assert');
const B = require('../shared/bar.js');
const tools = require('../data/tools.json');

test('marks current tool', () => {
  const html = B.renderBar(tools, 'scheme');
  assert.ok(/<a [^>]*href="\/scheme\/"[^>]*aria-current="page"/.test(html));
  assert.ok(!/href="\/imprint\/"[^>]*aria-current/.test(html));
  assert.ok(/<summary[^>]*>[^]*Scheme[^]*<\/summary>/.test(html));
});

test('lists all tools and all-tools link', () => {
  const html = B.renderBar(tools, 'scheme');
  assert.ok(html.includes('href="/"'));
  assert.ok(html.includes('href="/imprint/"'));
  assert.ok(html.includes('href="/#tools"'));
  assert.ok(html.includes('All tools'));
});

test('render with no tools returns empty', () => {
  assert.strictEqual(B.renderBar([], 'scheme'), '');
  assert.strictEqual(B.renderBar(null, 'scheme'), '');
});

test('unknown current id still renders', () => {
  const html = B.renderBar(tools, 'nope');
  assert.ok(html.includes('href="/scheme/"'));
  assert.ok(!html.includes('aria-current'));
});

test('escapes tool names', () => {
  const html = B.renderBar([{ id: 'x', name: '<i>x</i>', href: '/x/', tagline: 't', status: 'live' }], 'x');
  assert.ok(html.includes('&lt;i&gt;x&lt;/i&gt;'));
});
