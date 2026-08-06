# Jaeiro / جایی‌رو — Project Status Audit

**Date:** 2026-08-06
**Auditor role:** CTO / CPO / Senior Product Engineer / Senior Product Designer
**Method:** full read of `docs/00`–`docs/12`, `README.md`, `IMPLEMENTATION_PLAN.md`, `IMPLEMENTATION_NOTES.md`, `BRAND_IMPLEMENTATION_NOTES.md`, and a file-by-file inspection of `prisma/`, `src/`, `public/`, and all config.
**Verification performed:** `npx tsc --noEmit` → **clean, 0 errors**. Runtime not exercised (Docker daemon is not running on this machine, so Postgres is down).

---

## 🟢 Status update — stabilization pass completed 2026-08-07

The audit below was written **before** the Tier 0 + Tier 1 pass. Everything struck through has since been delivered, committed, and pushed to `git@github.com:AminKhorasani/jaeiro.git` (`main`). The original findings are kept for traceability.

### Resolved

| Original finding | Severity | Outcome |
|---|---|---|
| **No version control** | 🔴 Critical | ✅ Repo initialized, complete `.gitignore`, 11 commits pushed to GitHub. |
| **No DB migrations** | 🔴 Critical | ✅ Baselined `prisma migrate` history; `setup` uses `migrate deploy`. [`MIGRATION_NOTES.md`](./MIGRATION_NOTES.md). |
| **Auth defaults fail open** | 🔴 Critical | ✅ `AUTH_SECRET` required/validated in production; OTP mock **hard-disabled** there; `SMS_PROVIDER=mock` rejected. |
| **OTP stored in plaintext** | 🔴 Critical | ✅ Keyed HMAC-SHA256, CSPRNG codes, constant-time compare, code burned at max attempts, mock bypass removed. |
| **No real SMS provider** | 🔴 Blocker | ✅ Kavenegar implementation behind a `SmsProvider` seam. *Still needs a live account + approved template.* |
| **Google map tiles** | 🟠 High | ✅ Removed; default is OpenStreetMap, with three keyless Carto alternatives. |
| **Font via foreign CDN** | 🟠 High | ✅ Vazirmatn self-hosted (111 KB variable file) + preload. |
| **Foreign placeholder images + `hostname: "**"`** | 🟠 High | ✅ Local brand SVG placeholders; dead wildcard removed. |
| **Duplicate reviews farm reputation** | 🟠 High | ✅ One active review per (user, vendor), enforced in service **and** a partial unique index. |
| **No rate limits on writes** | 🟠 Medium | ✅ Reviews, reports, votes, chatbot prompts all limited; OTP limits extended (per-day, per-IP). |
| **No search / no `/vendors` browse page** | 🔴 High | ✅ Full browse page with search, facets, sort, pagination + header search. |
| **No profile edit UI** | 🟠 Medium | ✅ `/profile/edit`; `bio` is now reachable for the first time. |
| **No review edit** | 🟠 Medium | ✅ Author-only edit; meaningful changes re-enter moderation and revoke the +10. |
| **Docs contradict code** | — | ✅ `docs/00`, `06`, `08`, `12` amended with ratified deviations. |
| *(found during the pass)* **Flag/delete left reputation intact** | 🟠 High | ✅ Fixed — any exit from `approved` now revokes correctly. |

### Still open

| Item | Severity | Note |
|---|---|---|
| **Zero automated tests; ESLint not installed** | 🟠 High | Check suite is `tsc --noEmit` + `prisma validate`. Top remaining hygiene gap. |
| No session revocation / refresh tokens (D-12) | 🟠 Medium | A ban does not invalidate an outstanding 7-day session cookie. |
| No CI, Dockerfile, health check, error tracking, security headers | 🟡 Medium | Nothing runs the checks automatically yet. |
| `force-dynamic` everywhere; no sitemap/ISR | 🟡 Medium | SEO is a stated requirement. |
| Thin content (23 vendors vs 150–200 target) | 🟡 Medium | Product/ops task; the real gate on launch date. |
| No image upload; no a11y pass; no admin SLA/bulk/audit-viewer | 🟡 Low-Med | Unchanged from the original audit. |

---

> **Headline:** this is *not* an empty repo or a prototype. It is a coherent, largely feature-complete MVP — 144 source files, ~11k lines of TypeScript, 28 DB tables, 22 user-facing routes, 10 admin modules, 33 API routes — built directly from the docs. The remaining work is **hardening, a few real MVP gaps (search/browse, review edit, moderation depth), and productionization** — not rebuilding.

---

## 1. Product status

### 1.1 What exists (MVP scope, implemented end-to-end)

| MVP capability | Status | Where |
|---|---|---|
| OTP registration/login (phone) | ✅ Working (mock SMS provider) | [login/](src/app/login/), [api/v1/auth/](src/app/api/v1/auth/), [lib/otp.ts](src/lib/otp.ts) |
| Onboarding + interest selection | ✅ Working | [onboarding/](src/app/onboarding/), [api/v1/onboarding/](src/app/api/v1/onboarding/route.ts) |
| User profile (own) | ✅ Working — reviews, saved, want-to-go, visited, submissions, badges | [profile/](src/app/profile/page.tsx) |
| Public user profile | ✅ Working | [users/[id]/](src/app/users/[id]/page.tsx) |
| Vendor page | ✅ Working — info, hero, tags, menu, reviews, events, collections, actions, report, share | [vendors/[slug]/](src/app/vendors/[slug]/page.tsx) (360 lines, the richest page) |
| Map discovery | ✅ Working — real Leaflet, markers, popup cards, filters, freehand "lasso" area filter, fullscreen, style switcher | [components/map/](src/components/map/), [app/map/](src/app/map/) |
| Community reviews (structured, 5-step) | ✅ Working | [vendors/[slug]/review/](src/app/vendors/[slug]/review/) |
| Review voting (helpful / not helpful) | ✅ Working, toggleable, no self-vote, approved-only | [api/v1/reviews/[id]/votes/](src/app/api/v1/reviews/[id]/votes/route.ts) |
| Save vendor / want-to-go / visited | ✅ Working | [api/v1/vendors/[id]/save](src/app/api/v1/vendors/[id]/save/route.ts), [.../actions](src/app/api/v1/vendors/[id]/actions/route.ts) |
| Events (list, detail, interested/going/went) | ✅ Working | [events/](src/app/events/) |
| Collections (list, detail, save) | ✅ Working | [collections/](src/app/collections/) |
| Add a missing vendor | ✅ Working, rate-limited (10/24h) | [add-vendor/](src/app/add-vendor/) |
| Reputation (score, rank, ledger, badges) | ✅ Working, event-sourced + recalculable | [lib/reputation.ts](src/lib/reputation.ts) |
| Leaderboard (all-time + weekly) | ✅ Working | [leaderboard/](src/app/leaderboard/) |
| Reporting content | ✅ Working | [api/v1/reports/](src/app/api/v1/reports/route.ts), [ReportButton](src/components/actions/ReportButton.tsx) |
| Chatbot — Coming Soon + prompt capture | ✅ Working, with rule-based intent detection stored for future training | [chatbot/](src/app/chatbot/), [server/chatbot.ts](src/server/chatbot.ts) |
| Admin moderation (reviews, submissions, reports) | ✅ Working with real side effects + audit log | [admin/](src/app/admin/) |
| Admin CRUD (vendors, tags, events, collections, users, reputation) | ✅ Working | [admin/](src/app/admin/) |
| Analytics event capture | ✅ Working (DB sink, PII-scrubbed) | [lib/analytics.ts](src/lib/analytics.ts) |
| Brand system applied | ✅ Working — tokens from `brand-colors.json`, logo lockup, favicons | [tailwind.config.ts](tailwind.config.ts), [components/brand/Logo.tsx](src/components/brand/Logo.tsx) |

### 1.2 What is missing (real MVP gaps)

| Gap | Impact | Notes |
|---|---|---|
| **No search anywhere in the product** | 🔴 High | `q` filter exists in [server/queries.ts](src/server/queries.ts#L44) and the `/api/v1/vendors` endpoint, but **no search input exists in any user-facing page** — only inside admin. Docs 02/03/07 all assume search. |
| **No `/vendors` browse/list page** | 🔴 High | The only ways to reach a vendor are home feed, map, or a collection. There is no "all restaurants, filtered, paginated" page. Wireframes (`docs/03`) specify one. |
| **No profile edit page** | 🟠 Medium | `PATCH /api/v1/users/me` exists and works; there is no UI calling it. A user can never change their name/interests/bio after onboarding. |
| **No review edit / delete** | 🟠 Medium | `POST` only. `docs/12 Q-2` (a launch blocker per the doc) recommends one review per (user, vendor) with "edit instead" — **neither the uniqueness rule nor the edit path is implemented**. A user can post unlimited duplicate reviews on the same vendor and farm +10 reputation each after approval. |
| **No image upload** | 🟠 Medium | Admin pastes URLs; seed uses `picsum.photos`. Consistent with `docs/12 Q-4` option (a), so acceptable for MVP but means real launch content must be URL-hosted somewhere first. |
| **No saved-collections view** | 🟡 Low | You can save a collection; the profile does not list saved collections (only saved vendors). |
| **No pagination on public lists** | 🟡 Low | Vendor reviews, events, collections all render everything. Fine at seed scale, breaks at ~1000 rows. |
| **No notifications** | ⚪ Out of scope | Correctly deferred per `docs/00 §6`. |

### 1.3 What is incomplete / thin

- **Moderation queue UX** — approve/reject works, but there is no SLA surfacing, no bulk actions, no queue-age indicator (`docs/10 D-16` defines SLAs of 24h/48h/12h that nothing measures).
- **Analytics** — events are written to a local table; nothing reads them. No dashboard, no funnel view, no PostHog (`docs/09` assumes PostHog).
- **Weekly leaderboard** — computed on the fly from the ledger; no scheduled rank recompute job (`recomputeRanks()` exists but is only invoked on demand).
- **Badges** — evaluated inline after reputation events; the tag/type-scoped badges (`burger_expert`, `cafe_hopper`, `event_goer`) depend on `condition_type` string parsing that should be verified against real data.
- **Seed data volume** — 28 vendors, 26 tags, 6 collections, 9 events, 8 badges, ~8 users. Good for a demo; `docs/11` calls for **150–200 vendors** before launch.

---

## 2. Technical status

### 2.1 Frontend — 🟢 Good

- **Next.js 15.1.3 (App Router, RSC) + React 19 + TypeScript.** Pages are server components; interactivity is isolated into small `"use client"` islands (`components/actions/*`).
- **Styling:** Tailwind 3.4 with a hand-built token layer in [tailwind.config.ts](tailwind.config.ts) derived from `public/brand/brand-colors.json`. Component classes (`.card`, `.input-base`, `.chip`, `.container-app`) live in [globals.css](src/app/globals.css). No CSS-in-JS, no component-library dependency.
- **RTL:** correct and consistent — `<html lang="fa" dir="rtl">`, logical properties (`ms-`/`me-`/`start-`/`end-`) used throughout, Persian digits via [lib/format.ts](src/lib/format.ts).
- **Responsive:** mobile-first; bottom nav on mobile, header nav on desktop; horizontal scroll rails for card sets; the map page is split-pane on desktop and stacked on mobile.
- **Design system:** primitives exist and are actually used — `Button`, `Tag/StatusPill`, `Rating`, `Modal`, `Tabs`, `Toast`, `Avatar`, `form`, `states` (Empty/Spinner/BrandLoading). **No duplicated component implementations found.** Styling is consistent; I found no hardcoded brand hex values in page code outside the map pin (intentional, Leaflet needs inline styles).
- **Font:** Vazirmatn loaded from a **jsDelivr CDN** at the top of `globals.css`. This is a real production risk in Iran (see §5).

**Weaknesses:** no `loading.tsx`/`error.tsx`/`not-found.tsx` route-level boundaries anywhere; almost every page is `dynamic = "force-dynamic"` (no ISR/caching, so SEO pages re-query on every hit); no skeleton states; no `sitemap.ts` / `robots.ts` despite SEO being a stated core requirement.

### 2.2 Backend — 🟢 Good (with a documented architecture deviation)

- **Deviation from docs:** `docs/06` specifies **NestJS as a separate service**; the implementation is **Next.js Route Handlers under `/api/v1`**. This was a deliberate, documented decision ([IMPLEMENTATION_NOTES.md §1](IMPLEMENTATION_NOTES.md)) and the docs themselves allow it as an "acceptable MVP option."
  **My assessment as CTO: keep it.** The layering (`lib/` infra → `server/` domain → `app/api/v1` transport) is clean, extraction later is mechanical, and a second service would add deploy cost with no MVP benefit.
- **API shape:** matches the canon — `/api/v1/<plural-kebab>`, snake_case payloads, standard envelope `{ok:true,data,meta}` / `{ok:false,error:{code,message,details}}` ([lib/api.ts](src/lib/api.ts)).
- **Validation:** Zod on every write, schemas shared client/server ([lib/validation.ts](src/lib/validation.ts)).
- **Error handling:** single `handle()` wrapper translating `ApiError`/`ZodError`; Persian user-facing messages.
- **Auth:** `jose`-signed JWT in an httpOnly, SameSite=Lax, secure-in-prod cookie. `requireUser` / `requireAdmin` / `requireSuperAdmin` guards ([lib/auth.ts](src/lib/auth.ts)).
- **Authorization:** admin pages guarded at the layout level (redirect); admin APIs guarded per-route (401/403). Verified on all 15 admin routes.

**Weaknesses:** no refresh-token table (`docs/12 D-12` calls for one — session is a single long-lived 168h JWT, **not revocable on ban/logout-everywhere**); no rate limiting on review/report/vote/chatbot creation (only OTP and vendor submissions); no request logging or observability.

### 2.3 Database — 🟢 Strong

- **Prisma 6 + PostgreSQL 16**, 28 models, native Postgres enums matching the canon exactly, UUID v7 PKs, soft delete on the right tables, denormalized counters, comprehensive `@@index`/`@@unique` coverage (verified against `docs/05`).
- **Deviations from `docs/05`, all documented and defensible:**
  | Doc | Implementation | Verdict |
  |---|---|---|
  | PostGIS `geography(Point,4326)` | `Decimal(10,7)` lat/lng | ✅ Right call for MVP; migration is additive |
  | `TEXT + CHECK` enums (D-14) | native Postgres enums | ⚠️ Contradicts the canon; type-safety gain vs. migration cost on new enum values. Recommend ratifying the change in `docs/00` |
  | `tsvector` + GIN FTS | `ILIKE`/`contains` | ⚠️ Needed once search UI ships (§3) |
  | `pgvector` embedding column | omitted | ✅ Correct — doc says Phase 2 |
- **Migrations:** ⚠️ **There is no `prisma/migrations/` directory.** The workflow is `prisma db push` + seed. There is no migration history, so there is no safe path to evolve a production database. **This is a launch blocker.**
- **Seed:** 584 lines, realistic Tehran data, includes pending/approved reviews, votes, submissions, reports, ledger rows, badges — good enough to exercise every flow.

### 2.4 Admin panel — 🟢 Good

All 10 modules from `docs/08` exist and mutate real data: dashboard (stat cards), users (+ detail, status actions), vendors (+ create/edit), vendor-submissions (approve → **creates a real Vendor** + grants +25), reviews (approve → +10 + recomputes vendor `avg_rating`/`reviews_count`), tags, events, collections, reports (valid → +5), reputation (manual adjust, per-user and global recalc). Every admin write calls `audit()` → `admin_audit_logs` with before/after JSON.

**Deviation:** `docs/00 §5` specifies a **separate Next.js app on `admin.jairo.app`**. It is implemented as a `/admin` route group in the same app. **My assessment: keep it for MVP** (one deploy, shared types, RBAC is enforced server-side anyway), but it should be a conscious, recorded decision.

**Missing vs `docs/08`:** no moderation SLA/queue-age display, no bulk actions, no admin-facing analytics views, no audit-log browser UI (the table is written but never read in the UI).

### 2.5 Authentication — 🟡 Works, not production-ready

| Item | Status |
|---|---|
| Phone normalization (fa digits, 09/+98/98/9 forms) | ✅ Solid |
| OTP rate limits (5/phone/hour, 60s resend, 5 attempts, 120s TTL) | ✅ Implemented |
| OTP audit trail (`otp_requests`) | ✅ |
| **Real SMS provider (Kavenegar)** | ❌ **Missing — mock only.** Single largest launch blocker. |
| **OTP stored in plaintext** | 🔴 `docs/10 D-17` requires hash-only storage |
| **`AUTH_SECRET` has an insecure default fallback** | 🔴 [lib/env.ts](src/lib/env.ts#L3) silently boots with `"dev-only-change-me-please…"` if unset — a production deploy that forgets the env var gets forgeable sessions with no warning |
| Session revocation / refresh tokens | ❌ Missing (D-12) |
| Dev code `123456` accepted whenever `OTP_MOCK_ENABLED !== "false"` | 🔴 Defaults to **true**; a prod deploy missing that var accepts `123456` for **every phone number** |

### 2.6 Map — 🟢 Better than the notes claim, but ⚠️ **conflicts with your stated decision**

`IMPLEMENTATION_NOTES.md §7` is **out of date**: it describes a bounding-box canvas placeholder. The actual implementation is **real React Leaflet 5 + Leaflet 1.9** with markers, popups, `fitBounds`, a pointer-event freehand lasso polygon filter with client-side point-in-polygon, fullscreen, and a persisted base-style switcher. Provider config is correctly isolated in one file ([components/map/provider.ts](src/components/map/provider.ts)) — the abstraction you asked for genuinely exists.

**However:** the default base style is `google-roadmap`, hitting `https://mt{0-3}.google.com/vt/…`. Four of the seven styles are Google. This directly contradicts your directive **"no Google Maps."** It is also an unlicensed use of an undocumented Google endpoint (ToS risk) and is subject to network filtering in Iran. Directions correctly open an external Google Maps URL (no routing API) — that part is fine and matches your directive.

**Fix is one line:** change `DEFAULT_STYLE_ID` to `"osm"` and drop or gate the Google entries. Nothing else changes.

### 2.7 Deployment — 🔴 Not started

- **No git repository.** `git log` returns nothing; there is no `.git`. **There is no version control on this project at all.** Every file is one `rm -rf` from gone, there is no history, no branches, no review, no rollback. **This is the single highest-severity issue in the audit.**
- No `Dockerfile`, no CI, no deployment config. `docker-compose.yml` is local-dev Postgres + Redis only.
- No `prisma/migrations/` (see §2.3).
- `.env` exists on disk with a dev secret; `.gitignore` correctly excludes it (once a repo exists).
- No health-check endpoint, no error tracking (Sentry or equivalent), no structured logging.
- No tests of any kind — no Vitest, no Playwright, no test script in `package.json`. `IMPLEMENTATION_NOTES.md §10` acknowledges this.
- `next.config.mjs` sets `eslint.ignoreDuringBuilds: true` and `images.unoptimized: true` with `remotePatterns: hostname: "**"` (accepts images from any host).

---

## 3. Documentation alignment

| Doc | Area | Verdict |
|---|---|---|
| `00` Shared conventions | Entity names, enums, API shape, business rules | ✅ **Implemented correctly.** All 17 enums match value-for-value. Naming, routes, envelope all conform. |
| `00 §4` Reputation formula | 10/3/−1/25/5, `max(0,·)`, ledger, recalc | ✅ **Implemented correctly.** Verified in [lib/reputation.ts](src/lib/reputation.ts). |
| `00 §4` Badges (8, with conditions) | ✅ Implemented (seeded + evaluated). Tag-scoped conditions unverified against real data. |
| `00 §4` Moderation-first | ✅ **Implemented correctly** and enforced on both reads and writes. |
| `00 §4` Voting rules | ✅ Correct — login-gated, no self-vote, unique, toggleable, approved-only. |
| `01` PRD | MVP feature set | 🟡 **Partially** — everything present except search, vendor browse, profile edit. |
| `02` User flows | Login gating, state machines | ✅ Mostly correct. ⚠️ Review edit flow (`Q-2`) missing. |
| `03` Wireframes (22 pages) | 🟡 **Partially** — ~20/22 built. Missing: search/browse page. Existing pages match wireframe structure well. |
| `04` Design system | Tokens, typography, RTL, a11y | 🟡 **Partially** — tokens/RTL/typography ✅. **Accessibility is the weak spot:** no focus-visible styling audit, emoji used as sole icon semantics, no skip-link, contrast unverified. |
| `05` DB schema | 🟢 **Implemented correctly** with 4 documented deviations (§2.3). ❌ **No migrations.** |
| `06` Backend architecture | ⚠️ **Inconsistent by design** — Next.js instead of NestJS, documented and (my recommendation) ratified. Endpoint list ✅ covered. Jobs/BullMQ ❌ missing. |
| `07` Frontend architecture | 🟡 Next.js/RSC/TanStack Query/RHF+Zod ✅. **Zustand specified but not installed** (not needed — no client state store was required). SEO/ISR ❌ (`force-dynamic` everywhere, no sitemap). |
| `08` Admin panel | 🟡 **Partially** — all 10 modules ✅; SLA display, bulk actions, audit-log viewer ❌. Separate app ⚠️ merged into main app. |
| `09` Analytics | 🟡 **Partially** — event dictionary ✅ captured; PostHog ❌; dashboards/funnels ❌. |
| `10` Security/privacy | 🟡 **Partially** — phone never exposed ✅, RBAC ✅, audit ✅, soft delete ✅, moderation ✅. ❌ OTP hashing, ❌ refresh-token revocation, ❌ security headers/CSP, ❌ broad rate limiting. |
| `11` Roadmap | 🟡 Phase-1 build ~done; **launch checklist items (content seeding to 150–200 vendors, real SMS, deploy) not started.** |
| `12` Open questions | ⚠️ **Q-2 (one review per vendor) is marked a launch blocker and is unresolved in code.** Q-4 resolved as recommended (hero image only). |

---

## 4. Contradictions between code and docs — and what I recommend

Per your instruction, I default to keeping working implementations and flag the difference.

| # | Contradiction | Recommendation |
|---|---|---|
| 1 | Docs: NestJS separate backend. Code: Next.js route handlers. | **Keep code.** Amend `docs/00 §5` + `docs/06` to record the ratified decision. |
| 2 | Docs: separate admin app on a subdomain. Code: `/admin` in the same app. | **Keep code** for MVP. Record in `docs/08`. Revisit if admin ever needs a different security boundary. |
| 3 | Docs (D-14): enums as `TEXT + CHECK`. Code: native Postgres enums. | **Keep code** — type safety is worth more than cheap enum additions at this stage. Amend `docs/00 §3`. |
| 4 | Docs: PostGIS. Code: lat/lng decimals. | **Keep code.** Add PostGIS when radius search actually ships. |
| 5 | Docs: Neshan map. Your directive: OSM/Leaflet, no Google. Code: Leaflet with **Google tiles by default**. | **Change code** — flip default to OSM/Carto, remove Google tile styles. Provider abstraction already supports Neshan later. |
| 6 | Docs (Q-2, launch blocker): one review per (user, vendor). Code: unlimited. | **Change code** — needs a product decision first (§7 Q1). |
| 7 | `IMPLEMENTATION_NOTES.md §7` describes a placeholder map that no longer exists. | **Update the note** — it misrepresents a shipped feature. |
| 8 | Docs (D-17): OTP hash-only. Code: plaintext. | **Change code** before launch. |
| 9 | Docs `07`: Zustand for client state. Code: none. | **Keep code** — the dependency isn't earning its place. Amend `docs/07`. |

---

## 5. Technical risks (ranked)

| # | Risk | Severity | Why |
|---|---|---|---|
| 1 | **No version control** | 🔴 Critical | ~11k lines of work with no history, no backup, no rollback, no collaboration path. |
| 2 | **No DB migrations** | 🔴 Critical | `db push` cannot safely evolve a production database. Once real user data exists, every schema change is a manual risk. |
| 3 | **Insecure auth defaults** | 🔴 Critical | `AUTH_SECRET` and `OTP_MOCK_ENABLED` both fail *open*. A prod deploy missing env vars accepts `123456` for any phone and issues forgeable sessions, silently. |
| 4 | **No real SMS provider** | 🔴 Blocker | Nobody outside the dev machine can sign up. |
| 5 | **Google tile endpoint** | 🟠 High | Contradicts your directive; ToS-grey; filtered in Iran. |
| 6 | **Font via foreign CDN** | 🟠 High | jsDelivr is unreliable/blocked in Iran → the entire product falls back to Tahoma for real users. Self-host Vazirmatn. |
| 7 | **Placeholder images (`picsum.photos`)** + `hostname: "**"` | 🟠 High | Foreign host, will not load for target users; the wildcard remote pattern is an SSRF/abuse surface. |
| 8 | **Zero automated tests** | 🟠 High | Reputation, moderation, and vote logic are exactly the code where silent regressions cost real user trust. |
| 9 | **Duplicate reviews farm reputation** | 🟠 High | Unlimited reviews per vendor × +10 each = trivially gamed leaderboard. |
| 10 | **No session revocation** | 🟠 Medium | Banning a user does not invalidate their 7-day token. |
| 11 | **No rate limits on reviews/reports/votes/chatbot** | 🟠 Medium | Spam surface on every write path except OTP and submissions. |
| 12 | **`force-dynamic` everywhere, no caching/ISR/sitemap** | 🟡 Medium | SEO is a stated core requirement; currently every vendor page is an uncached DB round-trip and search engines get no sitemap. |
| 13 | **No error tracking / logging / health check** | 🟡 Medium | Production incidents would be invisible. |
| 14 | **Thin content (28 vendors)** | 🟡 Medium | `docs/11` requires 150–200 before launch. Cold-start kills community products. |
| 15 | **No a11y pass** | 🟡 Low-Med | Emoji-as-icon, unaudited focus/contrast. |

---

## 6. Recommended next steps (prioritized)

### Tier 0 — Blockers (do first, roughly in this order)
1. **`git init`**, `.gitignore` verified, initial commit, push to a remote. *(Nothing else should happen before this.)*
2. **Baseline Prisma migration** — convert `db push` into `prisma/migrations/0000_init`, adopt `migrate deploy` for prod.
3. **Fail-closed env handling** — `AUTH_SECRET` must throw in production if unset; `OTP_MOCK_ENABLED` must default to `false` and be impossible to leave on in prod.
4. **Real SMS provider** (Kavenegar) behind the existing `lib/otp.ts` seam, + **hash OTP codes** at rest.
5. **Flip the map default to OpenStreetMap / Carto and remove the Google tile styles** — per your directive.

### Tier 1 — MVP gaps
6. **Search + `/vendors` browse page** — the biggest product hole. Header search box → results page with filters/sort/pagination, reusing `getVendors()` (which already supports all of it).
7. **Review edit** + resolve Q-2 (one-per-vendor vs. multiple) — closes the reputation-gaming hole.
8. **Profile edit page** — the API already exists; this is UI-only.
9. **Self-host Vazirmatn + replace placeholder images** with locally-hosted or domestic-CDN assets; tighten `remotePatterns`.
10. **Rate limits** on review, report, vote, and chatbot-prompt creation.
11. **Content seeding to 150–200 Tehran vendors** (per `docs/11`) — this is a product/ops task, not just code.

### Tier 2 — Polish & production hardening
12. Route-level `loading.tsx` / `error.tsx` / `not-found.tsx`; skeleton states.
13. `sitemap.ts`, `robots.ts`, and selective ISR on vendor/collection/event pages (drop `force-dynamic` where it isn't needed).
14. Test suite: Vitest for reputation/moderation/vote/OTP invariants; Playwright for the signup → review → moderation → reputation happy path.
15. Security headers / CSP; health-check endpoint; structured logging + Sentry.
16. Admin: moderation SLA indicators, bulk actions, audit-log viewer.
17. Accessibility pass (focus-visible, contrast, aria labels for emoji icons, skip-link).
18. Refresh tokens / session revocation (D-12).
19. Saved-collections in profile; pagination on public lists.
20. `Dockerfile` + CI (typecheck/lint/test on push) + deploy target.

### Tier 3 — Future
21. Persian FTS (`tsvector` + GIN) once search traffic justifies it; PostGIS for radius search.
22. BullMQ jobs: nightly counter reconciliation, weekly rank recompute, badge evaluation.
23. Image upload (ArvanCloud presigned) + image moderation.
24. PostHog (or read the existing `analytics_events` into an internal dashboard).
25. Neshan/Map.ir migration (the provider seam is ready).
26. **Phase 2 chatbot** on the accumulated community data — `chatbot_prompts` with `detected_intent` are already being collected, which is exactly right.

---

## 7. Questions that require a product decision

1. **Q-2 (docs marks this a launch blocker):** one review per (user, vendor) with an edit path, or multiple reviews per vendor (one per visit/occasion)? This changes the data model, the reputation formula's integrity, and the review UI. *My recommendation: one active review per vendor + edit, matching the CPO recommendation in `docs/12`; multiple-experiences is a strong Phase-2 feature once we see behavior.*
2. **Map tiles:** confirm OpenStreetMap (or Carto Light, which matches the warm brand better) as the MVP default, and confirm removing the Google styles entirely rather than keeping them as an opt-in.
3. **Launch content plan:** who sources the 150–200 vendors, and from where? This is the true gate on launch date, not code.
4. **Deployment target:** ArvanCloud (per docs) or something else? This determines the Dockerfile, the Postgres host, and the image/CDN story.
5. **Is a public web *search* in scope for MVP**, or is discovery intentionally map-and-collection-first? I have assumed search is in scope (docs say so), but this is a genuine product call.
6. **Ratify the architecture deviations** (Next.js instead of NestJS; `/admin` in-app instead of a subdomain; native enums instead of TEXT+CHECK) so `docs/00` stops contradicting the code.
7. **Phone-number handling at launch:** confirm the OTP provider (Kavenegar vs SMS.ir) and who owns the account/budget.

---

*No code was changed in the production of this audit. Awaiting direction before implementation.*
