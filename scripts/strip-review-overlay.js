/**
 * Remove review.css / review.js includes from all site HTML files.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'review',
  'server',
  'exports',
  '.website-project',
]);

const REVIEW_TAG =
  /(?:<link[^>]*\breview\/review\.css[^>]*\/?>\s*|<script[^>]*\breview\/review\.js[^>]*><\/script>\s*|<script[^>]*\bsrc=["'][^"']*review\/review\.js[^"']*["'][^>]*>\s*<\/script>\s*)/gi;

function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = path.relative(root, full);
    const top = rel.split(path.sep)[0];
    if (SKIP_DIRS.has(top)) continue;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full, out);
    else if (/\.html?$/i.test(name)) out.push(full);
  }
}

function main() {
  const files = [];
  walk(root, files);
  let changed = 0;
  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8');
    if (!/(?:^|\/|\.\.)review\/review\.(js|css)/i.test(html)) continue;
    const next = html.replace(REVIEW_TAG, '');
    if (next === html) continue;
    fs.writeFileSync(file, next);
    changed += 1;
    console.log('stripped', path.relative(root, file));
  }
  console.log('Done.', changed, 'file(s) updated.');
}

main();