'use strict';

// scripts/verify-links.js must resolve root-relative links from the site root
// and still report links that point nowhere.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { findBroken, resolve } = require('../../scripts/verify-links.js');

function site(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-links-'));
  for (const [rel, body] of Object.entries(files)) {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return root;
}

test('root-relative, relative, folder and clean URLs resolve; missing targets are reported', () => {
  const page = 'blog/post/index.html';
  const root = site({
    [page]: [
      '<a href="/pricing/">ok root folder</a>',
      "<a href='/knowledge-centre/'>ok clean URL with slash</a>",
      '<a href="/knowledge-centre">ok clean URL</a>',
      '<img src="../../assets/logo.svg">',
      '<link href="/assets/site.css?v=2" rel="stylesheet">',
      '<a href="#top">anchor</a><a href="https://gather.nexus/x/">external</a><a href="//cdn.example/x.js">cdn</a>',
      '<a href="mailto:hi@example.com">mail</a><img src="data:image/png;base64,AA">',
      '<a href="/intercompany-control">redirect target exists</a>',
      '<a href="/group-financial-control">redirects to intercompany-control</a>',
      '<a href="/no-such-page/">broken root</a>',
      '<img src="missing.png">'
    ].join('\n'),
    'pricing/index.html': '',
    'knowledge-centre.html': '',
    'knowledge-centre/guide.html': '',
    'assets/logo.svg': '',
    'assets/site.css': '',
    'intercompany-control/index.html': ''
  });

  const { missing } = findBroken([path.join(root, page)], root);
  assert.deepStrictEqual(missing.map((m) => m.href).sort(), ['/no-such-page/', 'missing.png']);
  assert.strictEqual(resolve(path.join(root, page), '/knowledge-centre/', root), path.join(root, 'knowledge-centre.html'));
});

test('known live-only URLs are listed separately, not as broken', () => {
  const root = site({ 'docs/index.html': '<link rel="alternate" href="/docs/feed/"><a href="/docs/test/">t</a>' });
  const { missing, known } = findBroken([path.join(root, 'docs/index.html')], root);
  assert.strictEqual(missing.length, 0);
  assert.deepStrictEqual(known.map((k) => k.href).sort(), ['/docs/feed/', '/docs/test/']);
});
