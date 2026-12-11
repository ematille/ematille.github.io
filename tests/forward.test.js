const test = require('node:test'); const assert = require('node:assert');
const { forwardUrl } = require('../js/forward.js');

test('keeps query and hash', () => {
  assert.strictEqual(forwardUrl({ pathname: '/app/', search: '?x=1', hash: '#n' }, '/scheme/app/', 'moved=1'), '/scheme/app/?x=1&moved=1#n');
});
test('adds param when no query', () => {
  assert.strictEqual(forwardUrl({ pathname: '/app/', search: '', hash: '' }, '/scheme/app/', 'moved=1'), '/scheme/app/?moved=1');
});
test('no extra param', () => {
  assert.strictEqual(forwardUrl({ pathname: '/app/', search: '?a=b', hash: '' }, '/scheme/app/'), '/scheme/app/?a=b');
});
test('target hash used when none given', () => {
  assert.strictEqual(forwardUrl({ pathname: '/scheme/privacy.html', search: '', hash: '' }, '/privacy.html#scheme'), '/privacy.html#scheme');
  assert.strictEqual(forwardUrl({ pathname: '/scheme/privacy.html', search: '', hash: '#x' }, '/privacy.html#scheme'), '/privacy.html#x');
});
test('does not duplicate moved param', () => {
  assert.strictEqual(forwardUrl({ pathname: '/app/', search: '?moved=1', hash: '' }, '/scheme/app/', 'moved=1'), '/scheme/app/?moved=1');
});
test('only same-site targets', () => {
  assert.strictEqual(forwardUrl({ pathname: '/app/', search: '', hash: '' }, 'https://evil.example/'), '/');
  assert.strictEqual(forwardUrl({ pathname: '/app/', search: '', hash: '' }, '//evil.example/'), '/');
});
