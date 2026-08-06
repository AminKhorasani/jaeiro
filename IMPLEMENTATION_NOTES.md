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
| `geography(Point,4326)` + PostGIS | `latitude`/`longitude` as `Decimal(10,7)` | Prisma has no native PostGIS support (needs `Unsupported()` + raw SQL for every geo query). lat/lng columns are "PostGIS-ready" — migrating to `geography` later is additive. Map filtering uses a Tehran bounding box client-side for the MVP. |
| `TEXT + CHECK` for enums | **native Prisma/Postgres enums** | Type-safety end-to-end with zero hand-written guards; values match the canon exactly. Trade-off: adding a value needs a migration (acceptable for MVP). |
| `search_vector tsvector` (generated) + GIN | omitted; search via `contains`/`ILIKE` | Tehran-scale data is small; FTS is a Phase-2 upgrade. Column can be added without data migration. |
| `embedding vector(1536)` (pgvector) | omitted (reserved in docs for Phase 2) | pgvector not installed in MVP, per the doc itself ("NULL in MVP"). Text/tags/experience_type are stored structured so embeddings can be generated later with no migration. |
| UUID v7 generated in app | `@default(uuid(7))` (Prisma 6 native) | Same effect (time-ordered, non-enumerable UUIDs), simpler. |
| Counter maintenance via job/trigger | maintained **in the service-layer transaction** + recomputed on moderation | Matches the doc's "MVP decision: no triggers; logic in the service". A reconciliation job is a Phase-2 add. |

Field naming: Prisma scalar fields are **snake_case** (match DB columns exactly, per canon) via `@@map` to plural snake_case tables; relations are named for readability.

## 3. Auth & OTP

- Phone + OTP. **Mock provider** in dev: code is the env `OTP_DEV_CODE` (`123456`), also `console.log`-ed; `request-otp` returns it in dev only.
- OTP stored in `otp_requests` (code, attempts, expiry, ip) — gives real **rate-limiting** (per-phone/hour + resend window + max attempts) and an audit trail without requiring Redis to boot the app.
- Session = **JWT in an httpOnly cookie** signed with `jose` (`src/lib/session.ts`). `requireUser`/`requireAdmin`/`requireSuperAdmin` in `src/lib/auth.ts`.
- A real SMS provider (Kavenegar, per docs) is a drop-in replacement in `src/lib/otp.ts`.

## 4. Reputation engine (`src/lib/reputation.ts`)

Canonical formula, clamped at 0:
`10·approved_reviews + 3·helpful − 1·not_helpful + 25·approved_submissions + 5·valid_reports + Σ(manual_adjust)`.

- Counters are denormalized on `users`; the **formula on counters is the source of truth for the score**.
- Every domain event also appends an audit row to `reputation_ledger` (so the admin "breakdown"/recalculate works).
- `recalcUserFromSources` / `recalcAll` rebuild counters from source tables; `recomputeRanks` assigns `reputation_rank`; `evaluateBadges` awards the 8 seeded badges by `condition_type`.
- **Verified live:** approving a pending review moved the author from 54 → 64 (+10) with ledger + audit rows.

## 5. Moderation-first (enforced)

- `reviews.status` and `vendor_submissions.status` default to `pending`. Public reads filter to `approved`/`active` only.
- Admin approve/reject mutates real data with side-effects: review approve → +10 + vendor `avg_rating`/`reviews_count` recompute; submission approve → **creates a real Vendor** + grants +25; valid report → +5. All admin writes call `audit()` → `admin_audit_logs` (before/after JSON).

## 6. Security (MVP level, per `docs/10`)

- Phone number is **never** in any public API response (`toPublicUser` allowlist serializer; `/users/[id]` shows public fields only).
- No self-vote (service check `review.user_id !== voter`), one vote per (review,user) (DB unique) — toggleable.
- Login-required actions gated server-side; admin routes + APIs gated by role (`/admin` redirects non-admins; admin APIs return 401/403).
- Soft delete (`deleted_at`) on users/vendors/reviews/events/collections/media; rate-limits on OTP/submission; Zod validation on every write; standard error envelope.

## 7. Map

`src/components/map/MapView.tsx` projects lat/lng onto a styled Tehran bounding-box canvas with clickable pins + a vendor preview card — fully interactive, **no external map key needed**. It is "Neshan-ready": there is a `TODO(neshan)` and `NEXT_PUBLIC_NESHAN_MAP_KEY` env; swapping the canvas for the Neshan SDK keeps the same `pins`/`onSelect` contract.

## 8. Images

Hero/cover images use `media_assets` (per schema) + a placeholder image service (`picsum.photos`) in the seed. `next.config.mjs` sets `images.unoptimized` so no remote-domain config or network optimization is needed.

## 9. Build/tooling notes (environment-specific)

- The dev machine had a flaky npm registry; the first install left a **truncated `@next/swc-darwin-arm64`** native binary and a partially-stubbed `@prisma/client`. Both were reinstalled cleanly. If you hit weird type errors like *"Property 'review' does not exist on PrismaClient"*, run: `rm -rf node_modules/.prisma node_modules/@prisma/client && npm i @prisma/client && npx prisma generate`.
- `next build` type-checking can stack-overflow on Prisma's large generated types on some setups; if so run `node --stack-size=4000 ./node_modules/typescript/lib/tsc.js --noEmit`. The committed build passes cleanly (`next build` exit 0).
- Postgres is mapped to host port **5433** (5432 was occupied on the dev machine).

## 10. Known limitations / next steps

- Map is a bounding-box placeholder, not the real Neshan SDK (wired for it).
- No image **upload** UI; admin sets image URLs directly (ArvanCloud presigned-upload is the Phase-2 path per docs/06).
- Search is `ILIKE`, not Persian FTS; no Redis/BullMQ background jobs (counter reconciliation, weekly rank cron) — done inline/on-demand for MVP.
- Analytics events persist to a local `analytics_events` table (no PII); docs prefer PostHog — swap the sink in `src/lib/analytics.ts`.
- Tests: verified via a full runtime smoke test (auth → save → review → moderation → reputation) rather than an automated suite; adding Vitest/Playwright is the recommended next step.
- Recommended next: real SMS provider, Neshan map, image uploads, Persian FTS, BullMQ jobs + nightly reconciliation, automated test suite, then Phase-2 chatbot on the collected data.
