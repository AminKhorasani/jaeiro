# Jaeiro MVP — Implementation Plan

> Source of truth: everything in `docs/`. This plan maps the docs to a concrete, runnable codebase. Deviations are logged in `IMPLEMENTATION_NOTES.md`.

## Architecture decision (short)

**Next.js (App Router) full-stack** — UI + API Route Handlers + Prisma in one app — instead of a separate NestJS service.
Rationale: fastest path to a working, coherent MVP; one deploy; shared TypeScript types/Zod schemas across client and server; the docs explicitly allow this "Acceptable MVP option." The internal code is still split into clean `lib/` (infra) + `server/services` (domain logic) + `app/api/v1` (transport) layers, so a later extraction to NestJS is mechanical. See `IMPLEMENTATION_NOTES.md`.

## Stack

- Next.js 15 (App Router, RSC) + TypeScript
- Tailwind CSS (RTL, Vazirmatn) — tokens from `docs/04-design-system.md` (primary `#F2620E`)
- Prisma 6 + PostgreSQL 16
- Zod + React Hook Form (forms/validation, shared schemas)
- TanStack Query (client mutations: vote/save/actions)
- `jose` for JWT session cookie (httpOnly)
- Docker Compose for Postgres (+ Redis included for parity, optional in MVP)

## Build order (mirrors the prompt's §12)

1. ✅ Read docs (esp. `05` schema, `00` conventions, `06` backend, `07` frontend).
2. Scaffold: configs, Docker, `.env`.
3. **Prisma schema** — all 25 canonical tables + `otp_requests`, enums, indexes, relations, soft delete, UUID PKs.
4. Migrations + seed (Tehran data: 20+ vendors, 20+ tags, interests, 8 badges, 5 collections, 8 events, users + admin, approved/pending reviews, votes, submissions, reports).
5. Auth: phone + mock OTP (dev code `123456`) → session cookie; onboarding gating.
6. Shared lib: `prisma`, `auth/session`, `rbac`, `api` (response/error envelope), `analytics`, `reputation`, Zod schemas, fa-label maps.
7. Design system primitives + layout (RTL, font, nav).
8. Public pages: Home, Login/OTP, Onboarding, Profile, Vendor, Map, Review flow, Events, Collections, Leaderboard, Add Vendor, Chatbot Coming Soon, Reports.
9. API routes per domain (auth, users, vendors, reviews, votes, events, collections, saves, actions, submissions, reports, tags, chatbot, reputation, admin).
10. Admin panel: dashboard + users/vendors/submissions/reviews/tags/events/collections/reports/reputation, with moderation that mutates real data + audit log.
11. Analytics event logging (DB-backed `analytics_events` + service; no PII).
12. Security/rate-limit foundations (OTP throttle, login-required guards, RBAC, no self-vote, unique vote, moderation gates, soft delete, admin audit).
13. Verify: `prisma migrate` + `seed` + `next build` + smoke checks.
14. `README.md` + `IMPLEMENTATION_NOTES.md`.

## Core invariants (from `00`/`05`)

- Reviews & vendor submissions are **moderation-first** (`pending` → admin `approved` before public).
- Reputation = `approved_reviews×10 + helpful×3 − not_helpful×1 + approved_submissions×25 + valid_reports×5`, event-sourced in `reputation_ledger`, denormalized onto `users.reputation_score`, fully recalculable.
- No self-vote; one vote per (review,user) (toggleable); votes only on `approved` reviews.
- Phone number never in public API responses.
- UUID PKs; `slug` for public pages (vendors/collections/events).
