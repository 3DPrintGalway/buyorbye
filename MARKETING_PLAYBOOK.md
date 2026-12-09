# Marketing playbook

Goal: send people from short videos and pins to a setup page that matches the post exactly.

## The format

"Would you buy it… or bye?" One product or one setup, the honest verdict, the price, and "full setup at buyorbye.ie". The site's verdict badges (Buy / Worth it if / Bye) are the visual signature: use the same colours and words in every overlay.

## Channels and sizes

| Channel | Size | Best content | Link target |
|---|---|---|---|
| TikTok, Reels, Shorts | 1080 × 1920 | 15–40s verdicts, "€46 tent vs €260 tent", "don't buy a €1,000 printer as a beginner" | Matching popular setup or quiz URL with answers |
| Pinterest | 1000 × 1500 | Setup checklists ("Beginner 3D printing setup: €265–395"), Buy vs Bye comparisons | Setup URL (Phase 2: `/setups/<slug>`) |
| Instagram feed | 1080 × 1350 | Carousels: one product per slide with Why buy / Why bye | Link in bio → homepage `#setups` |
| Facebook / Threads / X | 1080 × 1080 | Single verdict, budget breakdown | Quiz category URL |
| Link previews | 1200 × 630 | Automatic (Open Graph) | — |

## Tracking every post

Add UTM parameters to every link so GA4 shows which posts bring clicks:

`https://buyorbye.ie/quiz?c=3d-printing&utm_source=tiktok&utm_medium=social&utm_campaign=a1mini-verdict`

The site keeps these for the visit and attaches them to quiz and affiliate-click events. Outbound clicks are clicks, not sales: confirm sales in Amazon Associates and Awin reports.

## What to measure (GA4)

| Metric | How |
|---|---|
| Quiz completion rate | `quiz_complete` ÷ `quiz_start` |
| Drop-off by question | `quiz_step` count by `step` |
| Affiliate click-through rate | `affiliate_click` ÷ `recommendation_view` |
| Clicks by network / retailer / category | `affiliate_click` broken down by `affiliate_network`, `retailer`, `category` |
| Revenue per visitor | Monthly commission (Amazon + Awin reports) ÷ GA4 users |
| Traffic source performance | Any event by `utm_source` / `utm_campaign` |
| Returning visitors | GA4 "Returning users" |

## Cadence

3–4 short videos a week, the same video on TikTok, Reels and Shorts. One pin per popular setup, refreshed monthly. Boost only proven videos (€5–10/day) once organic results show which ones convert.

## Rules

Disclose affiliate links in every post (#ad or "affiliate link" where commission applies). Never show a price as a deal unless it's verified on the day. Never call a product tested unless it was.
