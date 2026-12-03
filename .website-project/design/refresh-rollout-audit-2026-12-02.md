# Refresh rollout: audit and plan (2026-12-02)

## Locked reference pages (not edited)

| Route | File | SHA-256 (first 12) at start |
| --- | --- | --- |
| / | HomePage.html, index.html | 95bd6d93c102 |
| /group-financial-reporting | group-financial-reporting/index.html | b3825be5c6a3 |
| /intercompany-control | intercompany-control/index.html | 345907a39134 |
| /group-financial-planning | group-financial-planning/index.html | 9431a37411d1 |

None of these link `assets/refresh-align.css` or carry `gn-aligned`, so styles in that file cannot reach them.

## How the site is built

Every live-cloned page ships the same 129,874-byte theme stylesheet inline. The reference pages look different because their markup uses the newer theme components, not because of extra CSS. The other pages still use older components from the same theme. `assets/refresh-align.css` is loaded on every non-reference page (added by `scripts/apply-refresh-align.js`), so restyling those older components there reaches every outdated page from one file, with no copy or markup change.

## Reference design values (measured in the browser at 1440px)

| Token | Value |
| --- | --- |
| Type | Instrument Sans |
| Ink | #0a1b30 |
| Body text | #4a5b70 |
| Teal (buttons, step dots) | #2d7261; hover #1d5449 |
| Badge | 11px/600 uppercase, #245a4e on #e9f2ef, 1px #c5ddd6, pill |
| H1 (hero-title) | 45px/700, line-height 1.19, -0.02em |
| H2 (h2-title) | 40px/600, line-height 1.1 |
| Section band | #f6f8fb, 70px vertical padding |
| Card | #fff, 1px #e2e8f0, 16px radius, 0 4px 16px rgba(10,27,48,.04), hover lift 2px |
| Closing CTA (home-cta-box) | #0a1b30 band, white 43px/600 heading, #c5d1e0 body, teal pill button |
| Buttons | 100px pill |

## Pages reviewed: 118 HTML pages

### Already in the refreshed language (no change needed)

- 4 locked reference pages.
- Knowledge Centre: all 39 folder articles and 19 local `.html` guides, plus `knowledge-centre.html`.
- Blog listing, 15 blog posts, author and category archives.
- 10 product-update posts (share the post template with the blog).
- /complex-consolidations, /group-financial-reporting/complex-consolidations, /lp/usa_001_332026, /lp, /news-latest, compare/* (2), modules/* (3), mcp-beta.

### Outdated components still in use

| Legacy component | Problem against the reference | Pages |
| --- | --- | --- |
| `.page-title` / `.page-title-text` with `.breadcrumb` | Centred 41px/600 title, large plain breadcrumb, no rhythm with reference hero | about, contact, pricing, for-finance-teams, for-fractional-cfos, integrations/xero, integrations/quickbooks, cookie-policy, privacy-policy, website-terms-of-use, video |
| `.banner-color-box` | Flat grey rounded block | pricing |
| `.call-to-action` band | Slate #3d4d6d band. The earlier alignment rule `main .h2-title {color:#0a1b30}` made its heading navy on slate (contrast failure) | about, ai, for-finance-teams, for-fractional-cfos |
| Ninja Forms contact form | Square submit (`input[type=button]`, missed by the earlier rule), plain fields, no card | contact |
| Contact details column | Unstyled text block | contact |
| `.what-gather-does` band | Flat grey box | integrations/xero, integrations/quickbooks |
| Video page type | Inline styles switch headings, tabs and cards to Lexend | video |
| Body copy in legacy WP pages | #0f2043 at 17px, heavier than reference #4a5b70 | about, for-* , integrations, legal |
| Teal token in refresh-align.css | #2b7869, reference is #2d7261 | all aligned pages |

### Kept deliberately

- GATHER AI purple hero: a distinct sub-brand for the AI page. The page's other components are aligned.
- Docs (BetterDocs) archives: already aligned in the earlier pass. Only the shared fixes reach them.

## Plan

1. Extend `assets/refresh-align.css` only. No copy, link, form field, script or metadata changes.
2. Restyle each legacy component above to the reference values, scoped to `body.gn-aligned` and to the component class.
3. Fix the CTA heading contrast regression.
4. Bump the stylesheet version on every aligned page so browsers fetch the new file.
5. Verify at 1440, 820 and 390: screenshots, console, failed requests, visible-text diff against the start state, reference-page hashes.

## Outcome (same day)

- Done as planned in `assets/refresh-align.css` (now `?v=20261202i` on all 114 aligned pages and in `scripts/apply-refresh-align.js`).
- Reference pages: SHA-256 unchanged.
- Rendered text, visible links, visible image count and title compared on all 114 aligned pages at 1440 and 390: identical except Contact, where the form renders again, and the local review overlay's rotating hint text.
- Contact form: its Ninja Forms scripts pointed at live SiteGround cache files that now return 404, so the form never rendered. The two script URLs now point at the plugin's own files on gather.nexus (200, JavaScript). The honeypot field is hidden in CSS because the plugin stylesheet that hid it was in a 404 bundle.

## Follow-up pass (same day): technical fixes

- **Live cache assets made local.** The 8 missing SiteGround combined-CSS bundles also 404 on gather.nexus itself, so they were rebuilt from the bundles that still load. Those split exactly into plugin stylesheets: Font Awesome 4.7 + WP Tabs icons (`assets/vendor/css/plugin-icons.css`) and BetterDocs (`assets/vendor/css/betterdocs.css`). Contact also gets Ninja Forms' `display-structure.css`. Fonts, the Ninja Forms image and the BetterDocs, simplebar and Mailchimp scripts are local too. Built by `scripts/vendor-live-assets.js`; pages rewritten by `scripts/localise-live-assets.js` (88 pages, idempotent, skips locked pages). Run both again after any `npm run sync:live:force`.
- The honeypot rule in refresh-align.css was removed: the plugin stylesheet hides it again.
- `/knowledge-centre` and `/knowledge-centre/` now resolve locally (server clean URLs, matching vercel.json). `/group-financial-control` 301s to `/intercompany-control`, as on the live site (server + vercel.json).
- Mobile overflow fixed: KC hub filter row bleeds by the real `.wrap` gutter (page-extensions.css); `.table-responsive` scrolls (refresh-align.css).
- `scripts/verify-links.js` resolves root-relative links, clean URLs and vercel.json redirects, and checks all pages. Live-only URLs are listed separately. Covered by `server/test/verify-links.test.js`.
- Contact form tested in the browser with the live endpoint intercepted (no real submission sent).

## Open issues found, not fixed

- 8 of 12 live `siteground-optimizer-combined-css-*.css` bundles return 404: contact, docs (5 pages), lp/usa_001_332026, news-latest, website-terms-of-use, cookie-policy, integrations/quickbooks, blog. Any plugin styling in them is missing locally. The durable fix is to copy the needed CSS into `assets/` rather than load the live cache.
- /knowledge-centre/ returns 404 locally (the hub is `knowledge-centre.html`).
- Horizontal overflow at 390px on /knowledge-centre/how-to-consolidate-acquired-company/ and /knowledge-centre.html. Present before this pass.
- `npm run verify` link check resolves root-relative links as folder-relative, so it reports false failures on every page.
- From the project record, still open: About team cards and repeated testimonial (content, needs owner input).
