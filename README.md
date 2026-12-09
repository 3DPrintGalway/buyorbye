# BuyOrBye stack finder

4 questions → a costed gear stack with honest *Why buy / Why bye* notes and price-check links.

A static site plus two small Netlify Functions, hosted on your existing Netlify account (same as 3dprintgalway.ie).

```
public/                the website
  index.html           home (example result, categories, popular setups, methodology summary)
  methodology.html     how products are picked and how the site makes money
  about.html           who runs BuyOrBye
  quiz.html            quiz + results (/quiz?c=3d-printing|home-office|podcasting|coffee|garden|camping)
  promote.html         €29/month partner listings
  privacy.html  terms.html  contact.html  404.html
  data/catalog.csv     products (the site's own copy; a Google Sheet can override it)
  data/quiz.json       questions, budget levels, slots, optional slots, popular setups, tips
  data/settings.json   Amazon tag, Awin ID, Stripe links, socials, your details
netlify/functions/
  go.mts               /go/<id>  → finds the product → redirects to the shop (with your affiliate tracking)
  catalog.mts          /api/catalog → serves the live catalog
lib/catalog.mjs        shared link rules
tools/build-pages.mjs  writes the shared <head> tags, header and footer into every page (runs on each deploy)
tools/test-engine.mjs  tests every quiz answer combination and every link: `node tools/test-engine.mjs`
```

Project docs: `AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `DESIGN_SYSTEM.md`, `CHANGELOG.md`, `SEO_CHECKLIST.md`, `MARKETING_PLAYBOOK.md`, `LAUNCH_CHECKLIST.md`.

---

## 1. Your details: `public/data/settings.json`

| Field | What to put |
|---|---|
| `amazonTag` | Your amazon.ie store ID (`buyorbye0e4-21`). Empty = Amazon links work but earn nothing |
| `awinPublisherId` | Your Awin publisher ID (top-left of the Awin dashboard, a number) |
| `awinMerchants` | Awin advertisers you're **approved** with: OutIn `36144`, Decathlon Ireland `37550`, Anthbot Denmark `127127`. Add Bambu Lab `46345` when they approve you |
| `stripeListingLink`, `stripeTipLink` | Stripe Payment Links (section 5). Empty = "Email us to apply" and no tip button |
| `tiktokUrl`, `instagramUrl`, `youtubeUrl` | Your BuyOrBye profiles, shown in the footer |
| `contactEmail`, `legalName`, `tradingAddress` | Required by EU e-commerce rules. A business or virtual address is fine instead of your home |
| `ga4Id`, `metaPixelId` | Optional. Empty = no cookie banner at all |
| `newsletterFormAction` | Optional MailerLite/Brevo form URL. Empty = signup box hidden |

---

## 2. Products: the catalog

Edit `public/data/catalog.csv` directly, or (easier) use a Google Sheet:

1. **Google Sheets → File → Import** → upload `catalog.csv`.
2. **File → Share → Publish to web** → that sheet → **Comma-separated values (.csv)** → **Publish** → copy the link.
3. In Netlify: **buyorbye → Project configuration → Environment variables → Add** `CATALOG_CSV_URL` = that link (scope: Functions) → redeploy once.

After that, sheet edits go live within about 5 minutes. If the sheet ever breaks, the site falls back to its own copy.

### Columns

| Column | Meaning |
|---|---|
| `id` | Unique, lowercase, no spaces. Becomes `/go/<id>`. **Never change an id once live** |
| `category` | `3d-printing`, `home-office`, `podcasting`, `coffee`, `garden`, `camping` |
| `slot` | Which position it fills (see `slots` in quiz.json, e.g. `printer`, `brewer`, `software`) |
| `tiers` | `starter`, `mid`, `premium`, separated by `\|` |
| `goals` | Goal answers it suits, e.g. `beginner\|cosplay`, or `any` |
| `priorities` | Priority answers it's best for, or `any` |
| `experience` | Usually `any` |
| `name` | Product name |
| `price_min`, `price_max` | Typical price range in euro. `0` and `0` = "skip it" (or "Free" if it has a link) |
| `price_note` | For monthly or repeat costs (e.g. `per month`). Left out of the total |
| `why_buy`, `why_bye` | Two short points each, separated by `\|` |
| `link` | See below |
| `retailer` | Shown on the button: "Check price at Amazon" |
| `video` | Optional link to your TikTok/Reel/Short about it. Adds a "▶ Watch our take" button |
| `featured` | `TRUE` = paid partner card (not used inside stacks) |
| `evidence` | Optional. `tested` = shows "Hands-on tested". Anything else or empty = "Research-based". Only set `tested` for products you've actually used |
| `active` | `FALSE` hides the row everywhere |

### Link formats (one per programme)

| Programme | Write it like this |
|---|---|
| **Amazon** (search) | `amzn:Sage Bambino Plus` |
| **Amazon** (exact product, better) | `asin:B0CXXXXXXX` (the code in the Amazon product URL) |
| **Awin** (OutIn, Bambu Lab, Currys…) | `awin:<advertiser ID>:<product page URL>` e.g. `awin:36144:https://outin.com/products/outin-lattogo` |
| **PartnerStack** (Descript, Riverside…) | Paste your full PartnerStack referral link `https://…` |
| **Anything else** | Any full `https://` link |

Awin links only get tracking when the advertiser ID is in `awinMerchants`; otherwise they go straight to the shop, so nothing breaks while you wait for approval. Each Awin click carries the product id as a click reference, so Awin reports show which product sold.

**How a stack is picked:** for each slot, rows in the chosen budget tier whose `goals` include the visitor's goal (or `any`) are ranked by priority match. If a tier has nothing, the nearest tier is used.

---

## 3. Deploying

The site is the Netlify project **buyorbye**. To redeploy after changes, ask Claude, or from this folder:

```
npx netlify deploy --prod
```

Netlify runs `node tools/build-pages.mjs` on every deploy (no dependencies), which stamps the header and footer into each page. After editing `settings.json` (socials, tip link, address) the next deploy updates the footer automatically. Before pushing changes to the catalog or quiz, run `node tools/test-engine.mjs`: it must end with `total problems: 0`.

### quiz.json extras

| Field | Meaning |
|---|---|
| `primary` | `true` = shown as a big card on the homepage; others appear as "Also covered" chips |
| `optional` | Slots shown as "Worth it if" instead of "Buy" (e.g. a 3D printer enclosure) |
| `setups` | Popular setups on the homepage: a title, a blurb and a full set of quiz answers. Prices are computed live |

Items priced `0`–`0` with no link, or named "Skip …", are shown as **Bye**.

---

## 4. Domain

buyorbye.ie currently runs your Shopify store. Pick one:

- **Subdomain (keeps the shop):** e.g. `stack.buyorbye.ie`. In Netlify: **Domain management → Add a domain** → `stack.buyorbye.ie`. Then add the CNAME record Netlify shows you, wherever buyorbye.ie's DNS is managed (Shopify or Hosting Ireland).
- **Main domain (replaces the shop):** move the shop to `shop.buyorbye.ie` first, then point `buyorbye.ie` at Netlify.

---

## 5. Stripe: listings and tips

1. Stripe → **Product catalog → Add product**: "BuyOrBye partner listing", **€29, recurring monthly**.
2. **Payment Links → New**. Add custom fields: Business name, Product URL, Category (dropdown of the 4 categories).
3. Paste the link into `stripeListingLink`. Do the same for a €3 one-off tip ("let customers choose what to pay") in `stripeTipLink`.

When a listing comes in, review it, then add a catalog row with `featured` = `TRUE`. To end it, set `active` to `FALSE`.

---

## 6. Affiliate rules the site already follows

- Buttons, copied stacks, emails and PDFs use `/go/…` links, never raw Amazon links (Amazon doesn't allow its links in emails or offline material).
- Prices are typical **ranges**, not live prices.
- Disclosure next to buttons, in the footer and in the terms, including "As an Amazon Associate we earn from qualifying purchases."
- Outbound links are `rel="sponsored nofollow"`, and `/go/` is blocked in robots.txt.

## 7. Click stats

- Netlify: **Logs → Functions → go** shows every product click (no cookies needed).
- Awin, Amazon and PartnerStack dashboards show the sales.
- With GA4 set and the visitor accepting cookies: `quiz_complete`, `stack_view`, `affiliate_click`, `video_click`.

## Before launch

- [ ] settings.json: Amazon tag, Awin ID, name, address, email
- [ ] Prices checked (estimates from November 2026)
- [ ] Top sellers switched from `amzn:` to `asin:` links
- [ ] PartnerStack links pasted in for Descript and Riverside, if you're approved
- [ ] Domain decided and connected
- [ ] One `/go/` link per category tested, with your tag or Awin ID visible in the final URL
- [ ] Sitemap submitted in Google Search Console
