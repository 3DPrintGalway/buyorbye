# Implementation plan

Principles: keep the static site and the CSV/JSON data model, no framework migration, no new runtime dependencies. Small grouped commits, each tested against all 900 quiz combinations.

## Phase 1: commercial foundation (this release)

| Step | Work | Audit # |
|---|---|---|
| 1.1 | Design tokens refined (verdict colours, focus ring, spacing, radii, motion), `DESIGN_SYSTEM.md` | 15 |
| 1.2 | Static header/footer stamped into every page by `tools/build-pages.mjs`; new nav: Categories, How we pick, About, Promote, "Build my setup" button | 3 |
| 1.3 | Homepage: hero with a live example stack (real catalog data, labelled "Example"), primary categories first, popular setups (preset quiz answers), how it works, transparency section, BuyOrBye Brief block (only when a provider is connected) | 11 |
| 1.4 | Truthful budget bands from real stack totals; results budget summary | 2, 7 |
| 1.5 | Results as a report: essential / worth adding / skip groups, evidence label, alternatives, editable answers, disclosure next to links | 7, 8 |
| 1.6 | Amazon price wording; "Check today's price" CTA | 1 |
| 1.7 | Browser Back works inside the quiz; ARIA fixes | 9, 15 |
| 1.8 | Analytics events (quiz_start, quiz_step, quiz_complete, affiliate_click with retailer/network, share) + UTM capture | 10 |
| 1.9 | `/methodology`, `/about`; Organization/WebSite JSON-LD; canonicals; HSTS | 5, 12, 16 |
| 1.10 | Tests in repo (`tools/test-engine.mjs`), CHANGELOG, SEO_CHECKLIST, LAUNCH_CHECKLIST, README | — |

## Phase 2: content and discoverability

- Data-driven static page generator (same script as 1.2): `/3d-printing`, `/desk-setups`, `/content-creation`, `/setups/<slug>`, `/guides/<slug>`, `/reviews/<slug>`, `/compare/<slug>` from Markdown + catalog rows.
- Verdict system on product records: `verdict` (buy / bye / conditional), `evidence` (hands-on / research / not tested), `reviewed_on`, `author`.
- Product images from Awin feeds or owner photos; `image` column.
- Self-hosted fonts.
- Start with 3–5 high-quality pages (owner input needed), not bulk pages.

## Phase 3: distribution

- Per-page OG images, social template preview/export page (Pinterest 1000×1500, 9:16, 4:5, 1:1, OG 1200×630).
- Newsletter (MailerLite) with double opt-in; welcome, weekly Brief, setup summary templates.
- Shareable result card image.

## Phase 4: documented only

Price history, price-drop alerts, community voting, accounts, multi-country retailers, sponsored partnership management, browser extension, white-label quiz. None start until traffic justifies them.

## Owner decisions that change the plan

1. Typed euro budget instead of tiers (would replace 1.4's bands).
2. Which products are hands-on tested.
3. Editing workflow: Google Sheet vs GitHub.
4. Newsletter provider and GA4 ID.
