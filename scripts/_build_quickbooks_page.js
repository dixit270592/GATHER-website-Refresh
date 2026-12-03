const fs = require("fs");
const path = require("path");

const pagePath = path.resolve("integrations/quickbooks/index.html");
const backupPath = path.resolve("scripts/_bak_quickbooks_index.html");
if (!fs.existsSync(backupPath)) {
  fs.copyFileSync(pagePath, backupPath);
  console.log("backup written", backupPath);
}
const raw = fs.readFileSync(backupPath, "utf8");
const mainStart = raw.indexOf("<!-- Page Content -->");
const mainEnd = raw.indexOf("</main>", mainStart);
const mainRaw = raw.slice(mainStart, mainEnd);

function extractBalanced(html, startIndex) {
  const tag = html.slice(startIndex).match(/^<(\w+)/)[1];
  const re = new RegExp("<" + tag + "\\b|</" + tag + ">", "g");
  re.lastIndex = startIndex;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith("</")) depth -= 1;
    else depth += 1;
    if (depth === 0) return html.slice(startIndex, m.index + m[0].length);
  }
  throw new Error("unbalanced " + tag + " at " + startIndex);
}

function figureWith(src, html = mainRaw) {
  const i = html.indexOf(src);
  if (i < 0) throw new Error("missing src " + src);
  const start = html.lastIndexOf("<figure", i);
  if (start < 0) {
    const divStart = html.lastIndexOf('<div class="wp-block-image"', i);
    if (divStart < 0) throw new Error("no figure for " + src);
    return extractBalanced(html, divStart);
  }
  return extractBalanced(html, start);
}

const faqH2Start = mainRaw.indexOf(
  '<h2 class="wp-block-heading has-text-align-center h2-title">Frequently Asked Questions</h2>'
);
const faqClass = mainRaw.indexOf('class="betterdocs-faq-wrapper', faqH2Start);
const faqStart = mainRaw.lastIndexOf("<div", faqClass);
const faqWrapper = extractBalanced(mainRaw, faqStart);
const faqFull = mainRaw.slice(faqH2Start, faqStart + faqWrapper.length);

const hiddenIdx = mainRaw.indexOf("hidden-box is-layout-flow");
if (hiddenIdx < 0) throw new Error("testimonials block missing");
const testimonialColsStart = mainRaw.lastIndexOf(
  '<div class="wp-block-columns is-layout-flex',
  hiddenIdx
);
const testimonialSection = extractBalanced(mainRaw, testimonialColsStart);

const newsStart = mainRaw.indexOf(
  '<h2 class="wp-block-heading has-text-align-center newsletter-title">'
);
const newsEndMarker = "<!-- / Mailchimp for WordPress Plugin -->";
const newsEnd = mainRaw.indexOf(newsEndMarker, newsStart);
if (newsStart < 0 || newsEnd < 0) throw new Error("newsletter block missing");
const newsletter = mainRaw.slice(newsStart, newsEnd + newsEndMarker.length);

const logoGather = figureWith("gather-nexus-final-logo-new.webp", mainRaw);
const logoQbBlock = figureWith("intuit-quickbooks-logo.png", mainRaw);
const logoQbInner = logoQbBlock.includes("<figure")
  ? logoQbBlock.replace(/^[\s\S]*?<figure[^>]*>/, "").replace(/<\/figure>[\s\S]*$/, "")
  : logoQbBlock.replace(/^[\s\S]*?<img/, "<img").replace(/<\/div>[\s\S]*$/, "");
const shotConnect = figureWith(
  "quickbooks-to-gather-nexus-financial-reporting-integration.webp"
);
const shotPlatform = figureWith(
  "gather-nexus-quickbooks-xero-accounting-integration-scaled.webp"
);

const cols =
  "wp-block-columns is-layout-flex wp-container-core-columns-is-layout-8f761849 wp-block-columns-is-layout-flex";
const col = "wp-block-column is-layout-flow wp-block-column-is-layout-flow";

const main = `<!-- Page Content -->
<div class="content mb-4 gn-rebuilt">
<div class="${cols}"><div class="wp-block-column container top-space bottom-space hero-content ${col}"><div class="${cols}"><div class="wp-block-column is-vertically-aligned-center ${col}"><div class="qb-logo-row">${logoGather}<figure class="aligncenter size-full qb-partner-logo">${logoQbInner}</figure></div><h1 class="wp-block-heading hero-title">GATHER.nexus + QuickBooks</h1><h2 class="wp-block-heading hero-description">GATHER.nexus + QuickBooks : One Powerful Platform Unifying All Your Multi-Entity Workflows.</h2><p class="hero-lead wp-block-paragraph"><strong>GATHER.nexus</strong> integrates seamlessly with QuickBooks to help <strong>Finance Teams&nbsp;</strong>and <strong>Fractional CFOs</strong> to solve all their <strong>MULTI-ENTITY </strong>issues and to handle <strong>all their clients</strong> on a <strong>single powerful platform</strong></p><div class="wp-block-buttons is-layout-flex wp-block-buttons-is-layout-flex"><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="https://app.gather.nexus/auth/user/signup" target="_blank" rel="noreferrer noopener">Start 30 days Free Trial</a></div><div class="wp-block-button border-btn"><a class="wp-block-button__link wp-element-button" href="https://accounts.intuit.com/app/sign-in?app_group=QBO&amp;asset_alias=Intuit.accounting.core.qbowebapp&amp;app_environment=prod">Try QuickBooks Online for Free</a></div></div><p class="small-no-credit-card-text home-no-card-text wp-block-paragraph">No Credit Card Required</p></div><div class="wp-block-column is-vertically-aligned-center border-box ${col}">${shotConnect}</div></div></div></div>
<div class="${cols}"><div class="wp-block-column container top-space bottom-space qb-benefits ${col}"><h3 class="wp-block-heading has-text-align-center h2-title">Why connect GATHER.nexus to QuickBooks</h3><p class="has-text-align-center p-tag wp-block-paragraph">The benefits of connecting GATHER.nexus with QuickBooks include:</p><div class="qb-card-stack"><div class="${cols} qb-cards"><div class="wp-block-column feature-card ${col}"><h4 class="wp-block-heading feature-card-title">All Your Multi-Entity Apps on One Platform</h4><p class="feature-card-text wp-block-paragraph">Stop wasting time juggling manual processes and data sources – or multiple single purpose legacy software solutions</p></div><div class="wp-block-column feature-card ${col}"><h4 class="wp-block-heading feature-card-title">All Your Clients on One Platform</h4><p class="feature-card-text wp-block-paragraph">Seamlessly handle multiple clients from a single platform with sophisticated access controls – then handover control to a full time CFO when the time comes</p></div></div><div class="${cols} qb-cards"><div class="wp-block-column feature-card ${col}"><h4 class="wp-block-heading feature-card-title">Powerful Drill-Down Analysis for FP&amp;A Teams</h4><p class="feature-card-text wp-block-paragraph">Rapid drill down features across Financial Planning and Reporting to investigate and explain variances by legal entity, ledger code and detailed transaction level</p></div><div class="wp-block-column feature-card ${col}"><h4 class="wp-block-heading feature-card-title">Smooth Month End close for Controllership teams</h4><p class="feature-card-text wp-block-paragraph">Accelerate your month end close procedures with our powerful intercompany management tools to handle reconcilations, recharges, transfer pricing and more</p></div></div></div><div class="qb-section-cta"><div class="wp-block-buttons is-content-justification-center is-layout-flex wp-container-core-buttons-is-layout-fe48e5de wp-block-buttons-is-layout-flex"><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="https://app.gather.nexus/auth/user/signup" target="_blank" rel="noreferrer noopener">Start 30 days Free Trial</a></div></div><p class="has-text-align-center small-no-credit-card-text home-no-card-text wp-block-paragraph">No Credit Card Required</p></div></div></div>
<div class="${cols}"><div class="wp-block-column content-grid-bg top-space bottom-space qb-platform ${col}"><div class="${cols}"><div class="wp-block-column container ${col}"><div class="${cols}"><div class="wp-block-column is-vertically-aligned-center border-box ${col}">${shotPlatform}</div><div class="wp-block-column is-vertically-aligned-center ${col}"><h2 class="wp-block-heading h2-title bottom-section-subtitle">One Powerful Platform<br>Unifying All Your<br>Multi-Entity Workflows</h2><p class="section-text wp-block-paragraph">Seamless Integration with QuickBooks, Xero, and More!</p><div class="wp-block-buttons is-layout-flex wp-block-buttons-is-layout-flex"><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="https://app.gather.nexus/auth/user/signup" target="_blank" rel="noreferrer noopener">Start 30 days Free Trial</a></div></div><p class="has-text-align-center home-no-card-text small-no-credit-card-text wp-block-paragraph">No Credit Card Required</p></div></div></div></div></div></div>
<div class="${cols}"><div class="wp-block-column container top-space bottom-space ${col}"><h2 class="wp-block-heading has-text-align-center h2-title">What GATHER.nexus does</h2><div class="${cols} qb-cards qb-cards--three"><div class="wp-block-column feature-card ${col}"><h3 class="wp-block-heading feature-card-title">Group Financial Reporting</h3><p class="feature-card-text wp-block-paragraph"><strong>Consolidated financial reporting</strong> across <strong>multiple entities</strong> with <strong>rapid drill-down features</strong> to enable <strong>data validation</strong> and <strong>variance analysis</strong></p></div><div class="wp-block-column feature-card ${col}"><h3 class="wp-block-heading feature-card-title">Intercompany Control</h3><p class="feature-card-text wp-block-paragraph"><strong>Accelerate</strong> your month end close procedures with our suite of <strong>intercompany management tools </strong>&#8211; maintain control of <strong>intercompany reconciliations</strong> , <strong>management recharges</strong> , <strong>transfer pricing</strong> and more</p></div><div class="wp-block-column feature-card ${col}"><h3 class="wp-block-heading feature-card-title">Group Financial Planning</h3><p class="feature-card-text wp-block-paragraph"><strong>Consolidated financial planning</strong> across <strong>multiple entities</strong> with <strong>rapid drill-down features</strong> to enable <strong>data validation</strong> and <strong>variance analysis</strong></p><p class="feature-card-text wp-block-paragraph"><strong>Empower</strong> your senior leadership with <strong>Divisional/Functional</strong> level budgeting</p></div></div></div></div>
<div class="${cols}"><div class="wp-block-column container top-space bottom-space ${col}">${faqFull}</div></div>
${testimonialSection}
<div class="${cols}"><div class="wp-block-column container newsletter-box ${col}">${newsletter}</div></div>
</div>`;

function oldMain() {
  return mainRaw;
}

function decodeTexts(html) {
  const noScript = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "");
  const text = noScript
    .replace(/<[^>]+>/g, "\n")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8211;/g, "\u2013")
    .replace(/&#8217;/g, "\u2019")
    .replace(/&#8220;/g, "\u201c")
    .replace(/&#8221;/g, "\u201d")
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
  return text
    .split("\n")
    .map((t) => t.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .sort();
}

function attrs(html, name) {
  const out = [];
  const re = new RegExp(name + '="([^"]*)"', "g");
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  return out.sort();
}

function diff(label, a, b) {
  const extra = [...b];
  const missing = a.filter((item) => {
    const i = extra.indexOf(item);
    if (i === -1) return true;
    extra.splice(i, 1);
    return false;
  });
  if (missing.length || extra.length) {
    console.log(label, "missing", missing.slice(0, 20));
    console.log(label, "extra", extra.slice(0, 20));
    return false;
  }
  return true;
}

const before = oldMain();
let ok = true;
ok = diff("text", decodeTexts(before), decodeTexts(main)) && ok;
ok = diff("href", attrs(before, "href"), attrs(main, "href")) && ok;
ok = diff("alt", attrs(before, "alt"), attrs(main, "alt")) && ok;
const beforeSrc = attrs(before, "src")
  .concat(attrs(before, "data-src"))
  .filter((s) => !s.startsWith("data:"));
const afterSrc = attrs(main, "src")
  .concat(attrs(main, "data-src"))
  .filter((s) => !s.startsWith("data:"));
ok = diff("src", beforeSrc, afterSrc) && ok;
if (!ok) {
  console.log("CONTENT CHECK FAILED");
  process.exit(1);
}

const marker = "<!-- Page Content -->";
const start = raw.indexOf(marker);
const end = raw.indexOf("</main>", start);
let next = raw.slice(0, start) + main + "\n" + raw.slice(end);
const cssBump = "quickbooks-page.css?v=20261203q";
next = next.replace(
  /quickbooks-page\.css\?v=[^"]+/,
  cssBump
);
fs.writeFileSync(pagePath, next);
console.log("wrote", pagePath, "main chars", main.length);