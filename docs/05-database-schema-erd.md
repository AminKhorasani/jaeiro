# 05 — Jairo Database Design & ERD (Database Schema & ERD)

> Purpose: This document defines the complete, precise, and implementable design of Jairo's MVP database — in a way that the backend team can build `schema.prisma` and the migrations directly from it. This file is a **subset of** [`00-shared-conventions.md`](./00-shared-conventions.md); every table name, enum, status, and business rule is taken exactly from that reference, and nothing contradictory has been introduced. The application-layer details (services, queues, repositories, transaction boundaries) are covered in [`06-backend-architecture.md`](./06-backend-architecture.md); here we cover only the data layer.

Version: `v1.0 (MVP)` — Scope: Tehran only — Engine: **PostgreSQL 15 + PostGIS** — ORM: **Prisma**.

---

## Table of Contents

1. [Overview and Text ERD](#۱-مرور-کلی-و-erd-متنی)
2. [Design Principles](#۲-اصول-طراحی-design-principles)
3. [Complete Table Definitions](#۳-تعریف-کامل-جدولها)
4. [Key Notes (Geo / Unique / Denormalized / FTS / pgvector)](#۴-نکات-مهم-تخصصی)
5. [Soft Delete, Timestamps, and Status](#۵-soft-delete-timestamps-status)
6. [Indexing Strategy](#۶-استراتژی-indexing-کلی)
7. [Scalability and Migration](#۷-scalability-و-migration)
8. [Added Helper Tables and Rationale](#۸-جدولهای-کمکی-اضافهشده)

---

## 1. Overview and Text ERD

### Logical Domains (Bounded Contexts)

For readability, we group the 25+ tables into 7 logical clusters (this is purely a conceptual grouping; all reside in a single Postgres database):

| Cluster | Tables |
|---|---|
| **Identity** | `users`, `interests`, `user_interests` |
| **Catalog (core content)** | `vendors`, `tags`, `vendor_tags`, `menu_items`, `media_assets` |
| **Experience (experience-driven)** | `reviews`, `review_tags`, `review_votes` |
| **Events** | `events`, `event_user_actions` |
| **Curation & Save** | `collections`, `collection_vendors`, `saved_vendors`, `saved_collections`, `user_vendor_actions` |
| **Trust & Moderation** | `vendor_submissions`, `reports`, `admin_audit_logs` |
| **Gamification & Growth** | `badges`, `user_badges`, `reputation_ledger`, `chatbot_prompts` |

### ERD Notation

- `1 ──< N` : one-to-many (the `<` side is the many side).
- `N >──< M` : many-to-many (via an intermediate/join table).
- `1 ──o< N` : optional one-to-many (nullable FK).
- Text inside `[...]` : the join table of a many-to-many relationship.

### Text Relationship Diagram

```text
                                  ┌──────────────────────────────────────────┐
                                  │                  users                    │
                                  │  (PK id UUIDv7) — هسته‌ی Identity           │
                                  └──────────────────────────────────────────┘
        user_interests                     │ │ │ │ │ │ │ │ │ │ │ │ │ │
   users 1 ──< user_interests >── 1 interests   │ │ │ │ │ │ │ │ │ │ │ │ │
   (N >──< M از طریق [user_interests])           │ │ │ │ │ │ │ │ │ │ │ │ │
                                                 │ │ │ │ │ │ │ │ │ │ │ │ │
   users 1 ──< reviews                  ─────────┘ │ │ │ │ │ │ │ │ │ │ │ │   (review.user_id)
   users 1 ──< review_votes             ───────────┘ │ │ │ │ │ │ │ │ │ │ │   (voter)
   users 1 ──< user_vendor_actions      ─────────────┘ │ │ │ │ │ │ │ │ │ │
   users 1 ──< saved_vendors            ───────────────┘ │ │ │ │ │ │ │ │ │
   users 1 ──< saved_collections        ─────────────────┘ │ │ │ │ │ │ │ │
   users 1 ──< event_user_actions       ───────────────────┘ │ │ │ │ │ │ │
   users 1 ──< vendor_submissions       ─────────────────────┘ │ │ │ │ │ │   (submitter)
   users 1 ──< reports                  ───────────────────────┘ │ │ │ │ │   (reporter)
   users 1 ──< chatbot_prompts (o)      ─────────────────────────┘ │ │ │ │   (nullable مهمان)
   users 1 ──< user_badges >── 1 badges ───────────────────────────┘ │ │ │   (N >──< M)
   users 1 ──< reputation_ledger        ─────────────────────────────┘ │ │   (subject)
   users 1 ──< admin_audit_logs         ───────────────────────────────┘ │   (admin)
   users 1 ──< collections (o)          ─────────────────────────────────┘   (created_by, nullable)


   ┌─────────────────────────── Catalog ───────────────────────────┐

   vendors 1 ──< menu_items
   vendors 1 ──< reviews
   vendors 1 ──< vendor_tags >── 1 tags          (N >──< M از طریق [vendor_tags])
   vendors 1 ──< user_vendor_actions
   vendors 1 ──< saved_vendors
   vendors 1 ──< collection_vendors >── 1 collections   (N >──< M از طریق [collection_vendors])
   vendors 1 ──< events (o)                       (event.vendor_id nullable)
   vendors 1 ──o< vendor_submissions              (submission.created_vendor_id nullable پس از approve)
   vendors 1 ──< media_assets (polymorphic owner_type='vendor')

   tags    1 ──< vendor_tags
   tags    1 ──< review_tags                      (تگ‌های review_sentiment و ...)


   ┌─────────────────────────── Experience ────────────────────────┐

   reviews 1 ──< review_votes
   reviews 1 ──< review_tags >── 1 tags           (N >──< M از طریق [review_tags])
   reviews N >── 1 vendors                        (review.vendor_id)
   reviews N >── 1 users                          (review.user_id)


   ┌─────────────────────────── Events ────────────────────────────┐

   events  1 ──< event_user_actions
   events  N >── 1 vendors (o)                     (event.vendor_id nullable)
   events  1 ──< media_assets (owner_type='event')


   ┌─────────────────────── Curation & Save ───────────────────────┐

   collections 1 ──< collection_vendors >── 1 vendors   (N >──< M، با sort_order)
   collections 1 ──< saved_collections
   collections 1 ──< media_assets (owner_type='collection')


   ┌─────────────────────── Trust & Moderation ────────────────────┐

   reports N >── 1 users (reporter)
   reports → (entity_type, entity_id) polymorphic به vendors/reviews/events/collections/tags
            (FK نرم — بدون FK سخت، چون چندریختی است؛ بخش ۸)

   vendor_submissions N >── 1 users (submitter)
   vendor_submissions N >── o1 vendors (created_vendor_id بعد از approve)
   vendor_submissions N >── o1 users (reviewed_by_admin_id)

   admin_audit_logs N >── 1 users (admin_id)
   admin_audit_logs → (entity_type, entity_id) polymorphic (FK نرم)


   ┌─────────────────── Gamification & Growth ─────────────────────┐

   badges 1 ──< user_badges >── 1 users           (N >──< M از طریق [user_badges])
   reputation_ledger N >── 1 users (subject)
   reputation_ledger N >── o1 users (created_by admin، nullable)
   chatbot_prompts   N >── o1 users (nullable برای مهمان)
```

### Cardinality Summary (reference table)

| Relationship | Type | Join Table | Join Unique Key |
|---|---|---|---|
| User ↔ Interest | N–M | `user_interests` | `(user_id, interest_id)` |
| Vendor ↔ Tag | N–M | `vendor_tags` | `(vendor_id, tag_id)` |
| Review ↔ Tag | N–M | `review_tags` | `(review_id, tag_id)` |
| Collection ↔ Vendor | N–M | `collection_vendors` | `(collection_id, vendor_id)` |
| User ↔ Badge | N–M | `user_badges` | `(user_id, badge_id)` |
| User → Review | 1–N | — | — |
| Vendor → Review | 1–N | — | — |
| Review → ReviewVote | 1–N | — | `(review_id, user_id)` unique |
| User → SavedVendor → Vendor | N–M | `saved_vendors` | `(user_id, vendor_id)` |
| User → SavedCollection → Collection | N–M | `saved_collections` | `(user_id, collection_id)` |
| User → UserVendorAction → Vendor | N–M | `user_vendor_actions` | `(user_id, vendor_id, action_type)` |
| User → EventUserAction → Event | N–M | `event_user_actions` | `(user_id, event_id)` |
| Vendor → MenuItem | 1–N | — | — |
| (Vendor/Event/Collection) → MediaAsset | 1–N polymorphic | — | `(owner_type, owner_id, sort_order)` |
| User → ReputationLedger | 1–N | — | — |
| Admin(User) → AdminAuditLog | 1–N | — | — |

---

## 2. Design Principles

### 2.1 Primary Key Choice

**Final CTO decision: all tables use `UUID v7` as the PK.**

In Section 5 of the reference, two options were proposed (BIGINT for public-URL, UUID for sensitive). The definitive decision of this document is to **standardize on UUID v7**, for these reasons:

- **Time ordering:** UUID v7 includes a timestamp in its first 48 bits; therefore, unlike UUID v4, its B-Tree index is nearly append-only and does not suffer from index fragmentation / random insert problems (performing almost as well as BIGINT).
- **Non-enumerable:** the address `/users/<uuid>` or an API cannot discover other users/resources by incrementing by +1 (important for security and privacy — see `10-security`).
- **Uniformity:** not having two PK types makes the ORM code and FKs simpler and makes future merge / sharding easier.
- **Generation in the application or DB:** preferably generated on the application side (Prisma + the uuidv7 library) so that the identifier is available before insert; as a fallback, a DB function can be used (PostgreSQL 15 has no built-in `uuidv7()` function; so either an SQL function/extension such as `pg_uuidv7` is installed, or generation happens in the app — **MVP choice: generation in the application**).

> Prisma implementation: column type `@db.Uuid`, and `@default(dbgenerated("..."))` only if the extension is installed; otherwise assignment in the service layer.

**A separate `slug` for tables that have an SEO public page:** `vendors`, `collections`, `events`. Addresses take the form `/vendors/<slug>` (not the UUID) for SEO and readability. The `slug` is unique, lowercase, transliterated from the Persian/English alphabet + a short suffix to resolve collisions (e.g. `kababsara-vali-asr-7a3f`). Slug-generation details are in `06-backend`.

### 2.2 Naming Convention

- Tables: `snake_case` and **plural** (per Section 2 of the reference).
- Columns: `snake_case`. FK: `<entity>_id`. boolean: prefix `is_` / `has_` (such as `is_verified`).
- Denormalized counters: suffix `_count` (such as `reviews_count`).
- enums: a string column with a meaningful name (such as `vendor_type`, `status`).
- index: `idx_<table>_<columns>`; unique: `uq_<table>_<columns>`; FK: `fk_<table>_<ref>`; check: `chk_<table>_<rule>`.

### 2.3 Timestamps

- All timestamps are `TIMESTAMPTZ` (stored in UTC; conversion to the Jalali calendar happens only in the UI — per Section 7 of the reference).
- **All tables** have `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- Mutable tables have `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`, which is updated via Prisma `@updatedAt` (or a trigger).
- Append-only tables (such as `reputation_ledger`, `admin_audit_logs`; `review_votes` is not historical → only current) have only `created_at` (pay attention to the exceptions noted in each table).

### 2.4 enum: Postgres native enum or string?

**Decision: store as `TEXT/VARCHAR` with a `CHECK constraint` (i.e. "string + check"), not Postgres's native `CREATE TYPE ... AS ENUM`.**

Rationale (aligned with Section 3 of the reference, which says "everything as a string"):

| Criterion | Postgres native enum | TEXT + CHECK (chosen) |
|---|---|---|
| Adding a new value | `ALTER TYPE ... ADD VALUE`, which in older Postgres could not be inside a transaction, and **removing/reordering a value is hard** | only edit the CHECK constraint — high flexibility |
| Readability for AI/Export | requires a cast; sometimes ambiguous in a dump | raw and readable (important for future training data — Section 5 of the reference) |
| Prisma compatibility | Prisma maps the native enum, but enum migrations in Prisma are fragile | a plain string, Prisma `enum` at the app level + `@db.VarChar` |
| Extensibility (such as `condition_type` with a `:` parameter) | impossible without fixed values | fully possible |

**Final approach:** at the **application** level, a Prisma `enum` is defined (type-safety in TypeScript); at the **database** level, the column is of type `VARCHAR(N)` with `CHECK (col IN (...))`. This is the best of both worlds: type-safe in code, flexible in the DB. (Prisma allows an enum to be mapped to a string column; if the tooling is limited, we add the CHECK as a raw migration.)

> In the remainder of this document, we write enum column types as `VARCHAR(n) [enum:<enum_name>]`; that is, a string with a CHECK matching the enum from Section 3 of the reference.

### 2.5 Other Principles

- **PostGIS:** geographic coordinates with `geography(Point, 4326)`, not two separate float columns (Section 4.1).
- **JSONB** only for truly schemaless data (such as `before/after` in the audit log, or `meta`). We avoid JSONB for relational data.
- **NUMERIC for money and average rating** (not float) so as to avoid floating-point error.
- **NOT NULL by default**; nullable only with an explicit reason.
- **FK behavior** explicit for every relationship (RESTRICT / CASCADE / SET NULL) — specified for each table.

---

## 3. Complete Table Definitions

> In the column tables: `T` = TIMESTAMPTZ, `[enum:x]` = VARCHAR + CHECK matching the reference enum. All PKs are `UUID` (v7) unless otherwise noted.

---

### 3.1 `users`

The end user. Identity via mobile number + OTP. The mobile number is **private** and is never returned in the public API (Section 4.5 of the reference).

| Column | Postgres Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | (app uuidv7) | PK | identifier |
| `phone_number` | `VARCHAR(15)` | No | — | UQ | E.164 mobile (such as `+98912...`). **private** |
| `phone_verified_at` | `T` | Yes | NULL | | OTP verification time |
| `display_name` | `VARCHAR(60)` | Yes | NULL | | display name |
| `username` | `VARCHAR(30)` | Yes | NULL | UQ | optional username for the profile URL |
| `avatar_media_id` | `UUID` | Yes | NULL | FK→media_assets | profile photo |
| `bio` | `VARCHAR(280)` | Yes | NULL | | short bio |
| `age_range` | `VARCHAR(10)` | Yes | NULL | | age range (such as `25_34`) |
| `city` | `VARCHAR(50)` | Yes | `'tehran'` | | city (MVP: Tehran only) |
| `neighborhood` | `VARCHAR(60)` | Yes | NULL | | neighborhood |
| `occupation` | `VARCHAR(60)` | Yes | NULL | | occupation (optional) |
| `role` | `VARCHAR(15) [enum:user_role]` | No | `'user'` | | RBAC role |
| `status` | `VARCHAR(15) [enum:user_status]` | No | `'active'` | | account status |
| `reputation_score` | `INTEGER` | No | `0` | | reputation score (denormalized; source of truth = ledger) |
| `reputation_rank` | `INTEGER` | Yes | NULL | | rank (computed periodically by a job) |
| `profile_completion` | `SMALLINT` | No | `0` | | profile completion percentage 0–100 |
| `approved_reviews_count` | `INTEGER` | No | `0` | | denormalized counter (for badges/formulas) |
| `helpful_votes_received` | `INTEGER` | No | `0` | | denormalized |
| `not_helpful_votes_received` | `INTEGER` | No | `0` | | denormalized |
| `approved_submissions_count` | `INTEGER` | No | `0` | | denormalized |
| `valid_reports_count` | `INTEGER` | No | `0` | | denormalized |
| `last_login_at` | `T` | Yes | NULL | | last login |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |
| `deleted_at` | `T` | Yes | NULL | | soft delete |

**Indexes:**
- `uq_users_phone_number` UNIQUE on `phone_number`.
- `uq_users_username` UNIQUE on `lower(username)` (partial: `WHERE username IS NOT NULL AND deleted_at IS NULL`).
- `idx_users_reputation_score` on `reputation_score DESC` (leaderboard).
- `idx_users_status` on `status` (moderation/admin filter).
- `idx_users_created_at` on `created_at` (growth analytics).

**Constraints:**
- `chk_users_role` CHECK `role IN ('user','admin','super_admin')`.
- `chk_users_status` CHECK `status IN ('active','suspended','banned','deleted')`.
- `chk_users_profile_completion` CHECK `profile_completion BETWEEN 0 AND 100`.
- FK `avatar_media_id` → `media_assets(id)` ON DELETE SET NULL.

**Relations:** 1–N to reviews, review_votes, user_vendor_actions, saved_vendors, saved_collections, event_user_actions, vendor_submissions, reports, reputation_ledger, user_badges, chatbot_prompts (nullable), admin_audit_logs (as admin), collections (as created_by, nullable). N–M to interests via user_interests, and to badges via user_badges.

> Note: the denormalized counters on users are kept both for the speed of the leaderboard/profile and for evaluating badge conditions (Section 4.2 of the reference); the source of truth is the originating tables themselves + `reputation_ledger`, and these counters are synced via a job/trigger (Section 4.3).

---

### 3.2 `interests`

The reference list of interests (seed data). Selected during onboarding.

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `slug` | `VARCHAR(50)` | No | — | UQ | stable machine identifier (such as `burger`) |
| `name_fa` | `VARCHAR(60)` | No | — | | Persian display name |
| `category` | `VARCHAR(15) [enum:interest_category]` | No | — | | `general/food/vibe/neighborhood` |
| `icon` | `VARCHAR(60)` | Yes | NULL | | icon/emoji name |
| `sort_order` | `SMALLINT` | No | `0` | | display order |
| `is_active` | `BOOLEAN` | No | `true` | | active/inactive |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |

**Indexes:** `uq_interests_slug` UNIQUE on `slug`; `idx_interests_category` on `(category, sort_order)`.
**Constraints:** `chk_interests_category` CHECK matching the enum. No soft delete (it is a reference table; `is_active` is sufficient).
**Relations:** 1–N to `user_interests`.

---

### 3.3 `user_interests` (join: User ↔ Interest)

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `user_id` | `UUID` | No | — | FK→users | |
| `interest_id` | `UUID` | No | — | FK→interests | |
| `created_at` | `T` | No | `now()` | | |

**Indexes/Constraints:**
- `uq_user_interests_user_interest` UNIQUE on `(user_id, interest_id)`.
- `idx_user_interests_user` on `user_id`.
- FK `user_id` → users ON DELETE CASCADE (when a user is deleted, their interests are meaningless).
- FK `interest_id` → interests ON DELETE RESTRICT (do not allow a used interest to be deleted).

---

### 3.4 `vendors`

A place (restaurant/cafe/fast food/juice-and-ice-cream). The main public-URL entity.

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `slug` | `VARCHAR(160)` | No | — | UQ | for `/vendors/<slug>` |
| `name` | `VARCHAR(120)` | No | — | | display name |
| `vendor_type` | `VARCHAR(20) [enum:vendor_type]` | No | — | | `restaurant/cafe/fast_food/juice_ice_cream` |
| `status` | `VARCHAR(15) [enum:vendor_status]` | No | `'active'` | | only `active` shows on the map/feed |
| `description` | `TEXT` | Yes | NULL | | description; FTS source |
| `address` | `VARCHAR(300)` | Yes | NULL | | textual address |
| `neighborhood` | `VARCHAR(60)` | Yes | NULL | | neighborhood (filter) |
| `location` | `geography(Point,4326)` | Yes | NULL | | PostGIS coordinates (Section 4.1) |
| `phone` | `VARCHAR(20)` | Yes | NULL | | place phone (public) |
| `price_range` | `SMALLINT` | Yes | NULL | | 1–4 (cheap→expensive) |
| `hero_media_id` | `UUID` | Yes | NULL | FK→media_assets | main photo |
| `instagram_handle` | `VARCHAR(40)` | Yes | NULL | | Instagram |
| `opening_hours` | `JSONB` | Yes | NULL | | structured opening hours |
| `avg_rating` | `NUMERIC(3,2)` | No | `0` | | average rating (denormalized) |
| `reviews_count` | `INTEGER` | No | `0` | | number of approved reviews (denormalized) |
| `saves_count` | `INTEGER` | No | `0` | | number of saves (denormalized) |
| `visited_count` | `INTEGER` | No | `0` | | number of "visited" (denormalized) |
| `want_to_go_count` | `INTEGER` | No | `0` | | number of "want to go" (denormalized) |
| `search_vector` | `tsvector` | Yes | NULL | | Persian FTS (Section 4.4; generated) |
| `embedding` | `vector(1536)` | Yes | NULL | | **reserved for Phase 2 (pgvector)** — NULL in MVP |
| `created_by` | `UUID` | Yes | NULL | FK→users | if created from a submission |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |
| `deleted_at` | `T` | Yes | NULL | | soft delete (= logical `archived`) |

**Indexes:**
- `uq_vendors_slug` UNIQUE on `slug`.
- `gist_vendors_location` USING **GIST** on `location` (radius/map queries — Section 4.1).
- `gin_vendors_search` USING **GIN** on `search_vector` (FTS — Section 4.4).
- `idx_vendors_type_status` on `(vendor_type, status)` (feed/map filter).
- `idx_vendors_status_deleted` on `(status)` WHERE `deleted_at IS NULL` (public listing).
- `idx_vendors_avg_rating` on `avg_rating DESC` WHERE `status='active' AND deleted_at IS NULL` ("best of" sorting).
- `idx_vendors_neighborhood` on `neighborhood`.
- (Phase 2) `ivfflat`/`hnsw` on `embedding` — not built in MVP.

**Constraints:**
- `chk_vendors_type` / `chk_vendors_status` CHECK matching the enums.
- `chk_vendors_price_range` CHECK `price_range BETWEEN 1 AND 4`.
- `chk_vendors_avg_rating` CHECK `avg_rating BETWEEN 0 AND 5`.
- FK `hero_media_id` → media_assets ON DELETE SET NULL.
- FK `created_by` → users ON DELETE SET NULL.

**Relations:** 1–N to menu_items, reviews, events (nullable), user_vendor_actions, saved_vendors. N–M to tags (`vendor_tags`) and collections (`collection_vendors`). 1–N polymorphic to media_assets.

---

### 3.5 `tags`

A categorized label. Used both for vendors (cuisine/vibe/...) and for reviews (review_sentiment).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `slug` | `VARCHAR(60)` | No | — | UQ | such as `burger`, `cozy`, `tasty` |
| `name_fa` | `VARCHAR(60)` | No | — | | Persian name |
| `category` | `VARCHAR(20) [enum:tag_category]` | No | — | | `cuisine/vibe/occasion/feature/review_sentiment` |
| `icon` | `VARCHAR(60)` | Yes | NULL | | |
| `usage_count` | `INTEGER` | No | `0` | | usage counter (denormalized, for suggestions/sorting) |
| `is_active` | `BOOLEAN` | No | `true` | | |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |

**Indexes:** `uq_tags_slug` UNIQUE on `slug`; `idx_tags_category` on `(category, is_active)`.
**Constraints:** `chk_tags_category` CHECK matching the enum. No soft delete.
**Relations:** 1–N to `vendor_tags` and `review_tags`.

---

### 3.6 `vendor_tags` (join: Vendor ↔ Tag)

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `vendor_id` | `UUID` | No | — | FK→vendors | |
| `tag_id` | `UUID` | No | — | FK→tags | |
| `created_at` | `T` | No | `now()` | | |

**Indexes/Constraints:**
- `uq_vendor_tags_vendor_tag` UNIQUE on `(vendor_id, tag_id)` ← **canon**.
- `idx_vendor_tags_tag` on `tag_id` (finding the vendors of a tag — such as "all burger places").
- `idx_vendor_tags_vendor` on `vendor_id`.
- FK `vendor_id` → vendors ON DELETE CASCADE.
- FK `tag_id` → tags ON DELETE RESTRICT.

---

### 3.7 `menu_items`

The menu items of each vendor.

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `vendor_id` | `UUID` | No | — | FK→vendors | |
| `name` | `VARCHAR(120)` | No | — | | item name |
| `description` | `VARCHAR(300)` | Yes | NULL | | |
| `price` | `NUMERIC(12,0)` | Yes | NULL | | price in Rials (no decimals) |
| `category` | `VARCHAR(60)` | Yes | NULL | | menu category (appetizer, beverage...) |
| `media_id` | `UUID` | Yes | NULL | FK→media_assets | item photo |
| `is_signature` | `BOOLEAN` | No | `false` | | special/recommended item |
| `is_available` | `BOOLEAN` | No | `true` | | availability |
| `sort_order` | `SMALLINT` | No | `0` | | order |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |

**Indexes:** `idx_menu_items_vendor` on `(vendor_id, sort_order)`.
**Constraints:** `chk_menu_items_price` CHECK `price IS NULL OR price >= 0`. FK `vendor_id` → vendors ON DELETE CASCADE. FK `media_id` → media_assets ON DELETE SET NULL. No independent soft delete (cascades with vendor deletion).
**Relations:** N–1 to vendors.

---

### 3.8 `reviews`

The experience-driven review — the heart of the product. Moderation-first (default `pending`).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `vendor_id` | `UUID` | No | — | FK→vendors | |
| `user_id` | `UUID` | No | — | FK→users | author |
| `rating` | `SMALLINT` | No | — | | 1–5 |
| `experience_type` | `VARCHAR(15) [enum:review_experience_type]` | No | — | | `dine_in/order/date/...` |
| `text` | `TEXT` | Yes | NULL | | experience text; FTS source |
| `status` | `VARCHAR(12) [enum:review_status]` | No | `'pending'` | | only `approved` is public |
| `helpful_votes_count` | `INTEGER` | No | `0` | | denormalized (helpful votes) |
| `not_helpful_votes_count` | `INTEGER` | No | `0` | | denormalized |
| `visited_at` | `DATE` | Yes | NULL | | approximate date of the experience (optional) |
| `moderated_by` | `UUID` | Yes | NULL | FK→users | the admin who approved/rejected |
| `moderated_at` | `T` | Yes | NULL | | |
| `rejection_reason` | `VARCHAR(200)` | Yes | NULL | | rejection reason (shown to the user) |
| `search_vector` | `tsvector` | Yes | NULL | | Persian FTS on `text` |
| `embedding` | `vector(1536)` | Yes | NULL | | **reserved for Phase 2 (pgvector)** |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |
| `deleted_at` | `T` | Yes | NULL | | soft delete |

**Indexes:**
- `idx_reviews_vendor_status` on `(vendor_id, status)` WHERE `deleted_at IS NULL` (showing a vendor's approved reviews).
- `idx_reviews_user` on `(user_id, created_at DESC)` (user profile).
- `idx_reviews_status_created` on `(status, created_at)` (moderation queue — pending first).
- `gin_reviews_search` USING GIN on `search_vector`.
- `idx_reviews_experience_type` on `experience_type` (filter "for a date", "football", etc.).
- (Phase 2) vector index on `embedding`.

**Constraints:**
- `chk_reviews_rating` CHECK `rating BETWEEN 1 AND 5`.
- `chk_reviews_experience_type` / `chk_reviews_status` CHECK matching the enum.
- FK `vendor_id` → vendors ON DELETE CASCADE.
- FK `user_id` → users ON DELETE CASCADE.
- FK `moderated_by` → users ON DELETE SET NULL.
- **Voting rule:** a user cannot vote on their own review — this is enforced at the app level + a CHECK at the `review_votes` level (Section 3.10).

**Relations:** N–1 to vendors and users. 1–N to review_votes. N–M to tags via review_tags.

---

### 3.9 `review_tags` (join: Review ↔ Tag)

The tags selected when writing a review (mostly `review_sentiment`, such as «خوشمزه بود» (it was delicious), «گرون بود» (it was expensive)).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `review_id` | `UUID` | No | — | FK→reviews | |
| `tag_id` | `UUID` | No | — | FK→tags | |
| `created_at` | `T` | No | `now()` | | |

**Indexes/Constraints:**
- `uq_review_tags_review_tag` UNIQUE on `(review_id, tag_id)`.
- `idx_review_tags_tag` on `tag_id` (tag statistics on a vendor; e.g. "80% said it was delicious").
- FK `review_id` → reviews ON DELETE CASCADE.
- FK `tag_id` → tags ON DELETE RESTRICT.

---

### 3.10 `review_votes`

A helpful/not-helpful vote on a review. The vote is changeable (toggle — Section 4.2 of the reference).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `review_id` | `UUID` | No | — | FK→reviews | |
| `user_id` | `UUID` | No | — | FK→users | voter |
| `vote_type` | `VARCHAR(12) [enum:review_vote_type]` | No | — | | `helpful/not_helpful` |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | updated when the vote changes |

**Indexes/Constraints:**
- `uq_review_votes_review_user` UNIQUE on `(review_id, user_id)` ← **canon** (one active vote per user/review).
- `idx_review_votes_user` on `user_id`.
- `chk_review_votes_type` CHECK matching the enum.
- FK `review_id` → reviews ON DELETE CASCADE.
- FK `user_id` → users ON DELETE CASCADE.

> The "no voting on your own review" rule is enforced at the service level (it requires a lookup to `reviews.user_id`); because a CHECK cannot join to another table, it is applied in the app layer and an optional trigger (Section 8). Also, voting is only allowed on `reviews.status='approved'` (service level). On every insert/update/delete, the counters `reviews.helpful_votes_count/not_helpful_votes_count` and `users.helpful_votes_received` are updated and a `reputation_ledger` row is created/updated for the review's owner (Section 4.3).

---

### 3.11 `events`

An event (football, mafia, discount, special menu...). Usually attached to a vendor, but `vendor_id` can be NULL (a standalone event).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `slug` | `VARCHAR(160)` | No | — | UQ | for `/events/<slug>` |
| `vendor_id` | `UUID` | Yes | NULL | FK→vendors | host (optional) |
| `title` | `VARCHAR(140)` | No | — | | title |
| `event_type` | `VARCHAR(15) [enum:event_type]` | No | — | | `football/mafia/music/...` |
| `status` | `VARCHAR(12) [enum:event_status]` | No | `'draft'` | | ongoing = `active`+`end_time>=now` |
| `description` | `TEXT` | Yes | NULL | | |
| `start_time` | `T` | No | — | | start |
| `end_time` | `T` | Yes | NULL | | end (for computing ongoing/finished) |
| `location_text` | `VARCHAR(300)` | Yes | NULL | | if there is no vendor |
| `location` | `geography(Point,4326)` | Yes | NULL | | coordinates (if standalone) |
| `cover_media_id` | `UUID` | Yes | NULL | FK→media_assets | cover |
| `interested_count` | `INTEGER` | No | `0` | | denormalized |
| `going_count` | `INTEGER` | No | `0` | | denormalized |
| `went_count` | `INTEGER` | No | `0` | | denormalized |
| `created_by` | `UUID` | Yes | NULL | FK→users | creator (admin in MVP) |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |
| `deleted_at` | `T` | Yes | NULL | | soft delete |

**Indexes:**
- `uq_events_slug` UNIQUE on `slug`.
- `idx_events_status_end_time` on `(status, end_time)` (the "ongoing events" query — Section 4.4 of the reference).
- `idx_events_type` on `event_type`.
- `idx_events_vendor` on `vendor_id` WHERE `vendor_id IS NOT NULL`.
- `idx_events_start_time` on `start_time` (calendar/upcoming).
- `gist_events_location` USING GIST on `location` WHERE `location IS NOT NULL`.

**Constraints:**
- `chk_events_type` / `chk_events_status` CHECK matching the enum.
- `chk_events_time` CHECK `end_time IS NULL OR end_time >= start_time`.
- FK `vendor_id` → vendors ON DELETE SET NULL (an event should not be deleted when the vendor is deleted, only detached).
- FK `cover_media_id` → media_assets ON DELETE SET NULL.
- FK `created_by` → users ON DELETE SET NULL.

**Relations:** N–1 to vendors (nullable). 1–N to event_user_actions. 1–N polymorphic to media_assets.

---

### 3.12 `event_user_actions` (join: User ↔ Event)

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `event_id` | `UUID` | No | — | FK→events | |
| `user_id` | `UUID` | No | — | FK→users | |
| `action_type` | `VARCHAR(12) [enum:event_user_action_type]` | No | — | | `interested/going/went` |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | updated when the action changes |

**Indexes/Constraints:**
- `uq_event_user_actions_user_event` UNIQUE on `(user_id, event_id)` ← **canon** (one record per user/event; `action_type` is changed via update, not a new row).
- `idx_event_user_actions_event` on `(event_id, action_type)` (counting going/went).
- `chk_event_user_actions_type` CHECK matching the enum.
- FK `event_id` → events ON DELETE CASCADE.
- FK `user_id` → users ON DELETE CASCADE.

> Note the semantic difference: because the unique key is on `(user_id, event_id)` (not including action_type), each user has only **one** current action per event, and when it changes, the same row is updated. This is consistent with the `interested → going → went` model. (Different from `user_vendor_actions`, where action_type is part of the unique key.)

---

### 3.13 `collections`

A curated collection (such as «بهترین برگرهای تهران» (the best burgers in Tehran)). In MVP, mostly created by an admin.

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `slug` | `VARCHAR(160)` | No | — | UQ | for `/collections/<slug>` |
| `title` | `VARCHAR(140)` | No | — | | |
| `description` | `TEXT` | Yes | NULL | | |
| `cover_media_id` | `UUID` | Yes | NULL | FK→media_assets | |
| `is_featured` | `BOOLEAN` | No | `false` | | shown on the home page |
| `is_public` | `BOOLEAN` | No | `true` | | public/draft |
| `vendors_count` | `INTEGER` | No | `0` | | denormalized |
| `saves_count` | `INTEGER` | No | `0` | | denormalized |
| `sort_order` | `SMALLINT` | No | `0` | | featured display order |
| `created_by` | `UUID` | Yes | NULL | FK→users | creator (admin) |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |
| `deleted_at` | `T` | Yes | NULL | | soft delete |

**Indexes:**
- `uq_collections_slug` UNIQUE on `slug`.
- `idx_collections_featured` on `(is_featured, sort_order)` WHERE `is_public AND deleted_at IS NULL`.
- `idx_collections_created_by` on `created_by`.

**Constraints:** FK `cover_media_id` → media_assets ON DELETE SET NULL; FK `created_by` → users ON DELETE SET NULL.
**Relations:** N–M to vendors via `collection_vendors`; 1–N to `saved_collections`; polymorphic to media_assets.

---

### 3.14 `collection_vendors` (join: Collection ↔ Vendor with ordering)

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `collection_id` | `UUID` | No | — | FK→collections | |
| `vendor_id` | `UUID` | No | — | FK→vendors | |
| `sort_order` | `SMALLINT` | No | `0` | | order within the collection |
| `note` | `VARCHAR(280)` | Yes | NULL | | curator note ("get the double burger here") |
| `created_at` | `T` | No | `now()` | | |

**Indexes/Constraints:**
- `uq_collection_vendors_pair` UNIQUE on `(collection_id, vendor_id)`.
- `idx_collection_vendors_collection` on `(collection_id, sort_order)`.
- `idx_collection_vendors_vendor` on `vendor_id` (collections that a given vendor is in).
- FK `collection_id` → collections ON DELETE CASCADE.
- FK `vendor_id` → vendors ON DELETE CASCADE.

---

### 3.15 `saved_vendors` (a vendor saved by a user)

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `user_id` | `UUID` | No | — | FK→users | |
| `vendor_id` | `UUID` | No | — | FK→vendors | |
| `created_at` | `T` | No | `now()` | | |

**Indexes/Constraints:**
- `uq_saved_vendors_user_vendor` UNIQUE on `(user_id, vendor_id)` ← **canon**.
- `idx_saved_vendors_user` on `(user_id, created_at DESC)` (the user's list of saves).
- FK `user_id` → users ON DELETE CASCADE; FK `vendor_id` → vendors ON DELETE CASCADE.

> Saving lives in a separate table, not as an action (per the note on the `user_vendor_action_type` enum in the reference).

---

### 3.16 `saved_collections` (saving a collection)

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `user_id` | `UUID` | No | — | FK→users | |
| `collection_id` | `UUID` | No | — | FK→collections | |
| `created_at` | `T` | No | `now()` | | |

**Indexes/Constraints:**
- `uq_saved_collections_user_collection` UNIQUE on `(user_id, collection_id)`.
- `idx_saved_collections_user` on `(user_id, created_at DESC)`.
- FK `user_id` → users ON DELETE CASCADE; FK `collection_id` → collections ON DELETE CASCADE.

---

### 3.17 `user_vendor_actions` (want to go / visited)

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `user_id` | `UUID` | No | — | FK→users | |
| `vendor_id` | `UUID` | No | — | FK→vendors | |
| `action_type` | `VARCHAR(12) [enum:user_vendor_action_type]` | No | — | | `want_to_go/visited` |
| `created_at` | `T` | No | `now()` | | |

**Indexes/Constraints:**
- `uq_user_vendor_actions_triplet` UNIQUE on `(user_id, vendor_id, action_type)` ← **canon** (one record of each action_type per user/vendor; `want_to_go` and `visited` can exist simultaneously).
- `idx_user_vendor_actions_vendor_type` on `(vendor_id, action_type)` (denormalized counts on vendors).
- `idx_user_vendor_actions_user_type` on `(user_id, action_type, created_at DESC)` (profile tabs: "want to go"/"visited").
- `chk_user_vendor_actions_type` CHECK matching the enum.
- FK `user_id` → users ON DELETE CASCADE; FK `vendor_id` → vendors ON DELETE CASCADE.

> This contrasts with `event_user_actions`; there, action_type is not in the key (a single current action), whereas here it is (two independent actions that can coexist). The difference is intentional and matches the business rule in Section 4.3 of the reference.

---

### 3.18 `vendor_submissions`

A vendor suggested by a user. Moderation-first (default `pending`).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `submitted_by` | `UUID` | No | — | FK→users | submitter |
| `name` | `VARCHAR(120)` | No | — | | suggested name |
| `vendor_type` | `VARCHAR(20) [enum:vendor_type]` | No | — | | |
| `address` | `VARCHAR(300)` | Yes | NULL | | |
| `neighborhood` | `VARCHAR(60)` | Yes | NULL | | |
| `location` | `geography(Point,4326)` | Yes | NULL | | suggested coordinates |
| `phone` | `VARCHAR(20)` | Yes | NULL | | |
| `instagram_handle` | `VARCHAR(40)` | Yes | NULL | | |
| `note` | `TEXT` | Yes | NULL | | user's description |
| `status` | `VARCHAR(20) [enum:vendor_submission_status]` | No | `'pending'` | | `pending/approved/rejected/duplicate/needs_more_info` |
| `created_vendor_id` | `UUID` | Yes | NULL | FK→vendors | the vendor created after approval |
| `duplicate_of_vendor_id` | `UUID` | Yes | NULL | FK→vendors | if a duplicate |
| `reviewed_by` | `UUID` | Yes | NULL | FK→users | the reviewing admin |
| `reviewed_at` | `T` | Yes | NULL | | |
| `admin_note` | `VARCHAR(300)` | Yes | NULL | | note/reason |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |

**Indexes:**
- `idx_vendor_submissions_status_created` on `(status, created_at)` (moderation queue).
- `idx_vendor_submissions_submitter` on `submitted_by`.
- `gist_vendor_submissions_location` USING GIST on `location` WHERE `location IS NOT NULL` (detecting a nearby duplicate).

**Constraints:**
- `chk_vendor_submissions_type` / `chk_vendor_submissions_status` CHECK matching the enum.
- FK `submitted_by` → users ON DELETE CASCADE.
- FK `created_vendor_id` → vendors ON DELETE SET NULL.
- FK `duplicate_of_vendor_id` → vendors ON DELETE SET NULL.
- FK `reviewed_by` → users ON DELETE SET NULL.

> When status changes to `approved`, a `reputation_ledger` row (+25) is created and `users.approved_submissions_count` is incremented (Section 4.3). No soft delete (the moderation history is preserved).

---

### 3.19 `reports`

A report of a problem on various entities (polymorphic).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `reporter_id` | `UUID` | No | — | FK→users | reporter |
| `entity_type` | `VARCHAR(12) [enum:report_entity_type]` | No | — | | `vendor/review/event/collection/tag` |
| `entity_id` | `UUID` | No | — | (soft FK) | the identifier of the reported entity |
| `reason` | `VARCHAR(25) [enum:report_reason]` | No | — | | reason |
| `details` | `VARCHAR(500)` | Yes | NULL | | more description |
| `status` | `VARCHAR(15) [enum:report_status]` | No | `'open'` | | `open/in_progress/resolved/dismissed` |
| `is_valid` | `BOOLEAN` | Yes | NULL | | after handling: was the report valid? (for +5 reputation) |
| `resolved_by` | `UUID` | Yes | NULL | FK→users | admin |
| `resolved_at` | `T` | Yes | NULL | | |
| `resolution_note` | `VARCHAR(300)` | Yes | NULL | | |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |

**Indexes:**
- `idx_reports_status_created` on `(status, created_at)` (moderation queue).
- `idx_reports_entity` on `(entity_type, entity_id)` (all reports for a given entity).
- `idx_reports_reporter` on `reporter_id`.

**Constraints:**
- `chk_reports_entity_type` / `chk_reports_reason` / `chk_reports_status` CHECK matching the enum.
- FK `reporter_id` → users ON DELETE CASCADE.
- FK `resolved_by` → users ON DELETE SET NULL.
- `entity_id` **has no hard FK** (polymorphic — Section 8). Integrity is checked at the service level.

> When `status='resolved'` and `is_valid=true`: a `reputation_ledger` row (+5) and an increment of `users.valid_reports_count` for the reporter (Section 4.3).

---

### 3.20 `chatbot_prompts` (ChatbotPromptWaitlist)

Recording a prompt for the future chatbot (MVP: store only — training data). `user_id` is nullable (so a guest can also submit).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `user_id` | `UUID` | Yes | NULL | FK→users | nullable (guest) |
| `prompt_text` | `TEXT` | No | — | | the raw text of the user's request |
| `detected_intent` | `VARCHAR(25) [enum:chatbot_intent]` | Yes | NULL | | simple detection via rule/keyword |
| `suggested_collection_ids` | `UUID[]` | Yes | NULL | | suggested collections (array) |
| `session_id` | `VARCHAR(64)` | Yes | NULL | | for guests / grouping |
| `embedding` | `vector(1536)` | Yes | NULL | | **reserved for Phase 2 (pgvector)** |
| `created_at` | `T` | No | `now()` | | |

**Indexes:**
- `idx_chatbot_prompts_intent` on `detected_intent`.
- `idx_chatbot_prompts_user` on `user_id` WHERE `user_id IS NOT NULL`.
- `idx_chatbot_prompts_created` on `created_at` (trend analysis).
- (Phase 2) vector index on `embedding`.

**Constraints:** `chk_chatbot_prompts_intent` CHECK matching the enum (when NOT NULL). FK `user_id` → users ON DELETE SET NULL (the prompt remains as data).

> `suggested_collection_ids` is kept as a UUID array (not a separate join); because it is only statistical/training data and we do not run complex queries on it. Hard integrity is not needed.

---

### 3.21 `badges`

The definition of badges (seed data — per the table in Section 4.2 of the reference).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `slug` | `VARCHAR(40)` | No | — | UQ | `newcomer/active_foodie/...` |
| `name_fa` | `VARCHAR(60)` | No | — | | Persian name |
| `description` | `VARCHAR(200)` | Yes | NULL | | |
| `icon` | `VARCHAR(60)` | Yes | NULL | | |
| `condition_type` | `VARCHAR(60)` | No | — | | extensible string (such as `approved_reviews_with_tag:burger`) |
| `condition_value` | `INTEGER` | No | — | | threshold (such as 10) |
| `sort_order` | `SMALLINT` | No | `0` | | |
| `is_active` | `BOOLEAN` | No | `true` | | |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |

**Indexes/Constraints:** `uq_badges_slug` UNIQUE on `slug`. `chk_badges_condition_value` CHECK `condition_value >= 0`. No soft delete.

> `condition_type` is stored as a string so that (per the reference) the parameter after `:` can be extended as an additional filter. Evaluation is done by a background job (Section 6 — `06-backend`).

**Relations:** N–M to users via `user_badges`.

---

### 3.22 `user_badges` (join: User ↔ Badge)

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `user_id` | `UUID` | No | — | FK→users | |
| `badge_id` | `UUID` | No | — | FK→badges | |
| `awarded_at` | `T` | No | `now()` | | time awarded |
| `is_seen` | `BOOLEAN` | No | `false` | | for the "you earned a new badge" notification |
| `created_at` | `T` | No | `now()` | | |

**Indexes/Constraints:**
- `uq_user_badges_user_badge` UNIQUE on `(user_id, badge_id)` (each badge once).
- `idx_user_badges_user` on `(user_id, awarded_at DESC)` (display on the profile).
- FK `user_id` → users ON DELETE CASCADE; FK `badge_id` → badges ON DELETE CASCADE.

---

### 3.23 `reputation_ledger`

An event-driven ledger of reputation-score changes (a new entity — Section 6 of the reference). **Append-only** (insert only; no update/delete).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `user_id` | `UUID` | No | — | FK→users | the user whose score changed (subject) |
| `source_type` | `VARCHAR(30)` | No | — | | `review_approved/vote_received/submission_approved/report_valid/manual_adjust` |
| `source_id` | `UUID` | Yes | NULL | | the source identifier (review_id/vote_id/...) — polymorphic, soft FK |
| `delta` | `INTEGER` | No | — | | score change (+10, +3, -1, +25, +5, or manual) |
| `reason` | `VARCHAR(200)` | Yes | NULL | | human-readable description |
| `created_by` | `UUID` | Yes | NULL | FK→users | the admin, if it was a `manual_adjust` |
| `created_at` | `T` | No | `now()` | | |

**Indexes:**
- `idx_reputation_ledger_user_created` on `(user_id, created_at DESC)` (the user's score history + summation).
- `idx_reputation_ledger_created` on `created_at` (weekly leaderboard = `SUM(delta)` over the last 7 days — Section 4 of the reference).
- `idx_reputation_ledger_source` on `(source_type, source_id)` (finding/preventing double-counting with the help of an optional partial unique index).

**Constraints:**
- `chk_reputation_ledger_source_type` CHECK `source_type IN ('review_approved','vote_received','submission_approved','report_valid','manual_adjust')`.
- FK `user_id` → users ON DELETE CASCADE.
- FK `created_by` → users ON DELETE SET NULL.
- (optional) `uq_reputation_ledger_dedup` UNIQUE on `(user_id, source_type, source_id)` for non-repeating sources (review/submission) to avoid double-counting; this constraint is not applied for `vote_received` and `manual_adjust` (via a partial index or service-level management).

> A user's `reputation_score` = `max(0, SUM(delta))`. The denormalized value on `users.reputation_score` is updated on every insert, and a **full recalculation** (re-summing the ledger) is available for the admin (Section 4 of the reference).

---

### 3.24 `admin_audit_logs`

A log of every admin change (a new entity — Section 6 of the reference). **Append-only**. A security requirement.

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `admin_id` | `UUID` | No | — | FK→users | the admin who performed the action |
| `action` | `VARCHAR(50)` | No | — | | such as `review.approve`, `vendor.edit`, `user.ban`, `reputation.adjust`, `submission.reject` |
| `entity_type` | `VARCHAR(30)` | No | — | | the type of the target entity (vendor/review/user/...) |
| `entity_id` | `UUID` | Yes | NULL | | the target identifier (soft FK, polymorphic) |
| `before` | `JSONB` | Yes | NULL | | snapshot before |
| `after` | `JSONB` | Yes | NULL | | snapshot after |
| `note` | `VARCHAR(500)` | Yes | NULL | | admin note |
| `ip_address` | `INET` | Yes | NULL | | IP for security auditing |
| `created_at` | `T` | No | `now()` | | |

**Indexes:**
- `idx_admin_audit_logs_admin_created` on `(admin_id, created_at DESC)`.
- `idx_admin_audit_logs_entity` on `(entity_type, entity_id)` (the change history of a given entity).
- `idx_admin_audit_logs_action` on `action`.
- `idx_admin_audit_logs_created` on `created_at` (future partitioning — Section 7).

**Constraints:** FK `admin_id` → users ON DELETE RESTRICT (an admin who has logs must not be hard-deleted; use soft delete). No updated_at (append-only).

---

### 3.25 `media_assets`

Centralized management of photos (polymorphic owner). Replaces scattered image fields and is ready for multiple photos (Section 6 of the reference).

| Column | Type | Nullable | Default | Key | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | No | uuidv7 | PK | |
| `owner_type` | `VARCHAR(20)` | No | — | | `vendor/collection/event/review/user/menu_item` |
| `owner_id` | `UUID` | No | — | (soft FK) | the owner identifier (polymorphic) |
| `url` | `VARCHAR(500)` | No | — | | URL on ArvanCloud Object Storage |
| `storage_key` | `VARCHAR(300)` | Yes | NULL | | S3 key for deletion/management |
| `alt` | `VARCHAR(200)` | Yes | NULL | | alt text (SEO/accessibility) |
| `width` | `INTEGER` | Yes | NULL | | dimensions |
| `height` | `INTEGER` | Yes | NULL | | |
| `mime_type` | `VARCHAR(50)` | Yes | NULL | | |
| `sort_order` | `SMALLINT` | No | `0` | | order in the gallery |
| `uploaded_by` | `UUID` | Yes | NULL | FK→users | uploader |
| `created_at` | `T` | No | `now()` | | |
| `updated_at` | `T` | No | `now()` | | |
| `deleted_at` | `T` | Yes | NULL | | soft delete (the actual file is removed by a job) |

**Indexes:**
- `idx_media_assets_owner` on `(owner_type, owner_id, sort_order)` WHERE `deleted_at IS NULL` (a given entity's gallery).
- `idx_media_assets_uploaded_by` on `uploaded_by`.

**Constraints:**
- `chk_media_assets_owner_type` CHECK `owner_type IN ('vendor','collection','event','review','user','menu_item')`.
- FK `uploaded_by` → users ON DELETE SET NULL.
- `owner_id` **has no hard FK** (polymorphic). Integrity at the service level (and an optional orphan-finder job).

> Note: some tables have a direct FK to a single media (such as `vendors.hero_media_id`, `events.cover_media_id`, `users.avatar_media_id`, `menu_items.media_id`) for fast access to the main photo; `media_assets` is used for the gallery/multi-photo case and future media. This combination is intentional (a fast hot path + flexibility).

---

## 4. Key Specialized Notes

### 4.1 Geographic Coordinates with PostGIS

- Extension: `CREATE EXTENSION IF NOT EXISTS postgis;`
- The coordinate column in `vendors`, `events`, `vendor_submissions` is of type **`geography(Point, 4326)`** (not two float columns, not `geometry`). The reason for choosing `geography` over `geometry`: computing distance in **meters** on the Earth's surface without needing a projection — more suitable and more accurate for the query "vendors within a 2-kilometer radius of me".
- A **GIST index** on each coordinate column is mandatory:
  ```sql
  CREATE INDEX gist_vendors_location ON vendors USING GIST (location);
  ```
- Example radius query (map/"near me"):
  ```sql
  SELECT id, name,
         ST_Distance(location, ST_MakePoint(:lng, :lat)::geography) AS meters
  FROM vendors
  WHERE status = 'active' AND deleted_at IS NULL
    AND ST_DWithin(location, ST_MakePoint(:lng, :lat)::geography, :radius_m)
  ORDER BY meters ASC
  LIMIT 50;
  ```
- In Prisma: PostGIS is not fully natively supported; the `location` column is defined with `Unsupported("geography(Point, 4326)")` and geo queries are written with `$queryRaw` (repository details in `06-backend`).

### 4.2 Definitive Unique Constraints (per canon)

These are **mandatory** and exactly match Section 4 of the reference:

| Table | unique | Meaning |
|---|---|---|
| `review_votes` | `(review_id, user_id)` | one active vote per user/review (toggle) |
| `user_vendor_actions` | `(user_id, vendor_id, action_type)` | one record of each action_type |
| `saved_vendors` | `(user_id, vendor_id)` | a unique save |
| `event_user_actions` | `(user_id, event_id)` | one current action per user/event |
| `vendor_tags` | `(vendor_id, tag_id)` | a unique link |
| `review_tags` | `(review_id, tag_id)` | a unique link |
| `collection_vendors` | `(collection_id, vendor_id)` | a unique link |
| `saved_collections` | `(user_id, collection_id)` | a unique save |
| `user_badges` | `(user_id, badge_id)` | a unique badge |
| `user_interests` | `(user_id, interest_id)` | a unique interest |
| all slug-bearing tables | `slug` UNIQUE | `vendors`, `collections`, `events`, and the reference slugs `interests/tags/badges` |
| `users` | `phone_number` UNIQUE, `lower(username)` UNIQUE partial | unique identity |

### 4.3 Denormalized Counters and Maintaining Them

Because the feed/profile/leaderboard must not run a heavy `COUNT(*)`/`AVG()` every time, these counters are kept denormalized:

| Table | Denormalized columns | Source of truth |
|---|---|---|
| `vendors` | `avg_rating`, `reviews_count`, `saves_count`, `visited_count`, `want_to_go_count` | reviews(approved), saved_vendors, user_vendor_actions |
| `reviews` | `helpful_votes_count`, `not_helpful_votes_count` | review_votes |
| `users` | `reputation_score`, `approved_reviews_count`, `helpful_votes_received`, `not_helpful_votes_received`, `approved_submissions_count`, `valid_reports_count` | reputation_ledger + the originating tables |
| `tags` | `usage_count` | vendor_tags + review_tags |
| `collections` | `vendors_count`, `saves_count` | collection_vendors, saved_collections |
| `events` | `interested_count`, `going_count`, `went_count` | event_user_actions |

**Maintenance strategy (decision):** a hybrid, based on sensitivity to accuracy:

1. **Low-rate events that are critical to logic (such as a review being approved, a vote, a submission):** both the main record and the counter/ledger are updated atomically within the same **application-level transaction** (NestJS service). Simple, traceable, with no hidden trigger. This is the MVP default (aligned with `06-backend`).
2. **`avg_rating`:** updated on every change of a review's status to/from `approved`, with an incremental formula or `AVG` over the approved ones, within the same transaction.
3. **Reconciliation job (nightly, BullMQ):** a periodic job compares all counters against the real `COUNT`/`SUM` and corrects any possible drift (a safety net against a mid-transaction crash).
4. **Postgres trigger (alternative option):** if the team prefers the logic to be close to the data, `AFTER INSERT/UPDATE/DELETE` triggers on `review_votes`/`reviews`/... can be added. **MVP decision: no triggers; logic in the service + a reconciliation job** (clearer for a small team and easier to debug). If scale increases, migrating to triggers is an option.

### 4.4 Persian Full-Text Search

- A `search_vector tsvector` column on `vendors` (from `name` + `description`) and `reviews` (from `text`).
- Since Postgres does not have a strong dedicated dictionary for Persian, we use the `simple` config (no stemming, only tokenization + normalize), plus **unaccent** and normalization of Persian characters (Arabic ی/ك → Persian ی/ک, removing the zero-width non-joiner/kashida) in the app layer before storage. This is sufficient for the MVP (reference: Postgres Persian FTS).
- The column is kept as **GENERATED** so it is always in sync:
  ```sql
  ALTER TABLE vendors ADD COLUMN search_vector tsvector
    GENERATED ALWAYS AS (
      setweight(to_tsvector('simple', coalesce(name,'')), 'A') ||
      setweight(to_tsvector('simple', coalesce(description,'')), 'B')
    ) STORED;
  CREATE INDEX gin_vendors_search ON vendors USING GIN (search_vector);
  ```
  (Persian normalization of `name`/`description` is done at write time; or a normalizer wrapper function is used in the generated expression.)
- Query: `WHERE search_vector @@ websearch_to_tsquery('simple', :q)` with `ts_rank` for sorting.
- Phase 2 upgrade: Meilisearch/Elasticsearch or pgvector semantic search (Section 5 of the reference).

### 4.5 pgvector Readiness (Phase 2 — only the plan in MVP)

- The `vector` extension is installed in Phase 2: `CREATE EXTENSION IF NOT EXISTS vector;`
- The reserved column **`embedding vector(1536)`** (the dimension depends on the final embedding model; 1536 is a common default) is defined on `reviews`, `vendors`, `chatbot_prompts` but is `NULL` in MVP and has **no vector index**.
- In Phase 2: building an `HNSW` (or `IVFFlat`) index and an embedding-generation pipeline (a job) for semantic search and the chatbot.
- Until then, because the text/tag/experience_type are all stored structured (reference Section 5), future embedding generation is possible without a data migration.

---

## 5. Soft Delete, Timestamps, Status

### 5.1 Soft Delete

- The `deleted_at TIMESTAMPTZ NULL` column only on these tables (per Section 4.6 of the reference + media):
  **`users`, `vendors`, `reviews`, `events`, `collections`, `media_assets`**.
- All public queries **must** have `WHERE deleted_at IS NULL`. In Prisma this is applied via a **global middleware/extension** so that it is not forgotten (details in `06-backend`).
- For `vendors`, a soft delete is logically equivalent to `status='archived'`; both signals are kept (`deleted_at` the date, `status` the meaning).
- Junction/transactional tables (join tables, votes, actions, reports, submissions, ledger, audit) do **not** have soft delete; they either cascade with the parent or remain append-only (audit/ledger are never deleted — a security requirement).

### 5.2 Timestamps

- Everywhere `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- Mutable tables: `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` with Prisma `@updatedAt`.
- Append-only tables (`reputation_ledger`, `admin_audit_logs`, insert-only join tables such as `user_interests`, `vendor_tags`, `review_tags`, `saved_vendors`, `saved_collections`, `user_vendor_actions`, `collection_vendors`, `user_badges`) have only `created_at`. (`review_votes` and `event_user_actions` have `updated_at` because of their toggle/change behavior.)

### 5.3 Status (per the reference enum)

- Each table's status values are taken exactly from the enums in Section 3 of the reference (CHECK constraint).
- Critical defaults: `reviews.status='pending'`, `vendor_submissions.status='pending'`, `vendors.status='active'`, `events.status='draft'`, `reports.status='open'`, `users.status='active'`.
- The "ongoing event" logic (`status='active' AND end_time>=now()`) is computed in the query/service, not a stored column.

---

## 6. Overall Indexing Strategy

The mapping of frequent queries to indexes (all are mentioned in Section 3; here is a summary by page/query):

| Query / Page | Tables | Key indexes |
|---|---|---|
| **Home feed** (active vendors by rating/recency) | vendors | `idx_vendors_status_deleted`, `idx_vendors_avg_rating`, `idx_vendors_type_status` |
| **Map / Near me** (radius) | vendors, events | `gist_vendors_location`, `gist_events_location` |
| **Search** (name/description/review text) | vendors, reviews | `gin_vendors_search`, `gin_reviews_search` |
| **Vendor page** (approved reviews + menu + tags) | reviews, menu_items, vendor_tags | `idx_reviews_vendor_status`, `idx_menu_items_vendor`, `idx_vendor_tags_vendor` |
| **Experiential filter** ("for a date", "football") | reviews, vendor_tags | `idx_reviews_experience_type`, `idx_vendor_tags_tag` |
| **User profile** (reviews, want to go/visited, badges, saves) | reviews, user_vendor_actions, user_badges, saved_vendors | `idx_reviews_user`, `idx_user_vendor_actions_user_type`, `idx_user_badges_user`, `idx_saved_vendors_user` |
| **Leaderboard** (all-time + weekly) | users, reputation_ledger | `idx_users_reputation_score`, `idx_reputation_ledger_created` (SUM over 7 days) |
| **Ongoing events** | events | `idx_events_status_end_time`, `idx_events_type` |
| **Moderation queues** (pending review/submission/report) | reviews, vendor_submissions, reports | `idx_reviews_status_created`, `idx_vendor_submissions_status_created`, `idx_reports_status_created` |
| **Audit/entity history** | admin_audit_logs, reports | `idx_admin_audit_logs_entity`, `idx_reports_entity` |
| **Featured collections** | collections, collection_vendors | `idx_collections_featured`, `idx_collection_vendors_collection` |

**General indexing principles:**
- A composite index orders columns from the more selective/equality-tested toward the range/sort.
- **Partial index** for frequent fixed filters (`WHERE deleted_at IS NULL`, `WHERE status='active'`) so the index stays small and fast.
- An index on every FK (Postgres does not automatically create an index on FKs) — especially for the performance of cascade deletes and joins.
- Avoid over-indexing on write-heavy tables (votes/actions/ledger); only the necessary indexes.

---

## 7. Scalability and Migration

### 7.1 Scalability

- **Future partitioning:** large, time-series tables — `reputation_ledger`, `admin_audit_logs`, and (if used DB-side) `analytics_events` — are candidates for **range partitioning by `created_at` (monthly)**. Single-table in MVP; as it grows, converting to partitioned with monthly partitions and dropping/archiving old partitions. The current design (created_at NOT NULL, append-only) makes this migration easy. (`analytics_events` is preferably in PostHog — Section 5 of the reference — and does not enter Postgres at all except for a specific need.)
- **Read replica:** heavy read queries (feed, search, leaderboard, public pages with SSR) are routed to a read replica; writes go to the primary. The repository layer in `06-backend` manages this routing.
- **Caching (Redis):** frequent, rarely-changing results — leaderboard (TTL of a few minutes), featured vendor/collection pages, counters, hot search results — are cached in Redis. Event-driven invalidation when data changes.
- **Denormalized counters** (Section 4.3) are themselves a scalability layer (avoiding heavy COUNT/AVG).
- **Connection pooling:** PgBouncer (transaction mode) in front of Postgres to manage NestJS/Prisma connections at scale.
- **pgvector in Phase 2:** vector search on the same Postgres up to a reasonable limit; if it grows, a separate vector DB.

### 7.2 Migration

- **Tool:** Prisma Migrate. Each change is a versioned migration with a timestamp (`YYYYMMDDHHMMSS_<name>`). Migrations are in git and run in CI on staging before production.
- **Extensions (the first migration):** `postgis`, `unaccent` (Persian FTS), and in Phase 2 `vector`. UUID v7 is generated in the app (or the `pg_uuidv7` extension if decided later).
- **Table creation order (FK dependencies):**
  1. No dependency / reference: `users`, `interests`, `tags`, `badges`.
  2. `media_assets` (soft FK to owner; hard FK only uploaded_by→users).
  3. Dependent on users/references: `user_interests`, `vendors` (FK to media/users), `vendor_tags`, `menu_items`.
  4. Dependent on vendors: `reviews`, `events`, `collections`.
  5. Dependent on reviews/events/collections: `review_tags`, `review_votes`, `event_user_actions`, `collection_vendors`, `saved_vendors`, `saved_collections`, `user_vendor_actions`.
  6. moderation/growth: `vendor_submissions`, `reports`, `chatbot_prompts`, `user_badges`, `reputation_ledger`, `admin_audit_logs`.
  7. Adding circular FKs (such as `vendors.hero_media_id`→media, `users.avatar_media_id`→media) via `ALTER TABLE` after both sides are created, or nullable + deferred.
- **Initial seed data (idempotent, with upsert by slug):**
  - `interests` — the complete list per `interest_category` (general/food/vibe/neighborhood + Tehran neighborhoods).
  - `tags` — per `tag_category` (cuisine: برگر (burger)/پیتزا (pizza)/قهوه (coffee)/..., vibe, occasion, feature, review_sentiment: «خوشمزه بود» (it was delicious)/«گرون بود» (it was expensive)/«دوباره می‌رم» (I'll go again)...).
  - `badges` — exactly the 8 badges from the table in Section 4.2 of the reference, with specified `condition_type`/`condition_value`.
  - An initial `super_admin` user (from env, not hardcoded).
  - (optional) A few sample `vendor`/`collection` records for staging.
- **Versioning and rollback:** each migration must have an up; for destructive changes, a separate migration with explicit backfill (not a sudden drop of a data-heavy column). Backward-compatible changes (adding a nullable column, adding an index `CONCURRENTLY` in production) are preferred for zero downtime.
- **Indexes in production:** build indexes with `CREATE INDEX CONCURRENTLY` outside the migration transaction to avoid table locks on high-traffic tables.

---

## 8. Added Helper Tables and Explanation of Polymorphic Relations

In addition to the 25 listed tables, the following notes complete the design:

### 8.1 Polymorphic Relations (soft FK)

Three points in the design have a polymorphic relationship that **has no hard FK** (because they point to different tables):

| Table | Columns | What it points to | Why not a hard FK |
|---|---|---|---|
| `reports` | `(entity_type, entity_id)` | vendor/review/event/collection/tag | a single column cannot FK to 5 tables |
| `admin_audit_logs` | `(entity_type, entity_id)` | any entity | high variety + historical append-only |
| `media_assets` | `(owner_type, owner_id)` | vendor/collection/event/review/user/menu_item | gallery polymorphism |

**Integrity management:** because we have no hard FK, integrity is ensured at the **service level** (checking the entity's existence before insert) + a periodic **orphan-finder job** (finding media/reports whose owner/entity has been deleted). The benefit: flexibility and no cross-table locking; the cost: application-enforced integrity. This trade-off is a deliberate choice for polymorphism.

### 8.2 Optional "vote on your own review" Trigger

The rule "a user must not vote on their own review" (Section 4.2 of the reference), because it requires a lookup to `reviews.user_id`, is not possible with a simple CHECK. The main enforcement is in the service; as defense-in-depth, a `BEFORE INSERT/UPDATE` trigger on `review_votes` can check `NEW.user_id <> (SELECT user_id FROM reviews WHERE id = NEW.review_id)` and raise on a violation. **MVP decision:** enforcement in the service is sufficient; the trigger remains documented as the stricter option.

### 8.3 Proposed Helper Tables (outside the 25 mandatory ones)

| Table | Status in MVP | Rationale |
|---|---|---|
| `otp_requests` | **optional / preferably Redis-only** | rate-limit and TTL for OTP in Redis is sufficient (Section 5 of the reference). If an SMS-sending audit is needed, a lightweight table `(id, phone_number, sent_at, ip, status)` is added. In MVP, Redis only. |
| `refresh_tokens` | **optional** | if we want the refresh token to be stateful/revocable, a table `(id, user_id, token_hash, expires_at, revoked_at, device, created_at)`. MVP can keep the JWT refresh in Redis; for more secure revocation, this table is suggested (final decision in `06-backend`/`10-security`). |
| `analytics_events` | **in PostHog, not Postgres** | per Section 5 of the reference, event tracking is in PostHog; a DB table only if there is a specific need (and then partitioned). |

These helper tables are **not implemented in MVP unless needed** and are documented purely for the completeness of the design and informed decision-making. Any definitive need for them is finalized in `06-backend-architecture.md` and `10-security-privacy-moderation.md`.

---

> **Summary:** This design covers the 25 canonical tables + 3 optional helpers with UUID v7 (a uniform PK), a separate slug for public pages, PostGIS for geo, Persian FTS, denormalized counters with a reconciliation job, and a reserved pgvector column for Phase 2. All names, enums, and rules are aligned exactly with `00-shared-conventions.md`. The implementation of the services, transactions, and queues is in [`06-backend-architecture.md`](./06-backend-architecture.md).
