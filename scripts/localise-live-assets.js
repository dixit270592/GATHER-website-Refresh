'use strict';

// Points pages at the local plugin assets in assets/vendor/ instead of
// SiteGround's optimizer cache on gather.nexus, whose files 404 once the cache
// is rebuilt. Build the local copies first: node scripts/vendor-live-assets.js
//
// Each combined-CSS bundle is replaced by the plugin stylesheets it was made
// of. The four locked reference pages are never touched.
// Idempotent: run again after a live re-sync (npm run sync:live:force).

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const locked = new Set([
  'HomePage.html',
  'index.html',
  'group-financial-reporting/index.html',
  'intercompany-control/index.html',
  'group-financial-planning/index.html'
]);
const skipDirs = new Set([
  'node_modules', 'server', 'scripts', 'exports', 'review', 'admin',
  'page-comment', '.website-project', '.git', 'assets'
]);

const V = '?v=20261202';
const CSS = {
  icons: '/assets/vendor/css/plugin-icons.css' + V,
  betterdocs: '/assets/vendor/css/betterdocs.css' + V,
  docsArchive: '/assets/vendor/css/betterdocs-archive.css' + V,
  docsCategory: '/assets/vendor/css/betterdocs-category.css' + V,
  docsSingle: '/assets/vendor/css/betterdocs-single.css' + V,
  ninja: '/assets/vendor/css/ninja-forms-structure.css' + V
};

// Bundle hash -> the plugin stylesheets it was made of. Hashes that still load
// were split exactly (see vendor-live-assets.js); the 404 ones match the bundle
// of their closest working sibling page, named alongside.
const BUNDLES = {
  '39e03c0208e4afee324541dd7b27fd77': ['icons'],               // shared, 75 pages
  'c76ce7ffd3477a18b996928a1a0cdffd': ['icons', 'betterdocs'], // integrations/xero
  '8a12ac068e94b72e5d00394c80b04607': ['icons', 'betterdocs'], // integrations/quickbooks, as xero
  '4d16644b45c319f72fad777d25879f6a': ['icons', 'docsArchive'], // docs
  '1c41c73aa1de83ed6c5666a8b957aea9': ['icons', 'docsCategory'], // docs categories
  '411929c848662fa93e2850057412a365': ['icons', 'docsSingle'], // docs article
  '0a6a0947fd6460a00065085a52444935': ['icons', 'ninja'],      // contact (Ninja Forms)
  '98edac83ed04c5beece680c60556583a': ['icons'],               // blog, as blog archives
  'a416a8c1e8f24c9adae7d99ee8ef5db5': ['icons'],               // cookie-policy, as privacy-policy
  '5f256ff747912033075c733d49227418': ['icons']                // lp, news-latest, terms
};

const JS = {
  'betterdocs.min.js': 'betterdocs.js',
  'betterdocs-search.min.js': 'betterdocs-search.js',
  'betterdocs-category-toggler.min.js': 'betterdocs-category-toggler.js',
  'betterdocs-category-grid.min.js': 'betterdocs-category-grid.js',
  'betterdocs-reactions.min.js': 'betterdocs-reactions.js',
  'betterdocs-faq.min.js': 'betterdocs-faq.js',
  'betterdocs-analytics-tracker.min.js': 'betterdocs-analytics-tracker.js',
  'simplebar.min.js': 'simplebar.js',
  'mc4wp-forms-api.min.js': 'mc4wp-forms-api.js'
};

const CACHE = 'https://gather.nexus/wp-content/uploads/siteground-optimizer-assets/';
const cacheRe = CACHE.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const linkRe = new RegExp(`<link\\b[^>]*\\bhref=["']${cacheRe}siteground-optimizer-combined-css-([0-9a-f]{32})\\.css["'][^>]*>`, 'g');
const scriptRe = new RegExp(`(<script\\b[^>]*\\bsrc=["'])${cacheRe}([a-z0-9-]+\\.min\\.js)(["'])`, 'g');

function walk(dir, acc) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name) && !entry.name.startsWith('_')) walk(path.join(dir, entry.name), acc);
    } else if (entry.name.endsWith('.html')) {
      acc.push(path.join(dir, entry.name));
    }
  }
}

const pages = [];
walk(root, pages);
const changed = [];
const unknown = [];

for (const file of pages) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  if (locked.has(rel)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const next = html
    .replace(linkRe, (tag, hash) => {
      const parts = BUNDLES[hash];
      if (!parts) {
        unknown.push(`${rel}: bundle ${hash}`);
        return tag;
      }
      const preload = /\brel=["']preload["']/.test(tag);
      return parts.map((p) => preload
        ? `<link rel="preload" href="${CSS[p]}" as="style">`
        : `<link rel="stylesheet" id="gn-vendor-${p}-css" href="${CSS[p]}" media="all" />`).join('');
    })
    .replace(scriptRe, (tag, open, name, close) => {
      if (!JS[name]) {
        unknown.push(`${rel}: script ${name}`);
        return tag;
      }
      return `${open}/assets/vendor/js/${JS[name]}${V}${close}`;
    });
  if (next !== html) {
    fs.writeFileSync(file, next);
    changed.push(rel);
  }
}

console.log('CHANGED', changed.length);
if (unknown.length) {
  console.error('UNMAPPED (left as is):\n  ' + unknown.join('\n  '));
  process.exit(1);
}
