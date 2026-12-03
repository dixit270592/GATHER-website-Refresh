'use strict';

// Builds assets/vendor/ from the WordPress plugin files the live site uses.
//
// The cloned pages loaded plugin CSS and JS from SiteGround's optimizer cache
// (wp-content/uploads/siteground-optimizer-assets/). Those cache files are
// regenerated under new names and the old ones return 404, which left pages
// without their plugin styles and scripts. This script keeps local copies so
// the pages no longer depend on that cache.
//
// Run: node scripts/vendor-live-assets.js
// Then: node scripts/localise-live-assets.js (rewrites the page references)

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'vendor');
const WP = 'https://gather.nexus/wp-content/';
const CACHE = WP + 'uploads/siteground-optimizer-assets/';
const TABS = WP + 'plugins/wp-expand-tabs-free/src/Shared/Assets/';
const BD = WP + 'plugins/betterdocs/assets/';

// Shared bundle (still served): Font Awesome 4.7 + WP Tabs indicator icons.
const COMMON_BUNDLE = CACHE + 'siteground-optimizer-combined-css-39e03c0208e4afee324541dd7b27fd77.css';
// Integrations/Xero bundle (still served): the shared bundle followed by BetterDocs CSS.
const BETTERDOCS_BUNDLE = CACHE + 'siteground-optimizer-combined-css-c76ce7ffd3477a18b996928a1a0cdffd.css';
// Docs templates: each also starts with the shared bundle, then the BetterDocs
// styles that template needs. Without them the single-doc and category pages
// render their SVG icons at full width. Bundle names change when the live
// site regenerates its cache: take the current ones from the live pages.
const DOCS_BUNDLES = {
  'css/betterdocs-archive.css': CACHE + 'siteground-optimizer-combined-css-4d16644b45c319f72fad777d25879f6a.css',
  'css/betterdocs-category.css': CACHE + 'siteground-optimizer-combined-css-1c41c73aa1de83ed6c5666a8b957aea9.css',
  'css/betterdocs-single.css': CACHE + 'siteground-optimizer-combined-css-411929c848662fa93e2850057412a365.css'
};

const FILES = {
  'fonts/fontawesome-webfont.eot': TABS + 'fonts/fontawesome-webfont.eot',
  'fonts/fontawesome-webfont.woff2': TABS + 'fonts/fontawesome-webfont.woff2',
  'fonts/fontawesome-webfont.woff': TABS + 'fonts/fontawesome-webfont.woff',
  'fonts/fontawesome-webfont.ttf': TABS + 'fonts/fontawesome-webfont.ttf',
  'fonts/fontawesome-webfont.svg': TABS + 'fonts/fontawesome-webfont.svg',
  'fonts/fontello.eot': TABS + 'font/fontello.eot',
  'fonts/fontello.woff2': TABS + 'font/fontello.woff2',
  'fonts/fontello.woff': TABS + 'font/fontello.woff',
  'fonts/fontello.ttf': TABS + 'font/fontello.ttf',
  'fonts/fontello.svg': TABS + 'font/fontello.svg',
  'css/ninja-forms-structure.css': WP + 'plugins/ninja-forms/assets/css/display-structure.css',
  'img/help-info.png': WP + 'plugins/ninja-forms/assets/img/help-info.png',
  'js/betterdocs.js': BD + 'build/public/js/betterdocs.js',
  'js/betterdocs-category-toggler.js': BD + 'build/public/js/category-toggler.js',
  'js/betterdocs-category-grid.js': BD + 'build/public/js/category-grid.js',
  'js/betterdocs-search.js': BD + 'build/shortcodes/js/search.js',
  'js/betterdocs-reactions.js': BD + 'build/shortcodes/js/reactions.js',
  'js/betterdocs-faq.js': BD + 'build/shortcodes/js/faq.js',
  'js/betterdocs-analytics-tracker.js': BD + 'static/public/js/analytics-tracker.js',
  'js/simplebar.js': BD + 'static/vendor/js/simplebar.js',
  'js/mc4wp-forms-api.js': WP + 'plugins/mailchimp-for-wp/assets/js/forms.js'
};

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

function write(rel, data) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
  console.log(`  ${rel} (${data.length} bytes)`);
}

const header = (what, from) =>
  `/* ${what}\n * Local copy of ${from}\n * Built by scripts/vendor-live-assets.js. Do not edit by hand. */\n`;

(async () => {
  for (const [rel, url] of Object.entries(FILES)) write(rel, await get(url));

  const common = (await get(COMMON_BUNDLE)).toString('utf8');
  const both = (await get(BETTERDOCS_BUNDLE)).toString('utf8');
  if (!both.startsWith(common)) throw new Error('BetterDocs bundle no longer starts with the shared bundle; split by hand.');
  const betterdocs = both.slice(common.length);

  const localFonts = common.split(TABS + 'fonts/').join('../fonts/').split(TABS + 'font/').join('../fonts/');
  if (/https?:\/\//.test(localFonts.replace(/http:\/\/fontawesome\.io[^\s*]*/g, ''))) throw new Error('Shared bundle still has a remote url()');
  write('css/plugin-icons.css', header('Font Awesome 4.7 and WP Tabs indicator icons', COMMON_BUNDLE) + localFonts);
  write('css/betterdocs.css', header('BetterDocs styles', BETTERDOCS_BUNDLE + ' (after the shared part)') + betterdocs);

  for (const [rel, url] of Object.entries(DOCS_BUNDLES)) {
    const bundle = (await get(url)).toString('utf8');
    if (!bundle.startsWith(common)) throw new Error(`${url} no longer starts with the shared bundle; split by hand.`);
    const own = bundle.slice(common.length);
    if (/https?:\/\//.test(own)) throw new Error(`${rel} has a remote url()`);
    write(rel, header('BetterDocs styles for one docs template', url + ' (after the shared part)') + own);
  }
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
