# Jaeiro — Brand Implementation Notes

Applying Jaeiro's visual identity + logo system across the existing MVP, using only the assets in `/public/brand/`. No redesign, no new assets, no SVGs required.

> Note: the placeholder version of this file referenced SVG files (`logo.svg`, `logo-mark.svg`, `logo-horizontal.svg`, `favicon.svg`). **Those files do not exist in the project.** Only the PNGs + `brand-colors.json` below are real, and only those were used.

## 1. Brand files found (actual)

| File | Size | Dimensions | Notes |
|---|---|---|---|
| `public/brand/brand-colors.json` | 838 B | — | Color + typography + radius tokens (source of truth) |
| `public/brand/logo.png` | 1.20 MB | 1254×1254 | Square brand mark (orange "ج/J" with a pizza-slice negative space on cream) |
| `public/brand/logo-mark@2x.png` | 1.20 MB | 1254×1254 | **Byte-identical to logo.png** |
| `public/brand/favicon.png` | 1.20 MB | 1254×1254 | **Byte-identical to logo.png** |
| `public/brand/favicon copy.png` | 1.20 MB | 1254×1254 | **Byte-identical to logo.png** |
| `public/brand/reference.png` | 1.20 MB | 1254×1254 | **Byte-identical to logo.png** — treated as design reference only |

> **Key finding:** all five PNGs are the same image — a **square** brand mark, not a horizontal wordmark lockup. So the "full logo" in-product is built as a lockup: the square mark + a Persian text wordmark «جایی‌رو» (centralized in `<Logo>`). No SVGs exist; none were required.

## 2. Which asset is used where

| Asset | Used in |
|---|---|
| `logo.png` | OpenGraph image (`metadata.openGraph.images`) |
| `logo-mark@2x.png` | The single source for the in-app mark via `<LogoMark>` → header, footer, admin sidebar + mobile topbar, home hero, login, onboarding, chatbot hero, empty/loading states |
| `favicon.png` | Source for the generated app icons (`src/app/icon.png` 256², `src/app/apple-icon.png` 180²) |
| `favicon copy.png` | **NOT used** — identical to `favicon.png`; the space in the filename is also Next-unfriendly. |
| `reference.png` | Design reference only — never placed in the UI. |

**Why `<LogoMark>` points at `logo-mark@2x.png` and not `logo.png`:** they're identical, but semantically the mark is the compact element. Swapping to a real horizontal lockup later only requires editing `src/components/brand/Logo.tsx`.

## 3. `favicon copy.png`

Not used. It is byte-identical to `favicon.png`, and the space in its name breaks clean static-URL/Next-metadata usage. `favicon.png` is the active favicon source. (Per the task's allowance: we reference `favicon.png` instead of `favicon copy.png`.)

## 4. Colors read from `brand-colors.json`

```
primary #F2620E · primary_alt #FF6B1A · primary_foreground #FFFFFF
primary_hover #D94F06 · primary_pressed #B94104 · primary_soft #FFF0E7
accent #C86A4A
background #FFF5EC · surface #FFFFFF · surface_warm #FFF9F2
border #E8D8C2 · muted #F6E8D8
text_primary #1F1F1F · text_secondary #6F6258
success #3F8F5B · warning #F4A62A · error #D84C3E
rating_good #3F8F5B · rating_mid #F4A62A · rating_low #D84C3E
map_pin #F2620E
typography.fa "Vazirmatn, Tahoma, Arial, sans-serif" · typography.latin "Sora, Inter, Arial, sans-serif"
radius: card 24px · button 14px · input 16px
```

## 5. Theme tokens changed (`tailwind.config.ts` + `globals.css`)

- **`canvas` → `#FFF5EC`** (was `#FAF8F5`): the whole app now sits on the warm brand background.
- Added **`surface-warm` `#FFF9F2`**, **`muted` `#F6E8D8`**, **`accent` `#C86A4A`**.
- **`brand` ramp** re-derived from brand-colors: `500 #F2620E`, `600 #D94F06` (hover), `700 #B94104` (pressed), `50 #FFF0E7` (soft). Button hover/active states now match the brand exactly.
- **`ink` neutral ramp re-tinted warm** (brown-grey) so every existing `text-ink-*`/`border-ink-*`/`bg-ink-*` class inherits brand warmth centrally: `900 #1F1F1F` (text primary), `500 #6F6258` (text secondary), `200 #E8D8C2` (border).
- **Semantic colors** → `success #3F8F5B`, `warning #F4A62A`, `danger #D84C3E`; added **`rating.good/mid/low`**.
- **Radii** mapped to brand: `lg 0.875rem`(button 14px), `xl 1rem`(input 16px), `3xl 1.5rem`(card 24px). `.card` → `rounded-3xl`, `.input-base` → `rounded-xl`.
- Softer, warmer `shadow-card` / `shadow-pop` (brown-tinted).
- `globals.css` exposes the palette as CSS variables (`--brand`, `--canvas`, `--border`, …) and sets `body` to `bg-canvas text-ink-900`.
- Typography: **Vazirmatn was already configured and kept** (Persian-first, loaded via CDN with a system fallback). The Latin stack (Sora/Inter) was left as a documented option; no paid/unavailable font added.

## 6. Components updated

- **New:** `src/components/brand/Logo.tsx` → `<Logo>` (mark + responsive wordmark) and `<LogoMark>` (rounded app-icon tile, aspect-ratio preserved, `next/image` with width/height to avoid layout shift).
- **New:** `BrandLoading` in `src/components/ui/states.tsx` (pulsing mark + label).
- **Updated:** `Header` (logo lockup, responsive wordmark), `Footer` (logo + warm surface), `AdminShell` (mark in sidebar + mobile topbar), `EmptyState` (optional `brandMark` prop + 24px radius + warm surface), `MapView` (warm map canvas + brand grid), and — via the token re-map — `Button`, `Input/Textarea/Select`, `Tag/StatusPill`, `Modal`, `Tabs`, `RatingStars`, all cards (`VendorCard`/`ReviewCard`/`EventCard`/`CollectionCard`/`UserRankCard`) and `AdminTable` inherit the new palette/radii automatically.

## 7. Pages checked / touched

Logo/brand explicitly placed in: **Home hero, Login, Onboarding, Chatbot, Footer, Header, Admin layout.**
Inherit brand tokens (verified rendering, no hardcoded brand colors): **Map, Leaderboard, Collections (list+detail), Events (list+detail), Vendor page, Review submit, Profile, Add Vendor, Public user,** and all **Admin** pages (Dashboard, Users, Vendors, Vendor-Submissions, Reviews, Tags, Events, Collections, Reports, Reputation).

## 8. Favicon & metadata

- `src/app/icon.png` (256²) and `src/app/apple-icon.png` (180²) generated from `favicon.png` (downscaled — a 1.2 MB favicon is too heavy; **this derivation is the only file duplication done**, justified for framework/perf).
- `metadata`: title `Jaeiro / جایی‌رو — کشف تجربه‌های غذایی تهران` (+ template), `applicationName`, `icons`, and `openGraph` (siteName + `images: /brand/logo.png`). `viewport.themeColor` stays `#F2620E`.
- Verified live: home `<head>` contains `<link rel="icon" href="/icon.png">`.

## 9. Assumptions made

- The square image is the brand **mark**; the wordmark is rendered as Persian text next to it (no text-lockup asset exists).
- The mark's baked cream background is intentional, so it's framed in a rounded tile (`rounded-2xl` + subtle ring) so it reads as an app icon on any surface.
- "Avoid excessive orange": orange is reserved for primary CTAs, active nav/filters, brand highlights; content surfaces stay white/warm-cream with `#1F1F1F` text.

## 10. Missing / not provided

- No SVG logo, no horizontal lockup, no separate 1200×630 OG banner → left a `TODO(brand)` in `layout.tsx` for a future OG image. No new assets were invented.

## 11. Replacing PNG logos with SVG later

Drop `logo.svg` / `logo-mark.svg` into `public/brand/`, then edit **only** `src/components/brand/Logo.tsx`:
- point `MARK_SRC` at the SVG (or `import` it),
- if a true horizontal lockup SVG exists, render it directly in `<Logo>` and drop the text wordmark + tile framing.
Everything else (header/footer/admin/login/empty states) consumes `<Logo>`/`<LogoMark>`, so no other file changes are needed. Also replace `src/app/icon.png`/`apple-icon.png` with crisper exports if desired.

## 12. Manual QA checklist

- [ ] Header shows mark + «جایی‌رو»; wordmark hides on mobile, mark stays.
- [ ] Browser tab shows the Jaeiro favicon; title reads `Jaeiro / جایی‌رو …`.
- [ ] Home hero shows the mark + warm gradient; CTAs are orange.
- [ ] Login & onboarding show the centered mark.
- [ ] Chatbot "coming soon" shows the mark with the 🤖 accent.
- [ ] Footer shows the logo on a warm surface.
- [ ] Admin sidebar (desktop) + mobile topbar show the mark; admin stays clean/functional.
- [ ] Cards have the 24px radius + warm border; inputs 16px; buttons 14px.
- [ ] Logo never stretched/distorted (square aspect preserved everywhere).
- [ ] RTL + Persian intact; text contrast (`#1F1F1F` on `#FFF5EC`) is comfortable.
- [ ] Empty states can show the brand mark (`<EmptyState brandMark />`).
