# BuyOrBye audit

Date: 9 December 2026 · Commit audited: `813feec` · Live: https://buyorbye.ie

Severity: **Critical** = legal/commercial risk or broken promise to users · **High** = hurts trust, conversions or SEO noticeably · **Medium** = worth fixing in Phase 1–2 · **Low** = polish.

## 1. What the site is

| Area | Finding |
|---|---|
| Stack | Static HTML + vanilla JS (no framework, no build step), hosted on Netlify. Two Netlify Functions in TypeScript: `/go/:id` (affiliate redirect) and `/api/catalog`. |
| Data | No database. `public/data/catalog.csv` (137 products), `quiz.json` (6 categories, questions, slots), `settings.json` (IDs, links, legal). Catalog can also come from a published Google Sheet via `CATALOG_CSV_URL`. |
| Pages | `/` home, `/quiz?c=<id>` quiz and results, `/promote`, `/privacy`, `/terms`, `/contact`, `/404`. |
| Recommendation logic | `public/assets/engine.js`: one product per slot, filtered by tier, scored on goal (exact 10 / any 6), priority (+3 / any +1) and experience (+1); falls back to the nearest tier. Same file runs in Node for tests. |
| Affiliate links | Central rules in `lib/catalog.mjs` (server) mirrored in `common.js` (browser preview). Formats: `amzn:` search, `asin:`, `awin:<mid>:<url>` (tracked only for approved advertisers in `settings.awinMerchants`), plain `https://`. All clicks go through `/go/<id>` with `rel="sponsored nofollow noopener"`. |
| Analytics | GA4 and Meta Pixel supported, loaded only after consent. No IDs set, so nothing is tracked today. Events coded: `quiz_complete`, `stack_view`, `affiliate_click`, `video_click`, `tip_click`. |
| Admin | None. Editing = change the CSV/JSON in GitHub (or the Google Sheet). No auth surface exists, which is also a security positive. |
| Tests | `tools/test-engine.mjs` (kept outside the repo until now): runs all 900 quiz combinations, checks every slot fills and every link resolves. Last run: 900 combos, 0 problems. |

Preserve: the quiz flow, Why buy / Why bye cards, share/copy/PDF/email, `/go/` tracking, Awin approval gating, consent-gated analytics, Shopify redirects in `netlify.toml`, light/dark mode, Stripe listing and tip links.

## 2. Findings

| # | Severity | Area | Finding | Proposed fix | Phase |
|---|---|---|---|---|---|
| 1 | Critical | Affiliate compliance | 71 Amazon products show euro prices typed in by hand. Amazon's Associates rules generally only allow showing Amazon prices that come from its Product Advertising API and are kept current. | Present prices as "typical price" (market guide, not Amazon's price), make the button say "Check today's price at Amazon", and switch to API prices once PA-API access is granted (needs qualifying sales). Business owner to confirm the approach. | 1 |
| 2 | Critical | Trust | Budget question promises bands ("Under €400") that 26 of 900 stacks exceed. E.g. Garden "Starter, under €700" returns €917–1,718; Home office "Starter, under €400" returns €570. | Re-label each band from real stack totals so the promise is true, and show an honest budget summary on results (band, stack total, headroom or overspend). | 1 |
| 3 | High | SEO / CLS | Header, navigation and footer are injected by JavaScript after `settings.json` loads. Crawlers that don't run JS see no navigation or internal links, and the page jumps when they appear. | Static header/footer written into every HTML file by a small no-dependency script (`tools/build-pages.mjs`); JS only fills settings-driven bits. | 1 |
| 4 | High | Content / SEO | Only one indexable content page (the home page). Quiz results are client-rendered and parameter-based, so nothing ranks for "best 3D printer for beginners Ireland" etc. | Phase 2: category hubs, setup pages, guides, reviews and comparisons as static pages generated from data files. | 2 |
| 5 | High | Trust | No methodology or about page; no evidence labels. Nothing says how products are chosen or whether anything was tested. | Add `/methodology` and `/about` now. Label every product "Research-based" until the owner marks items as hands-on tested. | 1 |
| 6 | High | Product imagery | No product images anywhere. | Use Awin product feeds (OutIn, Decathlon, Anthbot) or owner's own photos. Do not hotlink retailer images. | 2 |
| 7 | Medium | Results UX | No budget summary, no essential vs optional grouping, no alternatives, answers can't be edited without restarting. | Budget summary, "Essential / Worth adding / Skip" grouping, up to two alternatives per slot, editable answer chips. | 1 |
| 8 | Medium | Data | `cj-mt500-w` (women's MT500 jacket) can never be picked because it ties with the men's version and loses. | Alternatives list surfaces it. | 1 |
| 9 | Medium | Quiz UX | Browser Back leaves the quiz entirely instead of going to the previous question. | Push history state per question. | 1 |
| 10 | Medium | Analytics | Events lack retailer / network / UTM source; no `quiz_start` or step events, so completion rate can't be measured. | Add events and UTM capture (session only, no personal data). | 1 |
| 11 | Medium | Homepage | All six categories have equal weight; no example of what a result looks like; no trust section beyond "Our promise". | Primary three first, live example stack in hero, popular setups, transparency section. | 1 |
| 12 | Medium | SEO | No structured data. `quiz.html` has no canonical. Same `og.png` everywhere. | Organization + WebSite JSON-LD; canonical on quiz pointing to the category; per-page OG images in Phase 3. | 1 / 3 |
| 13 | Medium | Performance | Google Fonts loaded from a third party (extra DNS + render-blocking CSS). | Self-host the WOFF2 file (needs a one-off download). | 2 |
| 14 | Medium | Legal | Trading address is "Co. Galway" placeholder; no cookie policy page (covered inside privacy); no sponsored-content section beyond terms. | Owner supplies address; legal pages reviewed by a professional. | Owner |
| 15 | Low | Accessibility | Progress bar uses `role="progressbar"` on a decorative group; option buttons lack `aria-pressed`; `.skip` link off-screen technique fine. Focus ring uses yellow `--mark`, which is low-contrast on the light background. | Fix ARIA, darker focus ring on light theme. | 1 |
| 16 | Low | Security | Good: CSP-adjacent headers set, no secrets in repo, all user-visible strings escaped (`BOB.esc`), `/go/` only redirects to resolved catalog links (no open redirect). Missing: `Content-Security-Policy` and `Strict-Transport-Security` headers. | Add HSTS now; CSP after fonts/analytics hosts are final. | 1 |
| 17 | Low | Data | No product has a video yet (`video` column empty). | Owner's content pipeline. | Owner |

## 3. Things verified, not assumed

- Back button inside the quiz: exists (in-page), browser Back does not.
- `rel="sponsored nofollow noopener"` on product and partner links: present.
- Consent banner: only shown when an analytics ID exists; currently none, so no banner. Correct behaviour.
- Newsletter: form exists in results, hidden until `newsletterFormAction` is set. Correct: nothing pretends to send email.
- Awin links: only tracked for `36144`, `37550`, `127127`; Bambu (`46345`) falls back to a plain link until approved.

## 4. Not in scope of this codebase

No user accounts, no database, no admin routes: nothing to secure there and no destructive operations possible. Recommendation: keep it that way (Google Sheet or GitHub edits) until content volume justifies a CMS.
