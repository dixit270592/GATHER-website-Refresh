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

const link = '<link rel="stylesheet" href="/assets/refresh-align.css?v=20261203v"/>';
const font = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap"/>';

function walk(dir, acc) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.') || skipDirs.has(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, acc);
    else if (ent.name.endsWith('.html')) acc.push(p);
  }
}

const pages = [];
walk(root, pages);
const changed = [];
const skippedLocked = [];
const skippedOther = [];

for (const file of pages) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  if (locked.has(rel)) {
    skippedLocked.push(rel);
    continue;
  }
  let html = fs.readFileSync(file, 'utf8');
  if (!/<body\b/i.test(html)) {
    skippedOther.push(rel);
    continue;
  }
  let next = html;
  if (!next.includes('/assets/refresh-align.css')) {
    if (!/<\/head>/i.test(next)) {
      skippedOther.push(rel + ' (no head)');
      continue;
    }
    const extra = next.includes('Instrument Sans') ? link : font + link;
    next = next.replace(/<\/head>/i, extra + '</head>');
  }
  next = next.replace(/<body\b([^>]*)>/i, (full, attrs) => {
    if (/\bgn-aligned\b/.test(attrs)) return full;
    if (/class="/.test(attrs)) {
      return '<body' + attrs.replace(/class="/, 'class="gn-aligned ') + '>';
    }
    return '<body class="gn-aligned"' + attrs + '>';
  });
  if (next !== html) {
    fs.writeFileSync(file, next);
    changed.push(rel);
  }
}

console.log('CHANGED', changed.length);
console.log(changed.join('\n'));
console.log('\nLOCKED SKIPPED', skippedLocked.join(', '));
console.log('OTHER SKIPPED', skippedOther.join(', ') || '(none)');
