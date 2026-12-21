# Jaeiro MVP — Implementation Notes

Architectural decisions, deviations from `docs/`, and rationale. Read alongside `IMPLEMENTATION_PLAN.md`.

## 1. Architecture choice — Next.js full-stack (not NestJS)

`docs/06-backend-architecture.md` specifies NestJS as preferred. The prompt explicitly allows the "Acceptable MVP option": a Next.js full-stack app. I chose **Next.js 15 App Router + Route Handlers + Prisma**, because:

- One app, one deploy, one type system → fastest path to a coherent working MVP.
- Shared Zod schemas + TypeScript types across client and server (no duplicate DTOs).
- SSR/SSG for SEO on vendor/collection/event pages (a core requirement) comes for free.

The internal structure still mirrors clean layering so a later NestJS extraction is mechanical:
- `src/lib/*` — infrastructure (prisma, session, auth, rbac, otp, reputation, analytics, audit, validation, api-envelope).
- `src/server/*` — domain read-layer (`queries.ts`) + domain services (`profile.ts`). Reputation logic in `src/lib/reputation.ts`.
- `src/app/api/v1/*` — transport (thin route handlers calling lib/server).
- `src/components/*` — `ui/` primitives, `cards/`, `actions/` (client mutations), `admin/`, `map/`.

## 2. Database deviations (vs `docs/05`)

The schema implements all 25 canonical tables + `otp_requests` + `analytics_events` (28 total). Deviations, all MVP-pragmatic and documented in `prisma/schema.prisma`:

| Doc spec | MVP implementation | Why |
|---|---|---|
| `geography(Point,4326)` + PostGIS | `latitude`/`longitude` as `Decimal(10,7)` | Prisma has no native PostGIS support (needs `Unsupported()` + raw SQL for every geo query). lat/lng columns are "PostGIS-ready" — migrating to `geography` later is additive. Map area filtering is a client-side point-in-polygon test over our own pins (§7); PostGIS arrives with radius search. |
| `TEXT + CHECK` for enums | **native Prisma/Postgres enums** | Type-safety end-to-end with zero hand-written guards; values match the canon exactly. Trade-off: adding a value needs a migration (acceptable for MVP). |
| `search_vector tsvector` (generated) + GIN | omitted; search via `contains`/`ILIKE` | Tehran-scale data is small; FTS is a Phase-2 upgrade. Column can be added without data migration. |
| `embedding vector(1536)` (pgvector) | omitted (reserved in docs for Phase 2) | pgvector not installed in MVP, per the doc itself ("NULL in MVP"). Text/tags/experience_type are stored structured so embeddings can be generated later with no migration. |
| UUID v7 generated in app | `@default(uuid(7))` (Prisma 6 native) | Same effect (time-ordered, non-enumerable UUIDs), simpler. |
| Counter maintenance via job/trigger | maintained **in the service-layer transaction** + recomputed on moderation | Matches the doc's "MVP decision: no triggers; logic in the service". A reconciliation job is a Phase-2 add. |

Field naming: Prisma scalar fields are **snake_case** (match DB columns exactly, per canon) via `@@map` to plural snake_case tables; relations are named for readability.

**Migrations (added 2026-08):** the project previously used `prisma db push` with **no migration history**. It now uses `prisma migrate` with a committed history under `prisma/migrations/`, baselined from the existing schema. `npm run setup` runs `migrate deploy`. Full workflow and rules: [`MIGRATION_NOTES.md`](./MIGRATION_NOTES.md).

## 3. Auth & OTP

> Updated 2026-08 — hardened; the notes below describe the current behaviour.

- Phone + OTP. Session = **JWT in an httpOnly cookie** signed with `jose` (`src/lib/session.ts`). `requireUser`/`requireAdmin`/`requireSuperAdmin` in `src/lib/auth.ts`.
- **Codes are never stored in plaintext.** `otp_requests.code_hash` holds `HMAC-SHA256(phone:code)` keyed with `AUTH_SECRET` (`docs/10` D-17). A 6-digit code has only 10⁶ possible values, so a plain digest would be trivially reversible from a database dump; keying with the server secret means reading the database is not enough to recover or forge codes, and binding the phone number stops a hash being replayed for another number. Verification uses `timingSafeEqual`.
- Codes are generated with `crypto.randomInt`, not `Math.random`.
- **Layered rate limits:** resend window (60s), per-phone/hour (5), per-phone/day (10), per-IP/hour (20), max verification attempts (5). Reaching max attempts *burns* the code rather than just refusing it. Issuing a new code invalidates any earlier outstanding ones.
- **Environment fails closed** (`src/lib/env.ts`): in production `AUTH_SECRET` is required, must be ≥32 chars, and must not be the `.env.example` placeholder; the OTP mock provider is hard-disabled and cannot be switched on; `SMS_PROVIDER=mock` is rejected. Values are read through getters so misconfiguration fails the request that needs them rather than the module import (which keeps `next build` working without runtime secrets). `checkProductionEnv()` is available for deploy smoke tests.
- **SMS delivery goes through a provider seam** (`src/lib/sms/`): a `SmsProvider` interface with a dev-only `mock` sender and a real **Kavenegar** implementation (`verify/lookup` OTP endpoint, timeout + abort + API status checking). Credentials come from `KAVENEGAR_API_KEY` / `KAVENEGAR_OTP_TEMPLATE` and are never committed. Adding SMS.ir later is one file plus one env value.
- Delivery failure returns a 502 with a Persian message instead of a generic 500 — a user must never see a success screen for an SMS that was never sent.

## 4. Reputation engine (`src/lib/reputation.ts`)

Canonical formula, clamped at 0:
`10·approved_reviews + 3·helpful − 1·not_helpful + 25·approved_submissions + 5·valid_reports + Σ(manual_adjust)`.

- Counters are denormalized on `users`; the **formula on counters is the source of truth for the score**.
- Every domain event also appends an audit row to `reputation_ledger` (so the admin "breakdown"/recalculate works).
- `recalcUserFromSources` / `recalcAll` rebuild counters from source tables; `recomputeRanks` assigns `reputation_rank`; `evaluateBadges` awards the 8 seeded badges by `condition_type`.
- **Verified live:** approving a pending review moved the author from 54 → 64 (+10) with ledger + audit rows.

## 4b. Review integrity (added 2026-08)

- **One active review per (user, vendor)** — `docs/12` Q-2. "Active" = `pending | approved | flagged`; `rejected`/`deleted` free the slot. Enforced twice: `findActiveReview()` in the service returns a friendly 409 `REVIEW_EXISTS` with the existing review's id, and a **partial unique index** (`reviews_one_active_per_user_vendor`) makes it true under races. Prisma cannot model partial indexes — see [`MIGRATION_NOTES.md`](./MIGRATION_NOTES.md) §5 for the `migrate dev` trap.
- **Editing** — `PATCH /api/v1/reviews/[id]`, author only. A *meaningful* change (rating, text, or experience type) to an `approved` review returns it to `pending` **and revokes the +10 plus its ledger row**, so a review cannot be approved and then rewritten while keeping the reputation. Cosmetic edits (sub-ratings, tags) stay approved. `/vendors/[slug]/review` doubles as the edit form.
- **Shared side effects** — `src/server/reviews.ts` holds `revokeApprovedReview()` and `recomputeVendorAggregates()`, used by both the edit path and admin moderation so the two cannot drift.
- **Bug fixed in the same pass:** flagging or deleting an approved review previously left the +10 in place and kept it counting toward the vendor's `avg_rating`; and the `delete` action silently behaved like `flag`. Both corrected.

## 4c. Rate limiting (added 2026-08)

`src/lib/rate-limit.ts` — rolling windows enforced by counting rows in the table being written to. Exact, restart-safe, no Redis, one indexed `COUNT` per call. Policy lives in a single `LIMITS` object: reviews 15/day, reports 20/day, votes 120/hour, chatbot prompts 30/day, plus the OTP limits in §3.

Caveat, stated plainly: anonymous chatbot prompts are scoped by a client-supplied `session_id`, which is spoofable. It stops an honest browser from looping; stopping a determined attacker needs edge rate limiting, which is a deployment concern.

## 5. Moderation-first (enforced)

- `reviews.status` and `vendor_submissions.status` default to `pending`. Public reads filter to `approved`/`active` only.
- Admin approve/reject mutates real data with side-effects: review approve → +10 + vendor `avg_rating`/`reviews_count` recompute; submission approve → **creates a real Vendor** + grants +25; valid report → +5. All admin writes call `audit()` → `admin_audit_logs` (before/after JSON).

## 6. Security (MVP level, per `docs/10`)

- Phone number is **never** in any public API response (`toPublicUser` allowlist serializer; `/users/[id]` shows public fields only).
- No self-vote (service check `review.user_id !== voter`), one vote per (review,user) (DB unique) — toggleable.
- Login-required actions gated server-side; admin routes + APIs gated by role (`/admin` redirects non-admins; admin APIs return 401/403).
- Soft delete (`deleted_at`) on users/vendors/reviews/events/collections/media; rate-limits on OTP/submission; Zod validation on every write; standard error envelope.

## 7. Map

> Corrected 2026-08: this section previously described a bounding-box canvas placeholder. That has not been the implementation for some time — the map is real Leaflet.

**Stack:** React Leaflet 5 + Leaflet 1.9, rendered client-only (`dynamic(..., { ssr: false })`) because Leaflet needs `window`.

**Implemented:** vendor markers from our own DB (brand teardrop `divIcon`, no marker image assets), popup vendor cards, auto `fitBounds` on filter change, fullscreen mode, a base-style switcher persisted to `localStorage`, and a Divar-style freehand lasso (pointer events, mouse/touch/pen) that filters pins with a client-side ray-casting point-in-polygon test.

**Tile policy (approved MVP decision):** free, **keyless** raster tiles only — OpenStreetMap. **No Google tiles**, no paid map API, no map key. The Google tile styles that previously shipped were removed in `fix(map): remove Google tiles and default to OpenStreetMap`.

> Updated 2026-12: the three **Carto styles were removed** — `basemaps.cartocdn.com` now returns an "API KEY REQUIRED" tile without a key, so they had silently broken. All four styles are now OSM tiles: the default «گرم جایی‌رو» and «شب» are the same OSM tiles re-coloured with CSS filters (`.jm-tiles-warm` / `.jm-tiles-night` in `globals.css`); «ملایم» is OSM France's HOT style. Esri basemaps were tested and work keyless, but their terms for commercial apps are unclear, so they were not adopted.

**Markers (2026-12, superseded by §8c — the standalone map page was removed):** "photo stickers" instead of pins — a tilted white-framed thumbnail of the place (`/photos/vendors/<slug>-sm.jpg`), tinted by vendor type (`TYPE_COLOR` in `lib/art.ts`), with its rating and an exact-location dot; shrinks below zoom 13. Marker HTML is built as a string, so vendor names are HTML-escaped there. Hovering a card in the `/map` list highlights its sticker and vice versa. Custom glass zoom/"near me" controls (browser Geolocation API only) and a type legend.

**Explicitly not used:** geocoding, reverse geocoding, and routing services. Vendor coordinates come only from `vendors.latitude/longitude`; "directions" is a plain external navigation URL built from lat/lng and handed to the user's device — not an API call.

**Provider abstraction:** everything tile-related lives in `src/components/map/provider.ts`. Adding Neshan/Map.ir later means appending one entry to `MAP_STYLES` (reading its key from env in the `url`); `MapView`/`LeafletMap` consume only this module's exports and need no changes.

## 8. Images & fonts

> Updated 2026-08 — both were served from foreign hosts that are unreliable on Iranian networks, i.e. for our actual users.

- Hero/cover images use `media_assets` (per schema). The seed now points at **local brand SVG placeholders** under `/public/placeholders/` (~800 bytes each, one per vendor type plus collection/event) instead of `picsum.photos`.
- **Photos (2026-12):** seeded vendors, events and collections, the home hero slider and the occasion tiles use **self-hosted Unsplash photos** under `/public/photos/` (~7.7 MB, progressive JPEG; vendor photos also have a 240px `-sm.jpg` for map markers). They are **representative mood images, not photos of the actual venues** — replace them with real venue photos before launch. Sources: `public/photos/CREDITS.md`. `prisma/seed.ts` uses a photo when `public/photos/<folder>/<slug>.jpg` exists; `npm run db:photos` (`prisma/apply-photos.ts`) points an existing database at them without wiping it, and never overwrites a non-placeholder image.
- `images.unoptimized` is still set, so no image optimization pipeline or remote-domain allowlist is used. The previous `remotePatterns: [{ hostname: "**" }]` was dead config under that setting **and** would have become an open image proxy the moment optimization was enabled — removed. Reinstate it as an explicit allowlist if optimization is ever turned on.
- **Vazirmatn is self-hosted**: one 111 KB variable file (weights 100–900) at `/public/fonts/vazirmatn-variable.woff2`, declared with `@font-face` + `font-display: swap` and preloaded from `layout.tsx`. This replaced a jsDelivr `@import` that would silently drop the whole UI to Tahoma whenever the CDN was unreachable. License: SIL OFL 1.1.

## 8b. Discovery (added 2026-08)

`/vendors` is the browse surface: free-text search (name, description, neighborhood, address, tag names via `ILIKE`), facet filters (type, tag, neighborhood, active event), four sort orders, and pagination at 24/page. All state lives in the URL, so results are shareable and back-button friendly, and filtering happens server-side. Facets come from `getFilterFacets()` — real data, not a hardcoded list. The header carries a search box (desktop) and a search link (mobile).

## 8c. Home map hero — the only map (2026-12)

The map lives **only** in the home hero (`app/_home/MapHero.tsx` overlay + `HeroMap.tsx` Leaflet). `/map` redirects to `/#map` (keeping `?tag=`), and nav links point at `/#map`. The former `/map` page, `MapView` and `LeafletMap` were removed. Everything on the map works in place; only the place card's explicit links (full vendor page, external directions) leave the page.

- **Look:** espresso-dark OSM tiles (`.jm-tiles-night`); each place is one marker with two states — an ember dot and the **pizza slice cut out of the «ج» logo**. Category changes toggle `is-lit` / `is-dim` / `is-selected` classes on existing markers (never rebuild them), so places light up and go dark with CSS transitions.
- **Dock:** switches between «حال‌وهوا» (شاهکار = rating ≥ 4.5، دونفره، دورهمی، اقتصادی، فوتبال، مافیا + کار، فضای باز، لوکس) and «غذا» (برگر، پیتزا، قهوه، ایرانی، بستنی و آبمیوه، صبحانه). Definitions in `lib/occasions.ts`.
- **Wish search:** free text parsed client-side against the same vocabulary (`parseWish` / `matchVendors`; strict, then "most tags in common"). Unparseable text goes to `/vendors?q=`. No AI, nothing stored.
- **Place card:** tapping a marker (or a result under the headline) opens a card over the map — rendered in the React overlay, not as a Leaflet popup (popups sat under the hero's gradient/dock layers). On phones the map flies so the pin lands between card and dock.
- **Fullscreen:** the same map grows from its box to the viewport with a FLIP motion (fixed positioning + transition, ~620 ms); body scroll locks; Esc exits (closing lasso → card → fullscreen in that order). Wheel zoom and touch drag are enabled only in fullscreen so the embedded map never traps page scroll.
- **Lasso «انتخاب روی نقشه»:** draws an area in place; lit = category ∩ area. «نزدیک من» uses the browser Geolocation API only.
- Opening category follows Tehran time of day, or `?tag=` from the URL.

## 8d. Light / dark theme (added 2026-12)

- **Tokens are CSS variables.** `tailwind.config.ts` maps `ink`, `brand`, `leaf`, `sky`, `canvas`, `surface`, `surface-warm`, `muted` (and the card/pop shadows) to `rgb(var(--x) / <alpha-value>)`; the values live in `globals.css` under `:root` and `html[data-theme="dark"]`. Dark inverts the warm neutrals and sinks the soft brand tints, keeps the strong brand orange, and lifts orange/green text shades for contrast. Components keep using the same classes (`bg-surface`, `text-ink-900`, …) — **use `bg-surface`, not `bg-white`, for card surfaces**.
- **Always-dark / always-light exceptions:** `night` (`#1F1812`) is a fixed colour for overlays on photos and toasts. `.theme-light-vars` pins the light values on sections designed to look the same in both themes (the photo slider); hand-off gradients out of them use `.to-page-canvas`.
- **Map hero follows the theme:** `.jh-scope` defines its own neutrals (`--hero`, `--hero-panel`, `--hero-fg` → Tailwind `bg-hero`, `bg-hero-panel`, `text-hero-fg`): cream map with white panels by day, the warm night map in dark. Tiles use `.jh-tiles` (warm vs inverted filter by `data-theme`), and pins get a light variant (brand dots with a white ring) in globals.css. Text over photos and on brand buttons stays white. Tailwind's default palette (amber/red notices) uses explicit `dark:` variants (`darkMode: ["selector", '[data-theme="dark"]']`).
- **Choosing:** `ThemeToggle` (header + admin topbar). Until the visitor chooses, the site follows the OS (and live OS changes); a choice is stored in `localStorage["jaeiro-theme"]`. `THEME_INIT_SCRIPT` (`lib/theme.ts`) runs inline in `<head>` before paint, so there is no light flash. Switching uses a View Transition circular reveal from the button; instant under reduced motion or without support.
- Changing `tailwind.config.ts` may need `rm -rf .next` and a dev-server restart — the webpack cache kept serving the old compiled colours.

## 9. Build/tooling notes (environment-specific)

- The dev machine had a flaky npm registry; the first install left a **truncated `@next/swc-darwin-arm64`** native binary and a partially-stubbed `@prisma/client`. Both were reinstalled cleanly. If you hit weird type errors like *"Property 'review' does not exist on PrismaClient"*, run: `rm -rf node_modules/.prisma node_modules/@prisma/client && npm i @prisma/client && npx prisma generate`.
- `next build` type-checking can stack-overflow on Prisma's large generated types on some setups; if so run `node --stack-size=4000 ./node_modules/typescript/lib/tsc.js --noEmit`. The committed build passes cleanly (`next build` exit 0).
- Postgres is mapped to host port **5433** (5432 was occupied on the dev machine).

## 10. Known limitations / next steps

> Refreshed 2026-08. Items resolved in the stabilization pass are struck through.

- ~~Map is a bounding-box placeholder~~ → real Leaflet with keyless OSM/Carto tiles (§7).
- ~~No real SMS provider~~ → Kavenegar implementation behind a provider seam (§3). *Still needs a live account + approved template before launch.*
- ~~OTP stored in plaintext~~ → keyed HMAC hash (§3).
- ~~Auth environment fails open~~ → required/validated in production (§3).
- ~~No migration history~~ → baselined `prisma migrate` history ([`MIGRATION_NOTES.md`](./MIGRATION_NOTES.md)).
- ~~No search / no vendor browse page~~ → `/vendors` with search, facets, sort, pagination (§8b).
- ~~No profile edit UI~~ → `/profile/edit`.
- ~~No review edit; duplicate reviews farm reputation~~ → one active review per vendor + edit flow (§4b).
- ~~Google map tiles~~ → keyless OpenStreetMap/Carto only (§7).
- ~~Font and images from foreign CDNs~~ → self-hosted font + local placeholders (§8).
- ~~No rate limits on writes~~ → reviews/reports/votes/chatbot prompts limited (§4c).
- No image **upload** UI; admin sets image URLs directly (ArvanCloud presigned-upload is the Phase-2 path per docs/06). Seed images are local SVG placeholders; real launch content still needs hosted photos.
- Search is `ILIKE`, not Persian FTS; no Redis/BullMQ background jobs (counter reconciliation, weekly rank cron) — done inline/on-demand for MVP.
- Analytics events persist to a local `analytics_events` table (no PII) and nothing reads them yet; docs prefer PostHog — swap the sink in `src/lib/analytics.ts`.
- **No automated tests.** ESLint is not installed either, so `npm run lint` is unavailable; the check suite is `tsc --noEmit` + `prisma validate`. Adding Vitest (reputation/moderation/OTP invariants) and Playwright (signup → review → moderation happy path) is the top engineering-hygiene gap.
- No session revocation / refresh tokens (`docs/12` D-12) — a ban does not invalidate an outstanding 7-day session cookie.
- No security headers/CSP, no health-check endpoint, no error tracking, no Dockerfile/CI.
- Vazirmatn is loaded from a foreign CDN (jsDelivr) in `globals.css`; unreliable on Iranian networks. Self-hosting is queued.
- Recommended next: automated test suite + CI, self-hosted font/images, PostHog or an internal analytics view, BullMQ jobs + nightly reconciliation, Persian FTS, image uploads, then the Phase-2 chatbot on the collected community data.
