/**
 * Refresh .website-project/research/urls-all.tsv from the live Yoast sitemaps.
 * Read-only against gather.nexus. Does not change page files.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const outFile = path.join(root, '.website-project', 'research', 'urls-all.tsv');
const indexUrl = 'https://gather.nexus/sitemap_index.xml';

const groupFor = (sitemapUrl) => {
  const name = sitemapUrl.split('/').pop().replace('-sitemap.xml', '');
  const map = {
    page: 'pages',
    post: 'posts',
    docs: 'docs',
    integrations: 'integrations',
    'product-updates': 'product-updates',
    lp: 'landing-pages',
    'knowledge-centre': 'knowledge-centre',
    category: 'categories',
    doc_category: 'doc-categories',
    author: 'authors',
  };
  return map[name] || name;
};

function locs(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

async function main() {
  const indexRes = await fetch(indexUrl, { headers: { 'User-Agent': 'GATHER-Refresh-Local/1.0' } });
  if (!indexRes.ok) throw new Error('sitemap index ' + indexRes.status);
  const indexXml = await indexRes.text();
  const sitemaps = locs(indexXml);
  const rows = [];
  const seen = new Set();

  function add(group, url) {
    const canonical = url.endsWith('/') ? url : url + '/';
    if (seen.has(canonical)) return;
    seen.add(canonical);
    rows.push(group + '\t' + canonical);
  }

  add('pages', 'https://gather.nexus/');

  for (const sitemap of sitemaps) {
    const res = await fetch(sitemap, { headers: { 'User-Agent': 'GATHER-Refresh-Local/1.0' } });
    if (!res.ok) {
      console.log('FAIL', res.status, sitemap);
      continue;
    }
    const xml = await res.text();
    const group = groupFor(sitemap);
    const urls = locs(xml);
    console.log(group, urls.length);
    for (const url of urls) add(group, url);
  }

  const previous = fs.existsSync(outFile)
    ? fs.readFileSync(outFile, 'utf8').trim().split(/\r?\n/).filter(Boolean)
    : [];
  const prevSet = new Set(previous.map((line) => line.split('\t')[1]));
  const nextSet = new Set(rows.map((line) => line.split('\t')[1]));
  const added = [...nextSet].filter((u) => !prevSet.has(u));
  const removed = [...prevSet].filter((u) => !nextSet.has(u));
  fs.writeFileSync(outFile, rows.join('\n') + '\n');
  console.log('TOTAL', rows.length, 'ADDED', added.length, 'REMOVED', removed.length);
  if (added.length) console.log('ADDED\n' + added.join('\n'));
  if (removed.length) console.log('REMOVED\n' + removed.join('\n'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
