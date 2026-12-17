# Changelog

## 17 December 2026

- New guide page: `/best-beginner-3d-printer-ireland`, linked from the footer and sitemap. Bambu Lab A1 and A1 mini now link to their product pages; A1 price updated.
- Fixed 14 live Decathlon entries whose links returned "page not found". Three link straight to the product; the rest go to the matching category page until a direct address is confirmed.
- Replaced the out-of-stock Arpenaz 10° sleeping bag with the Quechua Comfort 10°C. Updated Decathlon prices.

## 13 December 2026

- Cloudflare Web Analytics (cookieless): set `cloudflareAnalyticsToken` in `public/data/settings.json` to turn it on. Loads without the cookie banner because it sets no cookies. Privacy page updated.

## 2026-12-09: Phase 1 (commercial foundation)

### Added
- `AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `DESIGN_SYSTEM.md`, `SEO_CHECKLIST.md`, `LAUNCH_CHECKLIST.md`, `MARKETING_PLAYBOOK.md`.
- `tools/build-pages.mjs`: writes shared head tags, header and footer into every page (runs on each Netlify deploy).
- `tools/test-engine.mjs` now in the repo: all 900 quiz combinations, link resolution, plus integrity checks (optional slots exist, popular setups valid, every setup has at least one "Buy").
- Homepage: live "Example result" card, primary categories first with others as chips, Popular setups (computed from the catalog), How it works, "How we pick, and how we get paid" with a label legend, The BuyOrBye Brief block (shown only when a newsletter provider is configured).
- `/methodology` and `/about` pages with breadcrumbs and BreadcrumbList JSON-LD.
- Organization + WebSite JSON-LD on the homepage.
- Results: Buy / Worth it if / Bye groups, evidence tag, "Also consider" alternatives (up to two per item), price of the same setup at each budget level, essentials-only total, editable answer chips.
- Engine: `tierRanges()` and `verdictOf()`; alternatives returned with each pick.
- `quiz.json`: `primary`, `optional` slots per category, `setups`, `budgetQuestion`.
- Analytics events: `quiz_start`, `quiz_step`, `quiz_complete`, `recommendation_view`, `affiliate_click` (with retailer, affiliate network, tier), `answer_edit`, `setup_share`, `setup_open`, `category_select`, `newsletter_submit`, `tip_click`. UTM parameters kept for the session and attached to events. Country = IE.
- `Strict-Transport-Security` header. Netlify build command.

### Changed
- Budget question now shows the real price of the whole setup at each level, computed live, instead of fixed bands that 26 of 900 setups broke.
- Amazon products: "Check today's price at Amazon" and a "typical price" caption.
- Navigation: Popular setups, How we pick, About, "Build my setup" button.
- Footer: Categories / BuyOrBye / Legal columns, affiliate disclosure, cookie settings.
- Design tokens: amber "Worth it if" colour, blue focus ring, spacing and radius scales, smaller radii.
- Tip box no longer says "ad-free" (sponsored listings exist).
- Quiz `<title>` and description set per category; canonical points to the category quiz.

### Fixed
- Browser Back now steps back through quiz questions instead of leaving the quiz.
- Navigation and footer links are visible to crawlers without JavaScript; no layout shift when they appear.
- Women's MT500 jacket (`cj-mt500-w`) now shown as an alternative instead of never appearing.

### Preserved
- Recommendation scoring, all catalog data, `/go/` tracking and Awin approval gating, share/copy/PDF/email, Stripe links, Shopify redirects, consent-gated analytics, light/dark mode.
