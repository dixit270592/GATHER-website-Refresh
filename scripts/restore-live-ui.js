/**
 * Install the current gather.nexus HTML into the local page files.
 * Assets stay on https://gather.nexus (or the local /wp-* proxy).
 * Same-site page links are rewritten to local paths so navigation stays here.
 * Review overlay is not attached (stripped from preview pages). Files that are not live sitemap URLs are left alone.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const liveDir = path.join(root, '.website-project', 'research', 'live-html');
const urlFile = path.join(root, '.website-project', 'research', 'urls-all.tsv');
const reportFile = path.join(root, '.website-project', 'research', 'live-ui-restore-report.json');

const ASSET_PATH = /^\/(?:wp-content|wp-includes|wp-json|wp-admin|xmlrpc\.php|feed)(?:\/|$)/i;
const ASSET_EXT = /\.(?:css|js|mjs|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|mp4|webm|pdf|xml|json|map)(?:$|\?)/i;

function safeName(url) {
  const p = new URL(url).pathname.replace(/^\/|\/$/g, '');
  if (!p) return 'home';
  return p.replace(/[\\/:*?"<>|]/g, '__');
}

function isAssetPath(pathname) {
  return ASSET_PATH.test(pathname) || ASSET_EXT.test(pathname);
}

function rewriteUrl(attr, value) {
  if (!value) return value;
  const lower = value.trim().toLowerCase();
  if (
    lower.startsWith('#') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:') ||
    lower.startsWith('javascript:') ||
    lower.startsWith('data:')
  ) {
    return value;
  }

  let absolute = value;
  if (value.startsWith('//')) absolute = 'https:' + value;
  else if (value.startsWith('/')) absolute = 'https://gather.nexus' + value;

  let url;
  try {
    url = new URL(absolute);
  } catch {
    return value;
  }
  if (url.hostname !== 'gather.nexus' && url.hostname !== 'www.gather.nexus') return value;

  if (isAssetPath(url.pathname)) {
    if (value.startsWith('/') && !value.startsWith('//')) return 'https://gather.nexus' + value;
    if (value.startsWith('//')) return 'https:' + value;
    return value;
  }

  if (attr !== 'href' && attr !== 'action') {
    if (value.startsWith('/') && !value.startsWith('//')) return 'https://gather.nexus' + value;
    return value;
  }

  if (url.searchParams.has('s')) {
    if (value.startsWith('/') && !value.startsWith('//')) return 'https://gather.nexus' + value;
    return value;
  }

  return (url.pathname || '/') + url.search + url.hash;
}

function rewriteHtml(html) {
  let out = html.replace(/\b(href|action|src|poster|data-src|data-lazy-src|data-bg)=("|\')([^"']+)\2/gi, (match, attr, quote, value) => {
    const next = rewriteUrl(attr.toLowerCase(), value);
    return next === value ? match : attr + '=' + quote + next + quote;
  });
  out = out.replace(/\b(srcset|data-srcset)=("|\')([^"']+)\2/gi, (match, attr, quote, value) => {
    const next = value.split(',').map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return part;
      const bits = trimmed.split(/\s+/);
      bits[0] = rewriteUrl('src', bits[0]);
      return bits.join(' ');
    }).join(', ');
    return attr + '=' + quote + next + quote;
  });
  out = out.replace(/url\(\s*(['"]?)(\/(?:wp-content|wp-includes|wp-json|wp-admin)\/[^)'"]+)\1\s*\)/gi, (match, quote, assetPath) => {
    return 'url(' + quote + 'https://gather.nexus' + assetPath + quote + ')';
  });
  return out;
}

function outputFiles(url) {
  const pathname = new URL(url).pathname.replace(/\/+$/, '');
  if (!pathname) return [path.join(root, 'HomePage.html'), path.join(root, 'index.html')];
  return [path.join(root, pathname.replace(/^\//, ''), 'index.html')];
}

function main() {
  const lines = fs.readFileSync(urlFile, 'utf8').trim().split(/\r?\n/).filter(Boolean);
  const report = [];
  for (const line of lines) {
    const url = line.split('\t')[1].trim();
    const canonical = url.endsWith('/') ? url : url + '/';
    const source = path.join(liveDir, safeName(canonical) + '.html');
    if (!fs.existsSync(source)) {
      report.push({ url: canonical, status: 'missing live html' });
      console.log('MISSING', canonical);
      continue;
    }
    const raw = fs.readFileSync(source, 'utf8');
    const html = rewriteHtml(raw);
    for (const file of outputFiles(canonical)) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, html);
      report.push({
        url: canonical,
        status: 'restored',
        file: path.relative(root, file).replace(/\\/g, '/'),
        bytes: Buffer.byteLength(html),
      });
      console.log('restored', path.relative(root, file));
    }
  }
  const summary = {
    restoredAt: new Date().toISOString(),
    pages: report.filter((r) => r.status === 'restored').length,
    missing: report.filter((r) => r.status !== 'restored'),
  };
  fs.writeFileSync(reportFile, JSON.stringify({ summary, report }, null, 2));
  console.log('Done.', summary.pages, 'files.', summary.missing.length, 'missing.');
  if (summary.missing.length) process.exitCode = 1;
}

main();
