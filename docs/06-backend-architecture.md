# 06 — Jairo Backend Architecture

> Purpose: This document defines the executable and definitive architecture of the application layer of the Jairo MVP backend — the NestJS modular structure, API contracts, OTP authentication flow, RBAC, moderation, reputation computation, background jobs, file storage, rate limiting, security, and the **complete list of endpoints**. This file is a subset of [`00-shared-conventions.md`](./00-shared-conventions.md) (the definitive reference for all names, enums, business rules, and stack decisions). For exact column names and the data schema, refer to [`05-database-schema-erd.md`](./05-database-schema-erd.md); for admin panel flows, refer to [`08-admin-panel.md`](./08-admin-panel.md); and for security/privacy/content moderation details, refer to [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md).

Version: `v1.0 (MVP)` — Scope: Tehran only.

> ### ⚠️ Implementation status (2026-08) — read this first
>
> This document specifies **NestJS**. The MVP is **not** built on NestJS, and that deviation is **ratified** (see the table at the top of [`00-shared-conventions.md`](./00-shared-conventions.md)).
>
> | This doc specifies | Actually implemented |
> |---|---|
> | NestJS service (Node 20 + TS) | **Next.js 15 App Router Route Handlers** under `/api/v1`, in the same app as the web UI |
> | Modules / controllers / providers / DI | `src/lib/*` (infra) → `src/server/*` (domain) → `src/app/api/v1/*` (transport) |
> | PostgreSQL 15 + **PostGIS** | PostgreSQL 16; coordinates as `Decimal(10,7)`, PostGIS deferred until radius search ships |
> | **Redis + BullMQ** for cache, rate limits, jobs | Not used in the MVP. OTP state and rate limits live in `otp_requests` (Postgres); reputation/rank/badges are computed inline or on demand |
>
> **Still authoritative in this document:** the REST contract (`/api/v1/<plural-kebab>`, snake_case payloads), the response/error envelope, the endpoint list, RBAC rules, moderation flows, and the reputation/badge semantics. All of those are implemented as written.
>
> The internal layering was kept clean specifically so a later extraction to a standalone NestJS service is mechanical rather than a rewrite.

---

## Table of Contents

1. [Technical Stack and the Rationale for Each Choice](#1-technical-stack-and-the-rationale-for-each-choice)
2. [NestJS Modular Structure](#2-nestjs-modular-structure)
3. [API Architecture (REST) and Contracts](#3-api-architecture-rest-and-contracts)
4. [Complete Auth Flow with OTP](#4-complete-auth-flow-with-otp)
5. [Session/Token Strategy](#5-sessiontoken-strategy)
6. [RBAC and Ownership](#6-rbac-and-ownership)
7. [Server-Side Moderation Flows](#7-server-side-moderation-flows)
8. [Reputation Computation and Leaderboard](#8-reputation-computation-and-leaderboard)
9. [Background Jobs (BullMQ)](#9-background-jobs-bullmq)
10. [Server-Side Admin Flows (API)](#10-server-side-admin-flows-api)
11. [File/Image Storage (ArvanCloud S3)](#11-fileimage-storage-arvancloud-s3)
12. [Logging and Audit Trail](#12-logging-and-audit-trail)
13. [Rate Limiting](#13-rate-limiting)
14. [Security, Spam, Validation, Error Handling](#14-security-spam-validation-error-handling)
15. [Complete List of API Endpoints](#15-complete-list-of-api-endpoints)

---

## 1. Technical Stack and the Rationale for Each Choice

The stack decisions are exactly per section 5 of the reference; below is the CTO's justification for each choice at the backend layer:

| Layer | Choice | CTO Rationale |
|---|---|---|
| **Backend Framework** | NestJS (Node.js 20 + TS) | Modular structure and built-in DI, ready-made Guard/Interceptor/Pipe for RBAC and validation, full language alignment with the frontend (Next.js/TS) ⇒ shared types and schemas (Zod/DTO), a mature ecosystem of `@nestjs/bullmq`, `@nestjs/throttler`, `@nestjs/jwt`. For a small team, convention-over-configuration increases MVP delivery speed. |
| **DB** | PostgreSQL 15 + PostGIS | Strong relationships (25+ related tables), metric geospatial search for the map (`geography(Point,4326)` + GIST), Persian FTS, and an upgrade path to `pgvector` in phase 2 without data migration (section 4.5 of doc 5). A single engine for relational + geo + search + future-vector ⇒ reduced operational complexity. |
| **ORM/Migration** | Prisma | End-to-end type-safety, versioned and CI-able migrations, global middleware/extension for soft-delete. The PostGIS limitation is handled with `Unsupported(...)` + `$queryRaw` (section 4.1 of doc 5). |
| **Cache/OTP/Rate-limit** | Redis | Native TTL for the OTP hash, atomic throttling counters (`INCR`+`EXPIRE`), caching of hot results (leaderboard, featured pages), and a backend for BullMQ. |
| **Background Jobs** | BullMQ (on Redis) | Reputation recompute, badge evaluation, rank recompute, event expiry, counter reconciliation, orphan file deletion, and future notifications. Built-in retry/backoff/cron, good observability. |
| **Auth** | JWT (short-lived access) + rotating Refresh token over phone+OTP | Stateless for access (scalable, no DB lookup per request), revocable refresh for security, compatible with a future mobile app. OTP is the identity basis since email has low usage in the target market. |
| **SMS/OTP** | Kavenegar | Dedicated OTP panel (template-based), domestic stability, fast code delivery. |
| **Object Storage** | ArvanCloud Object Storage (S3-compatible) | Domestic CDN (low latency in Iran), compatible with the AWS S3 SDK ⇒ standard presigned URLs. |
| **Map/Geo** | Neshan (نشان) | Persian geocoding/reverse-geocoding and autocomplete, stability in Iran; the radius computation is done by us with PostGIS (Neshan is only for geocoding/display). |
| **Search** | Persian Postgres FTS (`simple` + unaccent + normalization) | Sufficient for the MVP without a separate service; an upgrade path to Meilisearch/pgvector remains open. |

> Why a modular monolith and not microservices? At MVP scale, a NestJS modular monolith (modular monolith) provides delivery speed, simple transaction boundaries (all in one DB), and low operational cost. Module boundaries are kept clean so that service extraction is possible if growth requires it.

---

## 2. NestJS Modular Structure

### 2.1 List of Domain Modules (Feature Modules)

Each domain module is independent with clear boundaries. The core modules (per the API sources in section 2 of the reference):

| Module | Responsibility | Primary API Source |
|---|---|---|
| `AuthModule` | OTP request/verify, token issuance/rotation/revocation, logout | `/auth/*` |
| `UsersModule` | Public profile, `me`, onboarding, interests, badges, user's saved/actions | `/users`, `/me` |
| `VendorsModule` | Vendors, menu, vendor tags, vendor actions (`want_to_go`/`visited`/save) | `/vendors` |
| `ReviewsModule` | Experience-based reviews, review tags | `/reviews` |
| `VotesModule` (review-votes) | helpful/not_helpful vote (toggle) | `/reviews/:id/votes` |
| `EventsModule` | Events and event actions (`interested`/`going`/`went`) | `/events` |
| `CollectionsModule` | Curated collections and collection saving | `/collections` |
| `MapModule` | Geospatial radius/bbox queries, clustering, geocoding via Neshan | `/map` |
| `TagsModule` | List/search of tags and reference interests | `/tags`, `/interests` |
| `SubmissionsModule` (vendor-submissions) | Vendor suggestion by users | `/vendor-submissions` |
| `ReportsModule` | Polymorphic reports on entities | `/reports` |
| `ChatbotModule` | Registering a prompt waitlist + simple intent detection | `/chatbot/prompts` |
| `ReputationModule` | Ledger, score computation, rank, leaderboard | `/reputation`, `/leaderboard` |
| `AdminModule` | All admin operations (moderation queue, edit, ban, merge, manual reputation) | `/admin/*` (doc 8) |

### 2.2 Infrastructure Modules (Shared/Infra Modules)

These are cross-cutting and are imported by the domain modules:

| Module | Responsibility |
|---|---|
| `PrismaModule` | `PrismaService` (singleton), soft-delete extension, read-replica routing, `$queryRaw` helpers for PostGIS |
| `RedisModule` | Shared client for cache, OTP, rate-limit, lock |
| `QueueModule` | BullMQ setup (connection, queues, processors, scheduler/cron) |
| `StorageModule` | `S3Service` (ArvanCloud presigned URL, deletion, validation) |
| `SmsModule` | `KavenegarService` (template-based OTP sending) |
| `GeoModule` | `NeshanService` (geocoding/reverse) + PostGIS helpers |
| `ConfigModule` | `@nestjs/config` with schema validation (Zod/Joi) on env |
| `CommonModule` | Guards, Interceptors (response envelope, logging), Pipes (validation), Filters (exception), Decorators (`@CurrentUser`, `@Roles`, `@Public`), base DTOs (pagination) |
| `HealthModule` | `/health`, `/ready` (liveness/readiness for deploy) |
| `EventsBusModule` | Internal `EventEmitter2` for domain events (e.g. `review.approved`) that triggers reputation/badge/counter (decoupling) |

### 2.3 Layering Inside Each Module (Layering)

Every feature module has this same standard structure:

```
vendors/
├── vendors.module.ts          // wiring (providers, imports, exports)
├── vendors.controller.ts      // HTTP layer: route, status code, OpenAPI, orchestration only
├── vendors.service.ts         // business logic, transaction boundary, calling repository/queue
├── vendors.repository.ts      // data access: Prisma + $queryRaw (geo), the only layer that knows the DB
├── dto/
│   ├── create-vendor.dto.ts   // class-validator + class-transformer (input)
│   ├── update-vendor.dto.ts
│   ├── list-vendors.query.dto.ts  // pagination/filter/sort
│   └── vendor-response.dto.ts // public output shape (phone number and private fields removed)
├── guards/                    // locally if needed (e.g. VendorOwnerGuard)
└── entities/                  // mapper / domain types
```

Layering rules (mandatory):

- **Controller** only knows HTTP: extracting the DTO, calling the service, determining the status code. No business logic or DB access in the controller.
- **Service** is the home of business rules; the transaction boundary is here (`prisma.$transaction`); it emits domain events and enqueues jobs. Ownership/state-machine checks are here.
- **Repository** is the only point of contact with Prisma/raw SQL; the soft-delete filter and read-replica routing are applied here. Geo queries use parametrized `$queryRaw` (anti SQL-injection).
- **DTO** input with `class-validator`; output with `class-transformer` + `@Exclude/@Expose` so that private fields (`phone_number`, future `email`, tokens) are never serialized. A **Global `ClassSerializerInterceptor`** is enabled.
- **Guard/Pipe/Interceptor/Filter** are defined globally in `CommonModule` and registered globally.

The execution order of a request pipeline:
`Middleware (requestId, helmet) → Guards (Auth → Roles → Throttle) → Interceptors (pre) → Pipe (ValidationPipe) → Controller → Service → Repository → Interceptors (post: envelope) → ExceptionFilter (on error)`.

---

## 3. API Architecture (REST) and Contracts

### 3.1 REST or GraphQL? — Choice: **REST**

The CTO's definitive decision: **REST** for the MVP. Reasons:

1. **MVP and team simplicity:** REST + NestJS controllers without an extra schema/resolver layer; a lower learning curve for a small team, faster delivery. GraphQL adds resolver complexity, N+1 (DataLoader), and query-depth security, which is not justified for the current domain.
2. **Caching:** HTTP/CDN caching and Redis caching over REST are much simpler (per-URL cache key, `Cache-Control`, ETag). GraphQL, with a single POST, makes edge caching difficult — and our public pages (vendor/collection/event) are exactly those that should be cached and SSR'd.
3. **SEO:** Vendor/collection/event pages are critical for SEO with Next.js SSR/SSG (section 5 of the reference); simple GET REST endpoints with clean, cacheable URLs are the best fit.
4. **Domain shape:** Our data needs are mostly CRUD + a few geo/feed queries; over-fetching is not critical and is managed with `fields`/targeted responses.

> Phase 2 (mobile app/chatbot) can add a BFF or GraphQL gateway over these same services; the modular architecture does not block this.

### 3.2 Versioning

- All routes are under **`/api/v1`** (global prefix in `main.ts` with `setGlobalPrefix('api')` + `enableVersioning({ type: URI, defaultVersion: '1' })`).
- The version is in the URI (not a header) for readability and cacheability.

### 3.3 Standard Response Shape (Response Envelope)

A **Global Interceptor** wraps all successful responses in a uniform envelope:

```jsonc
// successful single-resource response
{
  "success": true,
  "data": { /* resource */ },
  "meta": { "request_id": "req_01J...", "timestamp": "2026-06-26T10:00:00Z" }
}

// successful list response (with pagination)
{
  "success": true,
  "data": [ /* items */ ],
  "meta": {
    "request_id": "req_01J...",
    "pagination": {
      "type": "cursor",            // or "offset"
      "next_cursor": "eyJpZCI6...", // null if last page
      "prev_cursor": null,
      "limit": 20,
      "total": 1234               // only in offset-mode or if explicitly requested
    }
  }
}
```

### 3.4 Error Envelope (Error Envelope)

A **Global ExceptionFilter** normalizes all errors to this shape:

```jsonc
{
  "success": false,
  "error": {
    "code": "REVIEW_SELF_VOTE_FORBIDDEN",   // machine-readable code, SCREAMING_SNAKE
    "message": "نمی‌تونی به ریویوی خودت رأی بدی.", // user-friendly Persian message (i18n) — ("You can't vote on your own review.")
    "details": [                              // optional, for validation errors
      { "field": "rating", "code": "OUT_OF_RANGE", "message": "امتیاز باید بین ۱ تا ۵ باشه." } // ("The rating must be between 1 and 5.")
    ]
  },
  "meta": { "request_id": "req_01J...", "timestamp": "2026-06-26T10:00:00Z" }
}
```

- `code` is stable and language-independent (the frontend builds logic on it).
- `message` is resolved from the Persian i18n file (`fa.json`) based on `code` (section 14).
- The correct HTTP status is always set (400/401/403/404/409/422/429/500).

### 3.5 Pagination

- **Default: cursor-based** for feed/time-based lists (vendors, reviews, events, ledger) — stable against concurrent inserts, performant with an index on `(created_at, id)` or `(rank_field, id)`.
- **offset-based** only for admin queues and small tables where a page number/total is needed.
- Query params: `?limit=20&cursor=<opaque>` (cursor) or `?page=2&per_page=20` (offset).
- `limit` defaults to 20, capped at 50 (enforced by the ValidationPipe).
- The cursor is a base64url string of `{ sort_key_value, id }` (opaque to the client).

### 3.6 Filtering

- Filters are explicit, typed query params (not a risky generic parser): e.g. `?vendor_type=cafe&neighborhood=valiasr&price_range=2&tags=burger,pizza&experience_type=date`.
- Each list has a `*.query.dto.ts` with `class-validator`; enum values are validated with the reference enum whitelist.
- Geo filters are in the map module: `?lat=&lng=&radius_m=` or `?bbox=minLng,minLat,maxLng,maxLat`.
- Text search: `?q=<text>` ⇒ Persian FTS (character normalization before `websearch_to_tsquery`).

### 3.7 Sorting

- `?sort=<field>&order=asc|desc` with a whitelist of allowed fields per resource (anti injection and leak).
- Vendors: `created_at | avg_rating | reviews_count | distance` (distance only when lat/lng is provided).
- Reviews: `created_at | helpful_votes_count`.
- Events: `start_time | interested_count`.
- The default for each resource is documented (e.g. vendors: `avg_rating desc` for "best", `created_at desc` for "newest").

### 3.8 General Conventions

- Payload and response fields: `snake_case` (aligned with the DB and section 2 of the reference).
- Dates: ISO-8601 UTC in the API; conversion to the Jalali (Shamsi) calendar only in the UI.
- The PATCH method for partial update, PUT for full replacement (PATCH is used predominantly).
- DELETE on soft-delete resources = setting `deleted_at` (not physical deletion).
- Idempotency: toggle operations (vote, save, action) are idempotent via atomic upsert.

---

## 4. Complete Auth Flow with OTP

The base identity = **phone number + OTP**. There is no password. Phone number security and privacy details are in [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md).

### 4.1 Step 1 — OTP Request

`POST /api/v1/auth/otp/request` — body: `{ phone_number }`.

Flow in `AuthService.requestOtp`:

1. **Normalize the phone number** to E.164 format (`+98912...`); validate with an Iranian mobile regex. `INVALID_PHONE_NUMBER` error if invalid.
2. **Rate limit** (Redis, section 13): check the per-phone and per-IP cap. On exceeding → `429 OTP_RATE_LIMITED` with `retry_after` in seconds.
3. **Generate a 6-digit code** (`crypto.randomInt`, secure).
4. **Store the hash in Redis** rather than plaintext:
   - key: `otp:<phone_e164>` ⇒ value: `{ code_hash: HMAC-SHA256(code, OTP_SECRET), attempts: 0, request_id }`.
   - **TTL = 120 seconds** (`SET ... EX 120`).
   - Resend counter: `otp:cooldown:<phone>` with a short TTL (e.g. 60 seconds) so the user does not resend immediately.
5. **Send via Kavenegar** (`KavenegarService.sendOtp(phone, code)`) with a dedicated OTP template (not raw text). Sending happens within the same request (or a lightweight enqueue with a short timeout) with handling of the provider error → `OTP_SEND_FAILED`.
6. Response: `200 { success: true, data: { request_id, expires_in: 120, resend_after: 60 } }`. **The code is never returned in the response** and the existence/non-existence of an account is not leaked (the same response for an existing and a new number — preventing enumeration; doc 10).

### 4.2 Step 2 — OTP Verification

`POST /api/v1/auth/otp/verify` — body: `{ phone_number, code }`.

Flow in `AuthService.verifyOtp`:

1. Rate limit on verify (per-phone), separate from request.
2. Read `otp:<phone>` from Redis; if absent → `OTP_EXPIRED`.
3. **Increment `attempts`**; if it exceeds the cap (e.g. 5) → delete the key + `OTP_TOO_MANY_ATTEMPTS` (temporary lock).
4. Compare `HMAC(code) === code_hash` in **constant-time**; mismatch → `OTP_INVALID`.
5. On success ⇒ **delete the OTP key** (one-time use) inside a logical transaction.
6. **Find-or-create user** (atomic, handling a unique collision on `phone_number`):
   - If the user does not exist: create a `users` row with `phone_verified_at=now()`, `role='user'`, `status='active'`, `profile_completion=0`. flag `is_new_user=true`.
   - If they exist: check `status` — if `banned`/`suspended`/`deleted` → `ACCOUNT_BANNED`/`ACCOUNT_SUSPENDED`/`ACCOUNT_NOT_FOUND` (without disclosing details). Otherwise set `phone_verified_at` (if it was null) and `last_login_at=now()`.
7. **Issue tokens** (section 5): access JWT + refresh token (rotation). The refresh is stored.
8. Response: `{ access_token, expires_in, refresh_token, token_type: "Bearer", user: <me-shape>, is_new_user, onboarding_required }`.

### 4.3 New vs. Existing User Behavior (Onboarding Gating)

- `onboarding_required = (user.profile_completion < THRESHOLD)` — a soft threshold; e.g. requiring `display_name` + at least 3 interests (per the profile completion formula in section 4 of the reference).
- A newly created user gets `onboarding_required=true`; the frontend takes them to onboarding.
- **Gating is soft** (per the reference: "no hard gating for some features") — i.e. the user can browse without completing their profile; but content-creation operations (submitting a review, submission, vote) may require `phone_verified_at != null` (which is always true after OTP). Completing the profile ⇒ the `newcomer` badge (section 8).
- Onboarding itself is done via `PATCH /api/v1/me` and `PUT /api/v1/me/interests`; upon completion, a `profile.completed` event is emitted that triggers badge evaluation.

### 4.4 Logout and Refresh

- `POST /api/v1/auth/token/refresh` — body: `{ refresh_token }` ⇒ rotation (section 5). In the case of an invalid/revoked/reused refresh → `401 REFRESH_TOKEN_INVALID` and **revocation of the entire token family** (reuse detection).
- `POST /api/v1/auth/logout` — body: `{ refresh_token }` ⇒ revoke that refresh (and its family). The access JWT is short-lived and naturally expires.
- `POST /api/v1/auth/logout-all` — revoke all of the user's sessions (all refreshes).

---

## 5. Session/Token Strategy

| Item | Decision |
|---|---|
| **Access token** | JWT signed with `RS256` (or `HS256` with an env secret in the MVP); payload: `sub=user_id`, `role`, `phone_verified`, `jti`, `iat`, `exp`. **Short-lived: 15 minutes.** |
| **Refresh token** | A secure random string (not a JWT) — opaque, generated with `crypto.randomBytes(32)`. **Lifetime: 30 days.** |
| **Storage location (server)** | The refresh is **stateful** and revocable: a lightweight table `refresh_tokens (id, user_id, token_hash, family_id, expires_at, revoked_at, replaced_by, device, ip, created_at)` — recommended as an optional table per section 8.3 of doc 5; **in the MVP we implement this table** (not Redis-only) for reliable revocation and reuse-detection. Only the `token_hash` (SHA-256) is stored, not the token itself. |
| **Storage location (client)** | Recommendation: the refresh in an **httpOnly + Secure + SameSite=Strict cookie**; access in memory or a short-lived cookie. The final transport decision is in doc 10. The future mobile app uses secure storage. |
| **Rotation** | Each refresh is single-use: on `refresh`, the old token gets `revoked_at`, `replaced_by` points to the new one, and the new token is issued in the same `family_id`. |
| **Reuse detection** | If an already-revoked refresh is used again ⇒ the entire `family_id` is revoked (possible theft). A security log is recorded. |
| **Revoke** | logout (single or all), the user being banned (AdminModule revokes all of the user's refreshes), a role change. |
| **Access revocation** | Since access is stateless, for immediate revocation we keep a **short-lived `jti` denylist** in Redis (TTL = the access lifetime); critical cases (ban) denylist the active jti until expiry. |
| **Clock skew** | A small tolerance (30 seconds) on verify. |

---

## 6. RBAC and Ownership

### 6.1 Roles

Per the reference `user_role` enum: `user` | `admin` | `super_admin`.

- `user`: ordinary user operations.
- `admin`: moderation queues, editing vendors/reviews/events/collections, resolving reports, banning users, creating collections/events.
- `super_admin`: all admin capabilities + create/delete admin + **manual reputation adjust** + global recalculation (sections 8, 10).

### 6.2 Guards

Execution order: `JwtAuthGuard → RolesGuard → ThrottlerGuard` (when applied locally).

| Guard | Function |
|---|---|
| `JwtAuthGuard` (global) | Validate the access JWT, check the `jti` denylist, inject `request.user`. `@Public()` routes are exempt. |
| `RolesGuard` | Read `@Roles('admin','super_admin')` from metadata and match against `user.role`. Mismatch → `403 FORBIDDEN_ROLE`. |
| `OwnershipGuard` / service-based check | For ownership that requires a resource lookup (a decision cannot be made by role alone), the check is performed at the **service layer** (access to the resource is required). |
| `ThrottlerGuard` (local per-route) | rate limit (section 13). |

Decorators: `@Public()` (bypass auth), `@Roles(...)`, `@CurrentUser()` (inject the user), `@OptionalAuth()` (optional auth for public endpoints that, when logged in, return personalized data such as `is_saved`).

### 6.3 Ownership Checks (definitive business rules, reference section 4)

These checks are enforced at the service layer (and have defense-in-depth in the DB with unique/CHECK):

- **Voting on your own review is forbidden:** in `VotesService`, before insert, `review.user_id !== voter.user_id` is checked; a violation → `403 REVIEW_SELF_VOTE_FORBIDDEN`. Defense-in-depth: an optional trigger on `review_votes` (section 8.2 of doc 5).
- **Voting only on an `approved` review:** check `review.status === 'approved'`; otherwise → `409 REVIEW_NOT_VOTABLE`.
- **One active vote:** upsert on the unique `(review_id, user_id)` — changing the vote = updating the same row (toggle).
- **Editing/deleting a review:** only the review owner (`review.user_id === user.id`) or an admin. Editing an `approved` review ⇒ reverts to `pending` (re-moderation) per section 7.
- **Editing a submission:** only the submitter and only when `status='pending'` or `needs_more_info`.
- **Deleting an action/save:** only the record owner.
- **Admin operations:** only the admin/super_admin role; every action is recorded in `admin_audit_logs` (section 12).

---

## 7. Server-Side Moderation Flows

The definitive principle of the reference (section 4.1): every `Review` and `VendorSubmission` requires approval before public display (default `pending`). Moderation policy details are in [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md) and the queue UI is in [`08-admin-panel.md`](./08-admin-panel.md).

### 7.1 Review State Machine (`review_status`)

Values: `pending | approved | rejected | flagged | deleted`.

```
[create] ──► pending
pending  ──(admin approve)──► approved        // side-effects: +reputation, counters, badge eval
pending  ──(admin reject)───► rejected        // rejection_reason mandatory
approved ──(owner edit)─────► pending          // re-moderation; reversed side-effects (score rollback)
approved ──(report/admin)───► flagged          // hidden from public until review
flagged  ──(admin approve)──► approved | rejected
any      ──(owner/admin delete)──► deleted (soft) // reversed side-effects
```

- **Who:** approve/reject/flag → admin/super_admin. owner edit/delete → the user themselves or an admin.
- **approve side-effects** (atomic in a single transaction in `ReviewsService` + emit event):
  1. Set `status='approved'`, `moderated_by`, `moderated_at`.
  2. `users.approved_reviews_count += 1`.
  3. A `reputation_ledger` row with `source_type='review_approved'`, `source_id=review_id`, `delta=+10` (dedup with the unique `(user_id, source_type, source_id)`).
  4. `users.reputation_score` updated (denormalized).
  5. `vendors.reviews_count += 1` and recompute `vendors.avg_rating` over the approved ones.
  6. emit `review.approved` ⇒ badge evaluation job (active_foodie, burger_expert, cafe_hopper).
- **reject side-effects:** only set status + `rejection_reason`; no score. If it was previously approved and is now rejected/deleted ⇒ **rollback**: a reversing ledger row (`delta=-10`, `source_type='review_approved'` with reason "revoked"), decrement of counters and avg_rating.
- All of these transitions are recorded in `admin_audit_logs` (action `review.approve`/`review.reject`/...).

### 7.2 Vendor Submission State Machine (`vendor_submission_status`)

Values: `pending | approved | rejected | duplicate | needs_more_info`.

```
[create] ──► pending
pending ──(admin approve)──► approved          // create vendor + created_vendor_id + reputation +25
pending ──(admin reject)───► rejected          // admin_note mandatory
pending ──(admin mark dup)─► duplicate         // duplicate_of_vendor_id mandatory; no score
pending ──(admin request info)► needs_more_info // returned to the user for completion
needs_more_info ──(user edit)──► pending
```

- **approve side-effects** (transaction in `SubmissionsService`):
  1. Create a `vendors` row (with `created_by=submitted_by`, a generated slug, `status='active'`); copy the submission fields (name, type, address, location, ...).
  2. Set `submission.status='approved'`, `created_vendor_id`, `reviewed_by`, `reviewed_at`.
  3. `users.approved_submissions_count += 1`.
  4. `reputation_ledger`: `source_type='submission_approved'`, `delta=+25`, dedup.
  5. Update `users.reputation_score`.
  6. emit `submission.approved` ⇒ badge eval (`discoverer`).
- **duplicate/reject/needs_more_info:** no score; only record the `admin_note` and an audit log.
- Duplicate detection is assisted for the admin with a geo query (`gist_vendor_submissions_location` + `ST_DWithin`) and name similarity (section 8 of doc 8).

### 7.3 Report State Machine (`report_status`)

Values: `open | in_progress | resolved | dismissed`.

```
[create] ──► open
open ──(admin pick)──────► in_progress
in_progress ──(resolve valid)──► resolved (is_valid=true)   // reporter: reputation +5
in_progress ──(resolve invalid)► resolved (is_valid=false)  // no score
open|in_progress ──(dismiss)──► dismissed                    // spam/irrelevant; no score
```

- **Who:** only admin/super_admin. Report creation by any logged-in user.
- **Side-effect of resolving with `is_valid=true`** (transaction in `ReportsService`/AdminModule):
  1. Set `status='resolved'`, `is_valid=true`, `resolved_by`, `resolved_at`, `resolution_note`.
  2. `users.valid_reports_count += 1` for the `reporter_id`.
  3. `reputation_ledger`: `source_type='report_valid'`, `delta=+5`, dedup on `(reporter_id, 'report_valid', report_id)`.
  4. Action on the reported entity (e.g. an inappropriate review → flagged/deleted; a closed vendor → `status='closed'`) at the admin's discretion, with a separate audit log.
- **dismiss/invalid:** no score (preventing gaming with baseless reports). Polymorphic reports point to an entity via `(entity_type, entity_id)`; integrity is application-enforced (soft FK — section 8.1 of doc 5).

> All score side-effects are **idempotent**, with dedup on `reputation_ledger` so that re-approval/re-resolution does not double-count.

---

## 8. Reputation Computation and Leaderboard

The definitive formula of the reference (section 4):

```
reputation_score =
    (approved_reviews_count        × 10)
  + (helpful_votes_received        ×  3)
  - (not_helpful_votes_received    ×  1)
  + (approved_submissions_count    × 25)
  + (valid_reports_count           ×  5)
```
Display: `max(0, score)`. Source of truth = `reputation_ledger` (the sum of `delta`).

### 8.1 Event-Driven Architecture

No score is computed directly; every score event records **one row in `reputation_ledger`** and updates the denormalized `users.reputation_score` in the same transaction.

| Trigger (domain event) | `source_type` | `delta` | dedup key |
|---|---|---|---|
| review approved | `review_approved` | `+10` | `(user_id, 'review_approved', review_id)` |
| helpful vote received | `vote_received` | `+3` | no unique (mutable, with reason) |
| not_helpful vote received | `vote_received` | `-1` | no unique |
| vote change (toggle) | `vote_received` | reversal of the previous delta + the new delta | managed at the service level |
| submission approved | `submission_approved` | `+25` | `(user_id, 'submission_approved', submission_id)` |
| report valid | `report_valid` | `+5` | `(reporter_id, 'report_valid', report_id)` |
| manual adjustment (super_admin) | `manual_adjust` | arbitrary (±) | no unique, `created_by` is set |
| rollback (un-approve) | same source_type | reversal of the previous delta | reason "revoked" |

Implementation: events are emitted with the internal `EventEmitter2` (e.g. `review.approved`); a `ReputationService.applyDelta()` writes the ledger row in the same transaction. For **vote management (helpful/not_helpful)**, which is the most frequent event:

- In `VotesService.castVote(reviewId, voterId, voteType)` (atomic upsert):
  - A new vote → `+3` or `-1` to the review owner + updating `reviews.*_votes_count` and `users.helpful_votes_received/not_helpful_votes_received`.
  - A vote change → reverse the previous delta and apply the new delta (e.g. helpful→not_helpful = `-3` then `-1`).
  - Removing a vote → reverse the delta.
  - All in one transaction; then emit `reputation.changed` for badge eval.

### 8.2 Full Recalculation (Admin)

`POST /api/v1/admin/reputation/recompute` (super_admin) enqueues a job that, for the target user(s): recomputes `reputation_score = max(0, SUM(ledger.delta))` and syncs the denormalized counters with the real `COUNT/SUM` (a safety net against drift; section 4.3 of doc 5). This operation is audited.

### 8.3 Rank and Leaderboard

- **`reputation_rank`:** global rank based on `reputation_score DESC`. Periodic computation with a job (section 9) using `RANK() OVER (ORDER BY reputation_score DESC)` and writing to `users.reputation_rank`. (Not per-request, so as not to become heavy.)
- **Overall leaderboard:** `GET /api/v1/leaderboard?period=all` ⇒ top-N based on `users.reputation_score` (index `idx_users_reputation_score`), cached in Redis with a TTL of a few minutes.
- **Weekly leaderboard:** `GET /api/v1/leaderboard?period=weekly` ⇒ per the reference = the sum of `reputation_ledger` `delta`s in the last 7 days:
  ```sql
  SELECT user_id, SUM(delta) AS weekly_score
  FROM reputation_ledger
  WHERE created_at >= now() - interval '7 days'
  GROUP BY user_id
  ORDER BY weekly_score DESC
  LIMIT :n;
  ```
  The result is cached (`leaderboard:weekly`, TTL e.g. 10 minutes); or a periodic job precomputes it.

### 8.4 Badge Evaluation

Badges (the 8 reference badges of section 4) with `condition_type`/`condition_value` are evaluated by a job after each score event:

| slug | condition_type | value | check source |
|---|---|---|---|
| `newcomer` | `profile_completed` | 1 | event `profile.completed` |
| `active_foodie` | `approved_reviews_count` | 10 | `users.approved_reviews_count` |
| `trusted_critic` | `helpful_votes_received` | 50 | `users.helpful_votes_received` |
| `burger_expert` | `approved_reviews_with_tag:burger` | 5 | join reviews(approved)×vendor_tags(tag=burger) |
| `cafe_hopper` | `approved_reviews_on_type:cafe` | 10 | reviews(approved)×vendors(type=cafe) |
| `discoverer` | `approved_submissions_count` | 3 | `users.approved_submissions_count` |
| `event_goer` | `events_attended_count` | 5 | event_user_actions(action in going/went) |
| `tehran_guide` | `reputation_score` | 1000 | `users.reputation_score` |

- Evaluation is idempotent via the unique `(user_id, badge_id)` on `user_badges`; if the condition holds and the badge has not been earned → insert with `is_seen=false`.
- `condition_type` is parsed as a string; the parameter after `:` is an additional filter (per the reference, extensible).

---

## 9. Background Jobs (BullMQ)

All on Redis with `@nestjs/bullmq`. Each queue has concurrency, retry (exponential backoff), and a dead-letter. Crons use BullMQ repeatable jobs.

| Queue / Job | Trigger | Scheduling | Function |
|---|---|---|---|
| `reputation.apply` | domain event (review.approved, vote, submission.approved, report.valid) | event-driven | write the ledger + update the denormalized score in a transaction (inline if lightweight; heavy → queue) |
| `reputation.recompute` | admin trigger or daily | cron `0 3 * * *` (nightly) + on-demand | recompute `score=SUM(delta)` and sync counters for drifted users |
| `badge.evaluate` | event `reputation.changed`, `profile.completed`, `review.approved`, `submission.approved`, `event.action` | event-driven (debounced per-user) | check the condition of the 8 badges and award |
| `rank.recompute` | scheduled | cron every 1 hour (or 6 hours) | compute the global `reputation_rank` with a window function |
| `leaderboard.weekly.precompute` | scheduled | cron every 10–15 minutes | precompute and cache the weekly leaderboard in Redis |
| `event.status.expiry` | scheduled | cron every 5–10 minutes | set `events.status='ended'` for events where `status='active' AND end_time < now()` (in sync with the "current/ended" logic of the reference, section 4) |
| `counters.reconcile` | scheduled | cron `30 3 * * *` (nightly) | reconciliation of all denormalized counters with the real COUNT/SUM (safety net — section 4.3 of doc 5): `vendors.avg_rating/reviews_count/...`, `reviews.*_votes_count`, `tags.usage_count`, `collections.*_count`, `events.*_count`, `users.*_count` |
| `media.orphan.cleanup` | scheduled | cron daily | find `media_assets` with a deleted `owner` or a stale `deleted_at` ⇒ delete the file from ArvanCloud + delete the row (polymorphic soft FK — section 8.1 of doc 5) |
| `search.vector.refresh` | only if a GENERATED column is not used | as needed | update `search_vector` (in the MVP the column is GENERATED; this job is usually not needed) |
| `notification.dispatch` (**future**) | event (new badge, review approved, report resolved) | phase 2 | send notifications; in the MVP only the `user_badges.is_seen` flag and a ready enum. Out of MVP scope (reference section 6). |

Job principles:

- **Idempotency** is mandatory (each job must be able to run again without doubled side-effects) — via a dedup key in the ledger and upsert.
- **Locking:** global jobs (rank, reconcile) use a Redis lock so they do not overlap in execution.
- **Observability:** each job logs its result; failures go to the dead-letter and alert.

---

## 10. Server-Side Admin Flows (API)

Full details of the UI, queues, and workflows are in [`08-admin-panel.md`](./08-admin-panel.md). On the API side:

- All admin endpoints are under `/api/v1/admin/*`, protected with `@Roles('admin','super_admin')` (and sensitive cases with `@Roles('super_admin')`).
- **Audit is mandatory:** every admin write records an `admin_audit_logs` row with `action`, `entity_type`, `entity_id`, `before`/`after` (jsonb snapshot), `note`, `ip_address` (section 12) — via a shared `AdminAuditInterceptor`/service.
- **Moderation queues:** `pending` reviews, `pending` submissions, `open`/`in_progress` reports with offset-pagination and filter/sort.
- **Operations:** approve/reject a review, approve/reject/duplicate/needs_more_info a submission, resolve/dismiss a report, edit/archive a vendor, merge vendors (duplicate → canonical), ban/suspend/unsuspend a user (+ revoke refreshes), create/edit a collection and event, manual reputation adjust (super_admin), recompute reputation/rank, manage tags/interests/badges (seed/CRUD).
- Sensitive cases (`user.ban`, `reputation.adjust`, `admin.create`) ⇒ super_admin + special logging.

---

## 11. File/Image Storage (ArvanCloud S3)

### 11.1 Upload Model — Presigned URL (direct to Object Storage)

To avoid the file passing through the app server (saving bandwidth and memory):

1. **Presign request:** `POST /api/v1/media/presign` (auth) — body: `{ owner_type, mime_type, file_size, content_hash? }`.
2. The server **validates**:
   - `mime_type ∈ { image/jpeg, image/png, image/webp }` (whitelist; no SVG due to XSS).
   - `file_size ≤ MAX` (e.g. 5MB for a normal image, 8MB for hero).
   - `owner_type ∈ { vendor, collection, event, review, user, menu_item }` (per `chk_media_assets_owner_type`).
   - Per-user upload rate limit.
3. Generate a unique `storage_key` (e.g. `media/<owner_type>/<uuidv7>.<ext>`) and a **presigned PUT URL** with `S3Service` (ArvanCloud, short expiry e.g. 5 minutes, with `Content-Type` and `Content-Length` constrained).
4. The client `PUT`s directly to ArvanCloud.
5. **Upload confirmation:** `POST /api/v1/media/confirm` — body: `{ storage_key, owner_type, owner_id?, alt?, width?, height? }` ⇒ the server checks the object's existence in S3 (`HEAD`) and creates a `media_assets` row; `url` = the ArvanCloud CDN path.
6. Linking to the entity: either via `owner_id` in confirm, or by setting `vendors.hero_media_id`/`events.cover_media_id`/`users.avatar_media_id`/`menu_items.media_id` (a fast hot path — section 3.25 of doc 5).

### 11.2 File Validation and Security

- **Type:** in addition to the claimed `mime_type`, in confirm a lightweight magic-byte sniffing can be done (or a thumbnail job that confirms the actual type).
- **Size:** enforced both in presign (claim) and with the `Content-Length` constraint on the presigned URL.
- **CDN path:** `url` is always returned from the ArvanCloud CDN domain (not the raw bucket).
- **Deletion:** soft delete on `media_assets` (`deleted_at`); the `media.orphan.cleanup` job deletes the actual file from S3 (section 9).
- **Access:** images are public-read (public content); no sensitive data is stored in the file.

---

## 12. Logging and Audit Trail

### 12.1 Application Logging

- **Structured JSON logging** (Pino via `nestjs-pino`) with a `request_id` (correlation id) in every log, level grading (debug/info/warn/error), and automatic redaction of sensitive fields (`phone_number`, `code`, `token`, `Authorization`).
- Log for each request: method, path, status, latency, user_id (if authenticated), request_id.
- 5xx errors with a stack trace; 4xx only info.

### 12.2 Admin Audit Trail (`admin_audit_logs`)

Every admin **change** (not read) is recorded (a security requirement — doc 10):

| Field | Content |
|---|---|
| `admin_id` | The identifier of the admin who performed it |
| `action` | e.g. `review.approve`, `review.reject`, `vendor.edit`, `vendor.archive`, `vendor.merge`, `submission.approve`, `submission.reject`, `report.resolve`, `report.dismiss`, `user.ban`, `user.suspend`, `reputation.adjust`, `admin.create`, `collection.create`, `event.update` |
| `entity_type` / `entity_id` | The target entity (polymorphic soft FK) |
| `before` / `after` | jsonb snapshot (only the changed fields, not the entire large record) |
| `note` | The admin's explanation/reason (mandatory for reject/ban) |
| `ip_address` | The request IP (INET) |
| `created_at` | append-only, never deleted/edited |

Implementation: an `AuditService.record(...)` is called within the same transaction as the operation (so that the audit and the change are atomic). For simplification, frequent operations can use an `@Audit('review.approve')` decorator + interceptor that captures `before`/`after`.

### 12.3 Reputation Ledger as a Score Audit

The `reputation_ledger` is itself a complete audit trail of "why a user's score changed" (transparency in the admin panel — reference section 6); append-only and reviewable.

---

## 13. Rate Limiting

Implemented with **Redis** (an atomic sliding-window or fixed-window counter with `INCR`+`EXPIRE`). For sensitive endpoints, `@nestjs/throttler` with Redis storage + custom keys (per-phone, per-IP, per-user). Suggested MVP values:

| Operation | Key | Suggested limit | Behavior on exceeding |
|---|---|---|---|
| **OTP request** | per-phone | 3 per 10 minutes, 5 per hour, with a 60-second cooldown between two sends | `429 OTP_RATE_LIMITED` + `retry_after` |
| **OTP request** | per-IP | 10 per hour (anti distributed abuse) | `429` |
| **OTP verify** | per-phone | 5 attempts within the window of the same code + 10 per 10 minutes | delete code/temporary lock, `429`/`OTP_TOO_MANY_ATTEMPTS` |
| **Review create** | per-user | 5 per hour, 20 per day | `429 REVIEW_RATE_LIMITED` |
| **Vendor submission** | per-user | 3 per hour, 10 per day | `429 SUBMISSION_RATE_LIMITED` |
| **Vote (review-vote)** | per-user | 30 per minute, 300 per hour | `429` |
| **Report** | per-user | 5 per hour, 20 per day | `429 REPORT_RATE_LIMITED` |
| **Media presign/upload** | per-user | 20 per hour | `429` |
| **Chatbot prompt** | per-user/session | 10 per hour | `429` |
| **Global API (authenticated)** | per-user | 300 per minute (sane default) | `429 RATE_LIMITED` |
| **Global API (anon)** | per-IP | 100 per minute | `429` |

- The 429 response includes the standard `Retry-After` header and, in the envelope, `error.details.retry_after`.
- The limits are configurable from env so they can be tuned without a deploy.

---

## 14. Security, Spam, Validation, Error Handling

Full security/privacy/moderation details are in [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md). Backend-level summary:

### 14.1 Security Concerns (MVP level)

- **Private phone number** (reference section 4.5): never in any public response (`@Exclude` in the DTO + global serializer review). Visible only in `me` and admin.
- **Helmet** (security headers), **CORS** restricted to allowed domains (`jairo.app`, `admin.jairo.app`).
- **Secure JWT:** secret/key from env (not hardcoded), explicit algorithm (preventing `alg=none`).
- **SQL injection:** Prisma parametrized; `$queryRaw` queries only with parameter binding (never string interpolation).
- **IDOR:** PK = non-enumerable UUID v7 (reference section 5); service-based ownership checks.
- **Soft-delete global filter:** the Prisma extension guarantees `deleted_at IS NULL` is not forgotten.
- **Secrets management:** all credentials (Kavenegar, ArvanCloud, DB, JWT) from env/secret store.

### 14.2 Spam Prevention (MVP level — no complex algorithm, fitting the domain)

- **Moderation first** for reviews and submissions (the most important spam barrier — reference section 4.1).
- **Rate limiting** (section 13) on all content-creation points.
- **Unique constraints** against duplication: one vote per (review,user), one save per (user,vendor), one duplicate submission with geo/name detection.
- **Reputation only from approved sources** (reference section 4.7) ⇒ unapproved spam earns no score.
- **Dismissing a baseless report** with no score ⇒ anti gaming.
- **Minimum review length/quality** (light validation: minimum characters, mandatory rating) and **honeypot/captcha** only if needed (next phase, not MVP).

### 14.3 Data Validation (class-validator + DTO)

- Every input is a DTO with `class-validator` decorators (`@IsString`, `@Length`, `@IsEnum`, `@IsInt`, `@Min/@Max`, `@IsUUID`, `@IsLatLong`, etc.).
- **Global `ValidationPipe`** with `whitelist: true` (strip unknown fields), `forbidNonWhitelisted: true` (reject extra fields), `transform: true` (type conversion), `forbidUnknownValues: true`.
- Enums are validated only with the reference whitelist (section 3); values `rating 1–5`, `price_range 1–4`, `profile_completion 0–100` have defense-in-depth with DB-level CHECK.
- Schema sharing with the frontend: shared types are generated from an internal package or a Zod schema (frontend from Zod, backend from DTO; the enum source is one).

### 14.4 Error Handling (error codes, i18n)

- **Global ExceptionFilter** normalizes all exceptions to the envelope of section 3.4.
- **Stable error codes** (examples): `VALIDATION_FAILED`, `UNAUTHENTICATED`, `FORBIDDEN_ROLE`, `RESOURCE_NOT_FOUND`, `RESOURCE_CONFLICT`, `INVALID_PHONE_NUMBER`, `OTP_RATE_LIMITED`, `OTP_EXPIRED`, `OTP_INVALID`, `OTP_TOO_MANY_ATTEMPTS`, `REFRESH_TOKEN_INVALID`, `ACCOUNT_BANNED`, `ACCOUNT_SUSPENDED`, `REVIEW_SELF_VOTE_FORBIDDEN`, `REVIEW_NOT_VOTABLE`, `REVIEW_RATE_LIMITED`, `SUBMISSION_RATE_LIMITED`, `REPORT_RATE_LIMITED`, `RATE_LIMITED`, `UPLOAD_INVALID_TYPE`, `UPLOAD_TOO_LARGE`, `INTERNAL_ERROR`.
- **i18n:** messages are resolved from `i18n/fa.json` based on `code` (brand tone reference section 7: friendly, polite, non-offensive). The structure is ready for adding a second language; the MVP is Persian only.
- Custom domain exceptions (`extends HttpException`) are thrown with a specific `code`; the filter maps them.

---

## 15. Complete List of API Endpoints

> All under the prefix **`/api/v1`**. Auth column: `Public` (no token) / `Auth` (any logged-in user) / `Owner` (resource owner) / `Admin` / `SuperAdmin`. `OptionalAuth` means public but, if logged in, personalization fields (`is_saved`, `my_vote`, ...) are added. Payloads are `snake_case`.

### 15.1 Auth (`AuthModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| POST | `/auth/otp/request` | Public | Request OTP sending | `{phone_number}` → `{request_id, expires_in, resend_after}` |
| POST | `/auth/otp/verify` | Public | Verify OTP and login/signup | `{phone_number, code}` → `{access_token, expires_in, refresh_token, user, is_new_user, onboarding_required}` |
| POST | `/auth/token/refresh` | Public (refresh) | Token rotation | `{refresh_token}` → `{access_token, expires_in, refresh_token}` |
| POST | `/auth/logout` | Auth | Revoke a single session | `{refresh_token}` → `{success}` |
| POST | `/auth/logout-all` | Auth | Revoke all sessions | `—` → `{success}` |

### 15.2 Users and Me (`UsersModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| GET | `/me` | Auth | My full profile (including phone, reputation, badges, profile_completion) | `—` → `{user}` |
| PATCH | `/me` | Auth | Edit profile (display_name, username, bio, age_range, neighborhood, occupation, avatar_media_id) ⇒ recompute profile_completion, event `profile.completed` | `{...fields}` → `{user}` |
| GET | `/me/interests` | Auth | My interests | `—` → `[interest]` |
| PUT | `/me/interests` | Auth | Replace interests (onboarding) | `{interest_ids:[]}` → `[interest]` |
| GET | `/me/badges` | Auth | My badges (+`is_seen`) | `—` → `[user_badge]` |
| POST | `/me/badges/seen` | Auth | Mark badges as seen | `{badge_ids:[]}` → `{success}` |
| GET | `/me/reviews` | Auth | My reviews (all statuses) | query → `[review]` |
| GET | `/me/saved-vendors` | Auth | Saved vendors | query → `[vendor]` |
| GET | `/me/saved-collections` | Auth | Saved collections | query → `[collection]` |
| GET | `/me/vendor-actions` | Auth | My "want to go"/"visited" | `?action_type=` → `[vendor]` |
| GET | `/me/submissions` | Auth | My vendor submissions + status | query → `[submission]` |
| GET | `/me/reports` | Auth | My reports + status | query → `[report]` |
| GET | `/users/:username` | OptionalAuth | A user's public profile (without phone; display_name, bio, reputation, rank, badges, approved reviews) | `—` → `{public_profile}` |

### 15.3 Vendors (`VendorsModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| GET | `/vendors` | OptionalAuth | List/feed of active vendors with filter/sort/pagination | `?vendor_type=&neighborhood=&tags=&price_range=&q=&sort=&order=&limit=&cursor=` → `[vendor]` |
| GET | `/vendors/:slug` | OptionalAuth | Details of a vendor (+ tags, counters, `is_saved`, `my_action`) | `—` → `{vendor}` |
| GET | `/vendors/:id/menu` | OptionalAuth | Vendor menu | `—` → `[menu_item]` |
| GET | `/vendors/:id/reviews` | OptionalAuth | A vendor's approved reviews | `?sort=&order=&cursor=` → `[review]` |
| GET | `/vendors/:id/events` | OptionalAuth | A vendor's (current/upcoming) events | `?status=` → `[event]` |
| POST | `/vendors/:id/actions` | Auth | Set/change `want_to_go`/`visited` (upsert on `(user,vendor,action_type)`) | `{action_type}` → `{action}` |
| DELETE | `/vendors/:id/actions/:action_type` | Auth/Owner | Delete an action | `—` → `{success}` |
| POST | `/vendors/:id/save` | Auth | Save a vendor (idempotent) | `—` → `{saved:true, saves_count}` |
| DELETE | `/vendors/:id/save` | Auth/Owner | Remove save | `—` → `{saved:false}` |

> Creating/editing/deleting a vendor is only via the admin path or approving a submission (a vendor is not created directly by a regular user).

### 15.4 Reviews (`ReviewsModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| POST | `/reviews` | Auth | Submit a review (initial status `pending`) + review tags | `{vendor_id, rating(1-5), experience_type, text, visited_at?, tag_ids?:[]}` → `{review}` |
| GET | `/reviews/:id` | OptionalAuth | A single review (only approved for public; owner/admin see all) | `—` → `{review}` |
| PATCH | `/reviews/:id` | Owner | Edit your own review ⇒ reverts to `pending` (re-moderation) | `{rating?, text?, experience_type?, tag_ids?}` → `{review}` |
| DELETE | `/reviews/:id` | Owner/Admin | Soft delete a review (score rollback if it was approved) | `—` → `{success}` |

### 15.5 Review Votes (`VotesModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| PUT | `/reviews/:id/votes` | Auth | Set/change a vote (toggle helpful↔not_helpful; upsert on `(review,user)`; forbidden on your own review; only approved) | `{vote_type}` → `{review_id, my_vote, helpful_votes_count, not_helpful_votes_count}` |
| DELETE | `/reviews/:id/votes` | Auth/Owner | Remove your own vote (rollback delta) | `—` → `{review_id, my_vote:null, counts}` |
| GET | `/reviews/:id/votes/me` | Auth | My current vote on this review | `—` → `{my_vote}` |

### 15.6 Events (`EventsModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| GET | `/events` | OptionalAuth | List of events; default "current" (`status=active AND end_time>=now`) | `?status=current|upcoming|past&event_type=&vendor_id=&sort=&cursor=` → `[event]` |
| GET | `/events/:slug` | OptionalAuth | Event details (+ counters, `my_action`) | `—` → `{event}` |
| POST | `/events/:id/actions` | Auth | Set/change `interested`/`going`/`went` (upsert on `(user,event)` — one current action) | `{action_type}` → `{action, counts}` |
| DELETE | `/events/:id/actions` | Auth/Owner | Delete my action | `—` → `{success}` |

> Creating/editing an event in the MVP is admin only (reference: events.created_by is predominantly admin) — under `/admin`.

### 15.7 Collections (`CollectionsModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| GET | `/collections` | OptionalAuth | List of public collections; `?featured=true` for home | `?featured=&sort=&cursor=` → `[collection]` |
| GET | `/collections/:slug` | OptionalAuth | Collection details + vendors (with order and note) + `is_saved` | `—` → `{collection, vendors:[{vendor, sort_order, note}]}` |
| POST | `/collections/:id/save` | Auth | Save a collection (idempotent) | `—` → `{saved:true, saves_count}` |
| DELETE | `/collections/:id/save` | Auth/Owner | Remove save | `—` → `{saved:false}` |

> Creating/editing a collection and managing `collection_vendors` in the MVP is admin only — under `/admin`.

### 15.8 Map (`MapModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| GET | `/map/vendors` | OptionalAuth | Vendors within a radius or bbox (PostGIS `ST_DWithin`/bbox) for the map | `?lat=&lng=&radius_m=` or `?bbox=` `&vendor_type=&tags=` → `[{id,name,slug,vendor_type,location,avg_rating,hero}]` |
| GET | `/map/events` | OptionalAuth | Events that have coordinates within the bounds | `?bbox=&status=current` → `[event_pin]` |
| GET | `/map/geocode` | OptionalAuth | Persian geocode (proxy to Neshan) | `?q=<address>` → `[{label, lat, lng}]` |
| GET | `/map/reverse-geocode` | OptionalAuth | reverse geocode (address from coordinates) | `?lat=&lng=` → `{address, neighborhood}` |

> Geo queries use parametrized `$queryRaw` on `gist_*_location`; the map output is lightweight (without heavy fields) and cacheable.

### 15.9 Tags and Interests (`TagsModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| GET | `/tags` | Public | List of tags with a category filter | `?category=cuisine|vibe|occasion|feature|review_sentiment&q=` → `[tag]` |
| GET | `/tags/:slug` | Public | Tag details + usage count | `—` → `{tag}` |
| GET | `/interests` | Public | List of reference interests (onboarding) | `?category=` → `[interest]` |

### 15.10 Vendor Submissions (`SubmissionsModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| POST | `/vendor-submissions` | Auth | Suggest a new vendor (initial status `pending`) | `{name, vendor_type, address?, neighborhood?, location?, phone?, instagram_handle?, note?}` → `{submission}` |
| GET | `/vendor-submissions/:id` | Owner/Admin | Submission details + status + admin_note | `—` → `{submission}` |
| PATCH | `/vendor-submissions/:id` | Owner | Edit (only in `pending`/`needs_more_info`) ⇒ reverts to `pending` | `{...fields}` → `{submission}` |

> The review queue and approve/reject/duplicate/needs_more_info are under `/admin`.

### 15.11 Reports (`ReportsModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| POST | `/reports` | Auth | Polymorphic report on an entity (initial status `open`) | `{entity_type, entity_id, reason, details?}` → `{report}` |
| GET | `/reports/:id` | Owner/Admin | My report details + status | `—` → `{report}` |

> Handling (in_progress/resolve/dismiss + is_valid) is under `/admin`.

### 15.12 Chatbot Prompt Waitlist (`ChatbotModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| POST | `/chatbot/prompts` | OptionalAuth | Register a prompt for the future chatbot (`user_id` nullable for guests; `session_id` for guests); simple intent detection with rules/keywords, `suggested_collection_ids` | `{prompt_text, session_id?}` → `{prompt_id, detected_intent, suggested_collections:[...]}` |
| GET | `/chatbot/prompts/me` | Auth | My registered prompts | query → `[prompt]` |

> In the MVP it is "Coming Soon": it does not give a real AI response, only registration + simple intent + a relevant collection suggestion (training data — reference section 5).

### 15.13 Reputation and Leaderboard (`ReputationModule`)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| GET | `/leaderboard` | OptionalAuth | Overall or weekly leaderboard (Redis cache) | `?period=all|weekly&limit=` → `[{rank, user_public, score}]` |
| GET | `/me/reputation` | Auth | My score, rank, and ledger history | `?cursor=` → `{score, rank, ledger:[{delta, source_type, reason, created_at}]}` |
| GET | `/users/:username/reputation` | OptionalAuth | A user's public score and rank (without ledger details) | `—` → `{score, rank}` |

### 15.14 Media (`StorageModule` — shared endpoints)

| Method | Path | Auth | Description | Request → Response |
|---|---|---|---|---|
| POST | `/media/presign` | Auth | Get a presigned PUT URL (after type/size/owner_type validation) | `{owner_type, mime_type, file_size}` → `{upload_url, storage_key, expires_in}` |
| POST | `/media/confirm` | Auth | Confirm the upload and create `media_assets` | `{storage_key, owner_type, owner_id?, alt?, width?, height?}` → `{media}` |
| DELETE | `/media/:id` | Owner/Admin | Soft delete media (the file is removed by a job) | `—` → `{success}` |

### 15.15 Admin (`AdminModule`) — Summary (details in doc 8)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/admin/reviews?status=pending` | Admin | Review moderation queue (offset pagination) |
| POST | `/admin/reviews/:id/approve` | Admin | Approve a review (+10 reputation, counters, badge eval, audit) |
| POST | `/admin/reviews/:id/reject` | Admin | Reject a review (`rejection_reason` mandatory, audit) |
| POST | `/admin/reviews/:id/flag` | Admin | Flag a review |
| GET | `/admin/vendor-submissions?status=pending` | Admin | Submissions queue |
| POST | `/admin/vendor-submissions/:id/approve` | Admin | Approve ⇒ create vendor + 25 reputation + audit |
| POST | `/admin/vendor-submissions/:id/reject` | Admin | Reject (`admin_note` mandatory) |
| POST | `/admin/vendor-submissions/:id/duplicate` | Admin | Mark duplicate (`duplicate_of_vendor_id`) |
| POST | `/admin/vendor-submissions/:id/request-info` | Admin | `needs_more_info` |
| GET | `/admin/reports?status=open` | Admin | Reports queue |
| POST | `/admin/reports/:id/assign` | Admin | `in_progress` |
| POST | `/admin/reports/:id/resolve` | Admin | Resolve (`is_valid`; if valid ⇒ +5 reputation for the reporter) |
| POST | `/admin/reports/:id/dismiss` | Admin | Dismiss a report (no score) |
| POST | `/admin/vendors` | Admin | Create a vendor |
| PATCH | `/admin/vendors/:id` | Admin | Edit a vendor |
| POST | `/admin/vendors/:id/archive` | Admin | archive (soft delete) |
| POST | `/admin/vendors/merge` | Admin | Merge duplicate → canonical |
| POST/PATCH | `/admin/vendors/:id/menu` | Admin | Manage the menu |
| POST/PATCH/DELETE | `/admin/collections...` | Admin | Create/edit a collection + manage `collection_vendors` (order/note) |
| POST/PATCH | `/admin/events...` | Admin | Create/edit an event |
| POST/PATCH/DELETE | `/admin/tags`, `/admin/interests`, `/admin/badges` | Admin | Manage reference data |
| GET | `/admin/users?status=&q=` | Admin | List/search users |
| POST | `/admin/users/:id/ban` | SuperAdmin | ban (+ revoke all refreshes, audit) |
| POST | `/admin/users/:id/suspend` | Admin | Temporary suspend |
| POST | `/admin/users/:id/unsuspend` | Admin | Unsuspend |
| POST | `/admin/reputation/adjust` | SuperAdmin | manual adjust (ledger `manual_adjust`, `created_by`, audit) |
| POST | `/admin/reputation/recompute` | SuperAdmin | Full recompute (job) |
| GET | `/admin/audit-logs?entity_type=&entity_id=&admin_id=` | Admin | View the audit trail |
| POST | `/admin/admins` | SuperAdmin | Create/promote an admin |

---

> **Summary:** This architecture defines a NestJS modular monolith with versioned REST (`/api/v1`), a uniform response/error envelope, OTP authentication (Kavenegar) + short-lived JWT + rotating stateful refresh, three-role RBAC with service-based ownership, moderation state machines with event-driven reputation side-effects on `reputation_ledger`, BullMQ background jobs (reputation/badge/rank/leaderboard/event-expiry/reconcile/orphan-cleanup), presigned uploads to ArvanCloud, a complete audit trail in `admin_audit_logs`, and Redis-based rate limiting. All names, enums, the reputation formula, and business rules are exactly aligned with [`00-shared-conventions.md`](./00-shared-conventions.md) and [`05-database-schema-erd.md`](./05-database-schema-erd.md); security/moderation is completed in [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md) and the admin panel in [`08-admin-panel.md`](./08-admin-panel.md).
