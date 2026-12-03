'use strict';

// Checks that every internal link and local src on every page points at a file
// that exists, resolving URLs the way the site is served (server/index.js
// locally, vercel.json cleanUrls when deployed):
//   /path              -> from the site root
//   relative/path      -> from the page's folder
//   a folder           -> its index.html
//   /page (no ext.)    -> page.html (clean URL)
// External, protocol-relative, data:, javascript:, mailto: and tel: URLs are skipped.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SKIP_DIRS = new Set([
  'node_modules', 'server', 'scripts', 'exports', 'review', 'admin',
  'page-comment', '.website-project', '.git', 'assets'
]);

// Redirects the site answers (vercel.json; server/index.js mirrors them locally).
const REDIRECTS = new Map(
  (JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).redirects || [])
    .map((r) => [r.source, r.destination])
);

// Pages that exist on gather.nexus but were never part of this static clone
// (checked live 2026-12-02). Listed on every run, never counted as broken.
const LIVE_ONLY = [
  { match: /\/feed\/$/, why: 'WordPress RSS feed' },
  { match: '/blog/author/katrina/', why: 'author archive not cloned' },
  { match: '/docs/grt/', why: 'doc not cloned' },
  { match: '/docs/test/', why: 'doc not cloned' },
  { match: '/docs/group-reporting-template-option-2-pl.md', why: 'BetterDocs markdown view' },
  { match: '/docs-category/group-reporting-templates/', why: 'docs category canonical, not cloned' }
];

function liveOnly(ref) {
  const url = ref.split('#')[0].split('?')[0];
  const hit = LIVE_ONLY.find((x) => (typeof x.match === 'string' ? x.match === url : x.match.test(url)));
  return hit ? hit.why : null;
}

function extractRefs(html) {
  const refs = [];
  for (const m of html.matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const value = (m[2] !== undefined ? m[2] : m[3]).trim();
    if (value) refs.push(value);
  }
  return refs;
}

function isExternal(ref) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\{|\$\{)/i.test(ref);
}

// Returns the file a reference points at, or null when the reference is not local.
// Missing targets resolve to the most literal path so the report names it.
function resolve(fromFile, ref, root = ROOT) {
  if (isExternal(ref)) return null;
  let clean = ref.split('#')[0].split('?')[0];
  if (!clean) return null;
  if (REDIRECTS.has(clean)) return resolve(fromFile, REDIRECTS.get(clean), root);
  try {
    clean = decodeURIComponent(clean);
  } catch (err) {
    // Leave malformed escapes as written; they are reported if missing.
  }
  const base = clean.startsWith('/') ? root : path.dirname(fromFile);
  const target = path.normalize(path.join(base, clean));
  const trimmed = target.replace(/[\\/]+$/, '');
  if (fs.existsSync(trimmed) && fs.statSync(trimmed).isFile()) return trimmed;
  const index = path.join(trimmed, 'index.html');
  if (fs.existsSync(index)) return index;
  if (!path.extname(trimmed) && fs.existsSync(trimmed + '.html')) return trimmed + '.html';
  return fs.existsSync(trimmed) ? index : target;
}

function collectPages(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name) && !entry.name.startsWith('_')) collectPages(full, acc);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      acc.push(full);
    }
  }
  return acc;
}

function findBroken(pages, root = ROOT) {
  const missing = [];
  const known = [];
  for (const page of pages) {
    const html = fs.readFileSync(page, 'utf8');
    for (const ref of new Set(extractRefs(html))) {
      const target = resolve(page, ref, root);
      if (target && !fs.existsSync(target)) {
        const entry = { page: path.relative(root, page), href: ref, target: path.relative(root, target) };
        const why = liveOnly(ref);
        if (why) known.push({ ...entry, why });
        else missing.push(entry);
      }
    }
  }
  return { missing, known };
}

module.exports = { extractRefs, resolve, collectPages, findBroken };

if (require.main === module) {
  const pages = collectPages(ROOT);
  const { missing, known } = findBroken(pages);
  if (known.length) {
    console.log(`On gather.nexus but not in this local clone (${known.length}, not counted as broken):`);
    known.forEach((m) => console.log(`  ${m.page} -> ${m.href} (${m.why})`));
  }
  if (missing.length) {
    console.error('Broken links:');
    missing.forEach((m) => console.error(`  ${m.page} -> ${m.href} (${m.target})`));
    process.exit(1);
  }
  console.log(`All internal links OK across ${pages.length} pages.`);
}
