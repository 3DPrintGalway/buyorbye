# Technical SEO status

✅ done · 🟡 partial · ⬜ to do · 👤 needs the owner

| Item | Status | Notes |
|---|---|---|
| Rendering | 🟡 | Static HTML for all pages; quiz results render client-side (fine: they're personal, not ranking pages). Content pages in Phase 2 will be static. |
| Unique titles and descriptions | ✅ | Every page; quiz sets them per category. |
| Canonical URLs | ✅ | All pages; quiz canonical = `/quiz?c=<category>`. |
| XML sitemap | ✅ | `public/sitemap.xml` (update when Phase 2 pages are added). |
| robots.txt | ✅ | Blocks `/go/` and `/api/`. |
| Semantic HTML, landmarks | ✅ | `header`, `nav` (labelled), `main`, `footer`, `article`, skip link. |
| Heading hierarchy | ✅ | One `h1` per page; results use `h1` → `h2` groups → `h3` items. |
| Breadcrumbs | 🟡 | On methodology and about (visible + JSON-LD). Add to Phase 2 pages. |
| Internal linking | 🟡 | Header/footer static and crawlable; setup cards link to results. Phase 2 hubs will add depth. |
| Image alt text | ✅ | No content images yet; icons are `aria-hidden`. |
| Image optimisation | ⬜ | Phase 2 when product images arrive (WebP/AVIF, width/height set, lazy). |
| Open Graph / social | 🟡 | Per-page title/description; one shared image. Per-page images in Phase 3. |
| Status codes | ✅ | Custom 404 (noindex); 301s for old Shopify URLs. |
| Duplicate content | ✅ | Quiz parameter URLs canonicalise to the category; `/#categories` kept as an anchor alias. |
| Structured data | 🟡 | Organization, WebSite, BreadcrumbList. Article/Product/Review only once real review pages with visible content exist; no ratings until there are real ratings. |
| HTTPS / HSTS | ✅ | Netlify certificate + HSTS header. |
| Core Web Vitals | 🟡 | Light pages (no framework). Remaining: self-host the display font, reserve hero card height (done, `min-height`). Measure in Search Console once traffic exists. |
| Google Search Console | 👤 | Owner verifies with a DNS TXT record in Netlify DNS (preferred) or a meta tag; then submit `https://buyorbye.ie/sitemap.xml`. |
| Pinterest domain verification | 👤 | Owner gets the `p:domain_verify` meta tag from Pinterest; add it to the `@head` block in `tools/build-pages.mjs`. |
