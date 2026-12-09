# BuyOrBye design system

Identity: **paper, ink and three verdict colours.** Warm off-white paper, near-black ink, and colour used almost only to carry a verdict. Editorial rather than SaaS: flat surfaces, hairline borders, one soft shadow, no gradients or glass.

All tokens live at the top of `public/assets/style.css` as CSS custom properties, with dark-mode values for both `prefers-color-scheme` and the manual toggle (`data-theme`).

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f6f2ea` | `#12110d` | Page background |
| `--surface` | `#fffdf8` | `#1b1914` | Cards |
| `--surface-2` | `#efe9dd` | `#24211b` | Inset panels, chips, bar tracks |
| `--ink` | `#17150f` | `#f2ede3` | Text, primary buttons |
| `--muted` | `#625c50` | `#aaa292` | Secondary text (≥ 4.5:1 on `--bg`) |
| `--line` / `--line-strong` | `#e2dbcd` / `#cfc6b4` | `#302c24` / `#4a443a` | Borders |
| `--buy` / `--buy-soft` | `#12784a` / `#e2f1e8` | `#4fcf8d` / `#15291d` | **Buy** verdict only |
| `--cond` / `--cond-soft` | `#92400e` / `#fbeed7` | `#f0b44c` / `#33270f` | **Worth it if** verdict only |
| `--bye` / `--bye-soft` | `#b8322b` / `#f9e5e1` | `#ff8073` / `#351a18` | **Bye** verdict only, logo "Bye" |
| `--mark` | `#ffd447` | `#e2bc2e` | Highlighter underline, "Sponsored" badge |
| `--focus` | `#1d4ed8` | `#8ab4ff` | Keyboard focus ring (never removed) |

Rule: green, amber and red mean Buy, Worth it if and Bye. Don't use them for decoration.

## Type

- Display: **Bricolage Grotesque** 400/700/800 (Google Fonts, `display=swap`). Headings, prices, logo.
- Body: system UI stack (fast, no extra download).
- Scale: `--fs-xs .78rem` (labels, uppercase + .1em tracking), `--fs-sm .875rem`, `--fs-md 1rem`, `--fs-lg 1.2rem`, `--fs-h3 1.35rem`, `--fs-h2 clamp(1.7–2.4rem)`, `--fs-h1 clamp(2.3–4.2rem)`.
- Numbers in prices use `font-variant-numeric: tabular-nums`.

## Space, shape, motion

- Spacing on a 4px grid: `--s1` 4 · `--s2` 8 · `--s3` 12 · `--s4` 16 · `--s5` 24 · `--s6` 32 · `--s7` 48 · `--s8` 72.
- Radius: `--radius` 12px (cards), `--radius-sm` 8px (inner panels), `--radius-pill` (buttons, chips). Verdict badges 6px.
- Shadow: one, `--shadow`, used on the hero example card only.
- Motion: `--dur .15s`, `--ease cubic-bezier(.2,.7,.3,1)`. Hover lifts of 1–3px; quiz steps fade up 6px. All motion off under `prefers-reduced-motion`.

## Components

| Component | Class | Notes |
|---|---|---|
| Verdict badge | `.vbadge.buy / .cond / .bye` | Labels: "Buy", "Worth it if", "Bye". The signature element: use on site, social templates and video overlays. |
| Evidence tag | `.etag` | "Research-based" (default) or "Hands-on tested" (only when set by hand in the catalog `evidence` column). |
| Button | `.btn`, `.btn-ghost`, `.btn-buy`, `.btn-sm` | Min height 44px (38px for `.btn-sm` in header). `.btn-buy` only for essential items' retailer links. |
| Product card | `.item` | Tags row, name, Why buy / Why bye panels, CTA, "Also consider". |
| Budget comparison | `.budget .tiers` | Bars for each budget level; user's choice in `--buy`. |
| Example result | `.demo` | Hero only; always labelled "Example result". |
| Setup card | `.setup` | Popular setups; totals computed live from the catalog. |
| Category card / chip | `.cat`, `.chip-link` | Primary categories as cards, secondary as chips. |

## Breakpoints

Mobile-first. Layout changes at 460px (nav text links hide, button stays), 640px (verdict panels stack), 720/760px, 860px (report head and trust section stack), 900px (hero and category grid stack). Checked at 390px and 1440px with no horizontal scroll.

## Voice in UI copy

Plain, short, second person. Say what it costs and what's wrong with it. No hype words, no fake urgency, no "best ever".
