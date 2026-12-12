# 00 — Jairo Shared Conventions (Single Source of Truth)

> This document is the "canonical reference" for all other documents. Every enum, table name, status, formula, and technical decision used in the PRD / DB / Backend / Frontend / Admin / Analytics documents **must** be consistent with this file. If you find a contradiction anywhere, this file takes precedence.

Version: `v1.0 (MVP)` — Date: 1405/04 (June 2026) — Scope: Tehran only.

> ### ⚠️ Ratified implementation deviations (2026-08)
>
> This document was written before implementation. Four decisions below were **deliberately changed during the build and are now ratified** — the code is correct and this document is amended, not the other way round. Rationale for each is in [`IMPLEMENTATION_NOTES.md`](../IMPLEMENTATION_NOTES.md).
>
> | Canon said | Implementation | Status |
> |---|---|---|
> | Backend = **NestJS**, separate service (§5) | **Next.js 15 App Router + Route Handlers** under `/api/v1`, same app | ✅ Ratified. Internal layering (`lib/` infra → `server/` domain → `app/api/v1` transport) keeps a later extraction mechanical. |
> | Admin = **separate app** on `admin.jairo.app` (§5) | `/admin` route group **inside the same app**, RBAC enforced server-side | ✅ Ratified for MVP. One deploy, shared types; revisit if admin ever needs a different security boundary. |
> | Enums = **TEXT + CHECK** (§3, D-14) | **Native Postgres/Prisma enums** | ✅ Ratified. End-to-end type safety; adding a value costs one migration. |
> | Map = **Neshan** (§5, D-2) | **Leaflet + free keyless OpenStreetMap tiles** (Carto dropped 2026-12: now requires a key); no Google, no key, no geocoding/routing | ✅ Ratified for MVP. Provider abstraction in `src/components/map/provider.ts` keeps a Neshan/Map.ir migration to a single entry. |
>
> Everything else in this document — entity names, enum *values*, business rules, the reputation formula, and badge conditions — remains authoritative and is implemented as written.

---

## 1. Product Summary (one line)

Jairo is a **community-driven web app for discovering Tehran's food experiences** (restaurants, cafes, fast food, juice/ice cream). The MVP launches without a real chatbot (just Coming Soon + prompt logging), and its goal is to build a user base, collect proprietary experience-driven data, and prepare the infrastructure for future AI.

The product's golden rule: **"Jairo is not a directory; it's a community of experiences."** Every feature must either generate a "real experience," make "discovery" easier, or reward "participation."

---

## 2. Glossary and Entity Names (Canonical Names)

Entity name (singular, PascalCase in prose), table name (plural, snake_case), and API route name (plural, kebab-case):

| Entity | DB Table | API Resource | Description |
|---|---|---|---|
| User | `users` | `/users` | End user |
| Interest | `interests` | `/interests` | Reference list of interests |
| UserInterest | `user_interests` | — (nested) | User↔interest relation |
| Vendor | `vendors` | `/vendors` | Place (restaurant/cafe/...) |
| Tag | `tags` | `/tags` | Tag (categorized) |
| VendorTag | `vendor_tags` | — | Vendor↔tag relation |
| MenuItem | `menu_items` | `/vendors/:id/menu` | Menu item |
| Review | `reviews` | `/reviews` | Experience-driven review |
| ReviewTag | `review_tags` | — | Review↔tag relation |
| ReviewVote | `review_votes` | `/reviews/:id/votes` | Helpful/not-helpful vote |
| Event | `events` | `/events` | Event |
| EventUserAction | `event_user_actions` | `/events/:id/actions` | interested/going/went |
| Collection | `collections` | `/collections` | Curated collection |
| CollectionVendor | `collection_vendors` | — | Relation + ordering |
| SavedVendor | `saved_vendors` | `/me/saved-vendors` | Saved vendor |
| SavedCollection | `saved_collections` | `/me/saved-collections` | Saved collection |
| UserVendorAction | `user_vendor_actions` | `/vendors/:id/actions` | want_to_go / visited |
| VendorSubmission | `vendor_submissions` | `/vendor-submissions` | Vendor suggested by a user |
| Report | `reports` | `/reports` | Problem report |
| ChatbotPromptWaitlist | `chatbot_prompts` | `/chatbot/prompts` | Prompt logged for the future chatbot |
| Badge | `badges` | `/badges` | Badge definition |
| UserBadge | `user_badges` | — (nested in profile) | Earned badges |
| ReputationLedger | `reputation_ledger` | — (admin) | Ledger of reputation changes (new entity — section 6) |
| AdminAuditLog | `admin_audit_logs` | — (admin) | Log of admin changes (new entity — section 6) |
| AnalyticsEvent | `analytics_events` | — | (optional; preferably PostHog) |

**Naming convention:**
- Tables: `snake_case` plural. Columns: `snake_case`.
- Primary key: `id` of type `BIGINT` (or `UUID` — section 5). Foreign key: `<entity>_id`.
- API route: `/api/v1/<plural-kebab>`. Payload fields in the API: `snake_case` (aligned with the DB; the frontend maps them when needed).
- Timestamps: `created_at`, `updated_at` (and `deleted_at` for soft delete) of type `TIMESTAMPTZ`.

---

## 3. Enums (Authoritative Reference)

All enum **values** below are authoritative and lowercase snake_case.

> **Storage (ratified 2026-08):** implemented as **native Postgres enums**, not `TEXT + CHECK` as originally specified (see the ratified-deviations table at the top). The values are identical either way; only the storage mechanism changed.

### vendor_type
`restaurant` | `cafe` | `fast_food` | `juice_ice_cream`

### vendor_status
`active` | `inactive` | `closed` | `archived`
(Approved, displayable vendors = `active`. `closed` = permanently shut down. `archived` = logical soft delete by an admin.)

### review_experience_type
`dine_in` (went in person) | `order` (ordered delivery) | `date` (for a date) | `gathering` (get-together) | `football` (watching football) | `mafia` (Mafia game) | `work_meeting` (work/meeting) | `breakfast` (breakfast) | `birthday` (birthday) | `other` (other)

### review_status
`pending` | `approved` | `rejected` | `flagged` | `deleted`
(Default after submission = `pending`. Only `approved` is shown publicly.)

### review_vote_type
`helpful` (it was helpful) | `not_helpful` (it was not helpful)

### event_type
`football` | `mafia` | `music` | `discount` | `occasion` | `special_menu` | `tasting` | `gathering`

### event_status
`draft` | `active` | `ended` | `cancelled` | `inactive`
(Computing "ongoing/ended" is a combination of `status` and `end_time` — section 4.)

### event_user_action_type
`interested` | `going` | `went`

### user_vendor_action_type
`want_to_go` | `visited`
(Saving a vendor lives in the separate `saved_vendors` table, not as an action.)

### vendor_submission_status
`pending` | `approved` | `rejected` | `duplicate` | `needs_more_info`

### report_entity_type
`vendor` | `review` | `event` | `collection` | `tag`

### report_reason
`wrong_info` | `closed_place` | `wrong_address` | `wrong_tag` | `inappropriate_review` | `wrong_event` | `inappropriate_content`

### report_status
`open` | `in_progress` | `resolved` | `dismissed`

### user_status
`active` | `suspended` | `banned` | `deleted`

### user_role
`user` | `admin` | `super_admin`
(MVP has only these three roles. `super_admin` can create admins and manually adjust reputation.)

### tag_category
`cuisine` (type of food: burger, pizza, coffee, breakfast, ...) | `vibe` (cozy, busy, upscale, budget-friendly) | `occasion` (date, get-together, football, Mafia, birthday) | `feature` (Wi-Fi, outdoor seating, parking, good for work) | `review_sentiment` (ready-made review tags: was delicious, was pricey, I'll go again, ...)

### interest_category
`general` (music, film, sports, books, games, technology, art) | `food` (burger, pizza, cafe, coffee, Iranian food, ice cream, breakfast) | `vibe` (cozy, busy, upscale, budget-friendly, date, football, Mafia) | `neighborhood` (Tehran neighborhoods)

### chatbot_intent (nullable — simply detectable with rules/keywords)
`find_date_spot` | `find_football_spot` | `find_mafia_spot` | `find_cheap_spot` | `find_cafe` | `find_burger` | `find_breakfast` | `find_gathering` | `general` | `unknown`

---

## 4. Authoritative Business Rules

These rules must be applied identically in the PRD, Backend, and Admin:

1. **Moderation first:** Every `Review` and every `VendorSubmission` requires admin approval before being shown publicly. The initial status is `pending`.
2. **Voting on a review:**
   - Logged-in users only.
   - A user **cannot** vote on their own review (`review.user_id != voter.user_id`).
   - Each user has only **one** active vote per review (unique constraint on `(review_id, user_id)`).
   - **The vote is changeable** (toggle/switch between helpful and not_helpful; MVP decision). Changing a vote updates the reputation ledger of the review's owner.
   - Voting is only possible on `approved` reviews.
3. **Want to go / went / save:** Logged-in only. Each user has at most one record of each `action_type` per vendor (unique on `(user_id, vendor_id, action_type)`). `visited` and `want_to_go` are not mutually exclusive, but the UI suggests that registering "went" should remove "want to go."
4. **"Ongoing" event:** `status = active` and `end_time >= now()`. "Ended": `status = ended` or `end_time < now()`.
5. **The mobile number is private** and is never returned in public API responses (security section).
6. **soft delete** for `users`, `vendors`, `reviews`, `events`, `collections` using the `deleted_at` column. Deleted records are filtered out of public queries.
7. **Reputation increases only from approved sources** (approved review, approved submission, report approved-as-valid).

### Reputation Formula (authoritative MVP)

```
reputation_score =
    (approved_reviews_count        × 10)
  + (helpful_votes_received        ×  3)
  - (not_helpful_votes_received    ×  1)
  + (approved_submissions_count    × 25)
  + (valid_reports_count           ×  5)
```

- The score is never displayed as negative: `max(0, score)`.
- Computed in an **event-driven** way (each event produces a row in `reputation_ledger` with a `delta` and `reason`) + the ability for an admin to perform a **full recalculation**.
- `rank` = the user's position based on `reputation_score` (computed periodically by a background job; Backend section). The weekly leaderboard = the sum of ledger `delta`s over the last 7 days.

### Badges — Authoritative Activation Conditions

| Name (fa) | slug | condition_type | condition_value | Description |
|---|---|---|---|---|
| تازه‌وارد (Newcomer) | `newcomer` | `profile_completed` | 1 | After completing onboarding |
| شکمو فعال (Active Foodie) | `active_foodie` | `approved_reviews_count` | 10 | 10 approved reviews |
| منتقد قابل اعتماد (Trusted Critic) | `trusted_critic` | `helpful_votes_received` | 50 | 50 helpful votes received |
| برگرشناس (Burger Expert) | `burger_expert` | `approved_reviews_with_tag:burger` | 5 | 5 approved reviews on a vendor with the burger tag |
| کافه‌گرد (Cafe Hopper) | `cafe_hopper` | `approved_reviews_on_type:cafe` | 10 | 10 approved reviews on cafes |
| کشف‌کننده (Discoverer) | `discoverer` | `approved_submissions_count` | 3 | 3 approved vendors |
| ایونت‌باز (Event Goer) | `event_goer` | `events_attended_count` | 5 | 5 events with a going/went action |
| راهنمای تهران (Tehran Guide) | `tehran_guide` | `reputation_score` | 1000 | Reputation score of 1000+ |

`condition_type` is stored as an extensible string (the parameter after `:` is an additional filter). Badge evaluation runs in a background job after each reputation event.

### Profile Completion Score
A percentage from 0–100 based on field weights:
- Verified mobile number (required, prerequisite) — baseline
- Name/display name: 20%
- Age range: 10%
- City: 10%
- At least 3 interests: 30%
- Food interests + vibe: 20%
- Job/neighborhood (optional): 10%
Reaching 100% → the "تازه‌وارد" (Newcomer) badge + an encouraging reward (e.g., display in the leaderboard tooltip). Profile completion does not add directly to reputation (to prevent gaming), but it does provide soft gating for some features.

---

## 5. Authoritative Technical Decisions (Tech Stack)

These decisions were made by the CTO and are assumed identically across Backend/Frontend/DB. Full rationale is in documents 6 and 7.

| Layer | MVP Choice | Brief Rationale | Future Alternative |
|---|---|---|---|
| Database | **PostgreSQL 15 + PostGIS** | Geographic map search, strong relations, ready for `pgvector` (future AI) | — |
| ORM/migration | **Prisma** (or TypeORM) | type-safe, clean migrations | — |
| Backend | ~~NestJS~~ → **Next.js 15 Route Handlers** (`/api/v1`, same app) | Ratified 2026-08. One app, one deploy, shared Zod schemas/types; clean internal layering keeps a NestJS extraction mechanical | NestJS extraction if the API outgrows the web app |
| Cache / OTP / rate-limit | **Redis** | TTL for OTP, throttling, counters | — |
| Background jobs | **BullMQ (on Redis)** | reputation, badge, rank recompute, moderation hooks | — |
| Frontend | **Next.js 14+ (App Router) + React + TypeScript** | SSR/SSG for SEO of vendor/collection pages | — |
| Styling | **Tailwind CSS (RTL plugin)** | Speed, compatibility with the design system, RTL | — |
| Server state | **TanStack Query (React Query)** | caching, revalidation | — |
| Client state | **Zustand** | Lightweight for UI state (filters, modals) | — |
| Form/validation | **react-hook-form + Zod** | Sharing the schema with the backend | — |
| Map | ~~Neshan~~ → **Leaflet + free keyless OpenStreetMap raster tiles** | Ratified 2026-08. No key, no paid API, no geocoding/routing; coordinates come from our own DB. Google tiles explicitly removed | Neshan/Map.ir — one entry in `MAP_STYLES` |
| SMS/OTP | **Kavenegar** (or SMS.ir) | Implemented behind a `SmsProvider` seam (`src/lib/sms/`); OTP codes stored as keyed HMAC, never plaintext | SMS.ir — one file + one env value |
| File/image storage | **ArvanCloud Object Storage (S3-compatible)** | Domestic CDN, compatible with the S3 SDK | — |
| Auth | **JWT (short-lived access) + Refresh token** on phone+OTP | stateless, compatible with future mobile | — |
| Product analytics | **PostHog (self-hosted)** | event tracking, funnels, can be self-hosted | — |
| Admin Panel | ~~Separate app~~ → **`/admin` route group in the same app** + RBAC | Ratified 2026-08. Server-side RBAC gives the security boundary; one deploy | Separate app if a stricter network boundary is needed |
| Search | **Postgres Full-Text (FTS)** in Persian | Sufficient for MVP | Meilisearch/Elasticsearch |
| Deployment | Docker + (ArvanCloud / domestic infrastructure) | — | — |

**Primary key:** For the main public-URL tables (Vendor, Collection, Event) we use **`BIGINT` auto-increment + a unique `slug`** (clean URLs). For tables sensitive to enumeration (User), **`UUID`** is preferred. This final decision is settled in document 5 (DB); the suggested default: **UUID v7** for everything (both time-sortable and non-enumerable). A separate slug for SEO.

**Preparing for future AI (DB design requirement):**
- Review text, tags, experience_type, and chatbot prompts should all be stored structured and embeddable.
- A reserved `embedding vector` column (with `pgvector`) will be added to `reviews`, `vendors`, `chatbot_prompts` in phase 2; in the MVP, just keep the schema clean.
- Each `chatbot_prompt` should be stored with `detected_intent` and `suggested_collection_ids` so it becomes future training data.

---

## 6. Added Entities (Beyond the User List) and Why

| Entity | Why it's needed |
|---|---|
| **ReputationLedger** (`reputation_ledger`) | Event-driven computation, transparency of "why a score was given" in the admin panel, and recalculation. Without it, correcting/reviewing the score is impossible. Columns: `id, user_id, source_type (review_approved/vote_received/submission_approved/report_valid/manual_adjust), source_id, delta, reason, created_by(admin nullable), created_at`. |
| **AdminAuditLog** (`admin_audit_logs`) | Security requirement: logging every admin change (approve/reject/edit/ban/merge/manual score). Columns: `id, admin_id, action, entity_type, entity_id, before(jsonb), after(jsonb), note, created_at`. |
| **OtpRequest** (`otp_requests`) or Redis-only | For rate-limiting and auditing OTP sends. The MVP can be purely Redis; if auditing is needed, a lightweight table. |
| **MediaAsset** (`media_assets`) | Centralized management of images (vendor hero, collection, event) with `id, owner_type, owner_id, url, alt, sort_order`. Replaces scattered image fields and is ready for multiple images in the future. In the MVP it can be kept simple (a direct `hero_image` field) and left optional. |
| **Notification** (future) | Out of scope for the MVP; only in the roadmap. |

These are fully defined in document 5 (DB).

---

## 7. Brand Tone and Language (Tone)

- **Personality:** Friendly, practical, trustworthy, a bit blunt and casual — like a foodie friend who knows Tehran well. **Never** insulting, demeaning, or negative toward vendors/users.
- **Language:** Polite colloquial Persian in the UI («بریم ببینیم کجا خوبه؟» / "Let's go see where's good?"). Buttons are short and action-oriented: «ذخیره» (Save), «می‌خوام برم» (Want to go), «رفتم» (Went), «ثبت تجربه» (Log experience).
- **Numbers/dates:** Persian digits in the UI, Shamsi (Jalali) dates. In the DB everything is ISO/Gregorian + UTC.
- **Full RTL**; technical names (entity, API, DB field) remain in English.

---

## 8. Documentation File Structure (Index)

```
docs/
├── 00-shared-conventions.md           ← (this file, the reference)
├── 01-product-strategy-prd.md
├── 02-user-flows-ux.md
├── 03-wireframes.md
├── 04-design-system.md
├── 05-database-schema-erd.md
├── 06-backend-architecture.md
├── 07-frontend-architecture.md
├── 08-admin-panel.md
├── 09-analytics-tracking.md
├── 10-security-privacy-moderation.md
├── 11-roadmap-release-plan.md
└── 12-open-questions-decisions.md
```

Each document references this file and, when needed, the other documents. Every decision that requires stakeholder approval is listed in `12-open-questions-decisions.md`.
