const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('Imprint owns the root and keeps the existing editor and Scheme addresses', () => {
  assert.match(html, /rel="canonical" href="https:\/\/ematille.com\/"/);
  assert.equal((html.match(/href="\/imprint\/app\/"/g) || []).length, 3);
  assert.doesNotMatch(html.split('<footer')[0], /\/scheme\//);
  assert.match(html.split('<footer')[1], /href="\/scheme\/"/);
  assert.doesNotMatch(html, /votes\.js|fonts\.googleapis|href="\/imprint\/"/);
});

test('all previews, anchors, sample files and publishing guide links are present', () => {
  for (const [,name] of html.matchAll(/data-view="([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(root, 'imprint-media', name+'.png')));
  }
  for (const [,edition] of html.matchAll(/data-edition="([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(root, 'imprint-media', 'salt-ledger-'+edition+'.png')));
  }
  for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes('id="'+id+'"'));
  assert.equal(new Set(html.match(/\/imprint\/samples\/[^"]+/g)).size, 7);
  for (const guide of ['imprint-vs-vellum-vs-atticus','free-vellum-alternative','kdp-paperback-formatting','format-ebook-for-kindle','word-to-epub','ingramspark-interior-pdf','epub-for-apple-books-kobo-nook-google-play']) {
    assert.ok(html.includes('href="/imprint/'+guide+'.html"'), guide);
  }
});

test('the hero offers a temporary demo alongside the regular editor', () => {
  assert.match(html, /href="\/imprint\/app\/\?demo=sample">Try a sample book<\/a>/);
  assert.match(html, /Keep copy/);
  assert.match(html, /File → Download backup/);
});

test('readers can compare the draft and try the full gallery', () => {
  assert.match(html, /data-draft>Manuscript/);
  assert.match(html, /id="draft" hidden>Chapter 1/);
  assert.match(html, /href="\/imprint\/app\/\?demo=styles"/);
});
