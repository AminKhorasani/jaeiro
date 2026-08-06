# 11 — Jairo Roadmap & Release Plan

> Purpose of this document: turn the product strategy and scope into a **scheduled execution path** — three product phases with clear exit criteria, breaking the MVP into interdependent milestones, a seeding strategy to solve cold start, a launch checklist, metrics gates between phases, and risk management. This file tells the team "what, in which order, with which team, and when it is ready for the next phase."

Version: `v1.0 (MVP)` — Date: 1405/04 (June 2026) — Scope: Tehran only.

> Canonical reference: all names, enums, statuses, the reputation formula, stack decisions, and success metrics come from [`00-shared-conventions.md`](./00-shared-conventions.md) and [`01-product-strategy-prd.md`](./01-product-strategy-prd.md). Every open decision requiring stakeholder approval is listed in [`12-open-questions-decisions.md`](./12-open-questions-decisions.md). If you see a contradiction anywhere, `00` takes precedence.

---

## 0. Principles Governing This Roadmap

Before the details, four principles from which all sequencing decisions and gates are derived:

1. **Data before Intelligence:** The order of the phases comes directly from the Moat (PRD section 1.4). First the user base and a clean, experience-centric dataset are built, then AI is layered on top. For this reason the real chatbot is **deliberately** kept out of Phase 1, and entry into Phase 2 is locked behind a **data-volume gate** (section 5).
2. **Sequencing by dependency, not by wish:** Each milestone starts only when its data/technical prerequisite is ready. For example, reviews are meaningless before vendors and auth exist; reputation is meaningless before reviews.
3. **Timing is relative, not calendar-locked:** Everything is expressed in terms of sprints (assumed to be 2-week units) and dependencies, not fixed dates. The team can shorten/lengthen a sprint without breaking the sequencing logic.
4. **Commitment to Non-Goals (anti scope creep):** Risk R-8 (scope creep) is the most serious threat to the schedule. Any request outside the scope of the current phase goes to `12-open-questions-decisions.md`, not into the current sprint.

> Definition of units in this document: **Sprint = 2 weeks**. **Milestone = a coherent set of deliverables that usually takes 1 to 2 sprints**. Teams: **BE** (Backend / NestJS), **FE** (Frontend / Next.js), **Design** (UX/UI + Design System), **Admin** (admin panel + moderation tooling and seeding operations), **Data/Infra** (DevOps, Postgres/PostGIS, Redis, PostHog).

---

## 1. The Three Product Phases (Product Phases)

The three main product phases. Each phase has: **Goal**, **Features**, **data/technical prerequisites**, and **Exit Criteria** for moving to the next phase. (Phase 0 — Foundation appears in PRD section 12 as the infrastructure before the MVP; here we absorb it as milestones M0–M1 inside the Phase 1 Release Plan so that we have a continuous path.)

### 1.1 Phase 1 — MVP (Public Launch)

The version that the full PRD [`01`](./01-product-strategy-prd.md) defines. **Without a real chatbot.**

#### Goal
Build the **initial Tehran user base** + fully launch the **participation loop** (review → moderation → vote → reputation → badge) + collect **structured, clean, experience-centric data** + record **"where should I go?" prompts** as the dataset for the future chatbot — on top of infrastructure that is ready for Phase 2 AI from the very beginning (an embedding-ready schema).

#### Features (aligned with the scope in PRD section 5.1)
- **Community & Auth:** signup/login via phone+OTP (Kavenegar), JWT+Refresh, interests onboarding, profile completion, `newcomer` badge.
- **Discovery & Map:** Neshan map (Leaflet rendering) + list, combined filtering by `vendor_type`/`tag_category` (`occasion`/`vibe`/`cuisine`/`feature`), Persian Postgres FTS search.
- **Vendor pages:** SSR vendor page (SEO) with `MenuItem`, `VendorTag`, `hero_image`, only `approved` reviews, and actions.
- **Reviews:** submitting an experience-centric review with a mandatory `review_experience_type` + `ReviewTag` + photo + mandatory moderation.
- **ReviewVote:** `helpful`/`not_helpful` voting with the rules from canon section 4 (toggle, not on your own review, only on `approved`).
- **Vendor actions:** `SavedVendor`, `UserVendorAction` (`want_to_go`/`visited`).
- **VendorSubmission:** vendor suggestion by a user + moderation.
- **Events:** event list/page, `EventUserAction` (`interested`/`going`/`went`), "ongoing/finished" logic.
- **Collections:** curated collections (admin-only in MVP), `SavedCollection`.
- **User ranking:** the canon reputation formula, `Badge`/`UserBadge`, `rank`, and a weekly leaderboard (background job).
- **Admin panel:** moderation queue, vendor/collection/event CRUD, handling reports, reputation/ledger, `AdminAuditLog`, seeding tools.
- **Chatbot prompt (Coming Soon):** a "where should I go?" box that stores `ChatbotPromptWaitlist` with `detected_intent` (rule/keyword) and `suggested_collection_ids` — **without an intelligent answer**.
- **Reports:** reporting a problem on entities (`report_entity_type` + `report_reason`).
- **Profile:** badges, `reputation_score`, statistics, action history (without exposing the phone number).
- **Analytics:** PostHog events (PRD section 10 and [`09-analytics-tracking.md`](./09-analytics-tracking.md)).

#### Data/technical prerequisites (Prerequisites)
- **Technical:** Postgres 15 + PostGIS, NestJS, Next.js 14+ (App Router), Redis + BullMQ, Neshan/Kavenegar/ArvanCloud integration, PostHog (self-hosted), CI/CD + Docker, a clean embedding-ready schema (a reserved `embedding vector` column without activation).
- **Data:** an admin-seeded content core **before launch** (section 3 — Internal Seeding): a meaningful minimum of vendors/collections/events + populated `interests`, `tags`, and `badges` reference lists.

#### Exit Criteria (→ entry into Phase 2)
Exiting Phase 1 is not merely "being launched"; it is **reaching the threshold of sufficient data for the chatbot to become sensible**. The conditions (aligned with the metrics gate in section 5):
1. **Product stability:** uptime ≥ 99.5% stable, 5xx error rate below threshold, internal moderation SLA in place (R-2).
2. **Data threshold (data-volume gate):** reaching the minimum approved reviews / approved vendors / recorded prompts per section 5 — because the Phase 2 chatbot is worthless without this volume.
3. **Data quality:** review approval rate ≥ 70%, a meaningful `detected_intent` distribution (not just `unknown`/`general`), low dataset contamination (R-5).
4. **Active user base:** WAU/MAU growing per the PRD's initial target, an acceptable ratio of "contributors" (those with at least one review/vote/submission).
5. **NSM trending up:** "high-quality structured experiences per week" has a stable upward trend.

---

### 1.2 Phase 2 — Intelligence Layer (initial chatbot + light personalization)

#### Goal
**Activating the intelligence layer on Jairo's accumulated data** — turning "where should I go?" from a waitlist into a real answer based on proprietary data, plus light recommendation and personalization that reinforce the participation loop and retention. This phase moves the Moat from "collecting data" to "creating value from data."

#### Features (exactly per the request)
- **Initial chatbot on Jairo data:** answering "where should I go?" with retrieval over `vendors`/`reviews`/`collections` (activating `pgvector` + embeddings over review text/tags/experience_type/prompt). Start with rule/keyword + retrieval, not a heavy model.
- **Simple recommendation:** suggesting vendors/collections based on implicit signals (`SavedVendor`, `UserVendorAction`, reviewed tags) and occasion/vibe.
- **Light personalization:** a personalized home page based on `UserInterest` + discovery behavior (without a social feed).
- **User photos:** uploading multiple photos by the user on a review/vendor with moderation (evolution of `MediaAsset` from the simple `hero_image` field).
- **Better verified visit:** upgrading the `visited` signal to a more trustworthy verified visit (e.g., geo/time-based or behavioral-pattern verification) for better review weighting.
- **Better reputation algorithm:** beyond the linear MVP formula — quality weighting, more advanced anti-gaming (R-3), time decay, the user's topical credibility.
- **Smart collection suggestions:** semi-automatic generation of collections from data clusters and frequent prompts (the foundation of the chatbot's categorized answers).

#### Data/technical prerequisites (Prerequisites)
- **Data (strict):** passing the **data-volume gate** of section 5 — a sufficient volume of approved reviews, approved vendors, and prompts with a meaningfully distributed `detected_intent`. Without this, the chatbot and recommendation have no quality.
- **Technical:** activating `pgvector` + an embedding-generation pipeline (batch + incremental on BullMQ), inference infrastructure (selecting the embedding/LLM model — decision in `12`), a light feature store for personalization, a tool for evaluating answer quality.
- **Product:** chat UX design and fallback states (when data is scarce for an intent), a moderation policy for user photos.

#### Exit Criteria (→ entry into Phase 3)
1. **Chatbot adoption:** the actual chatbot usage rate and satisfaction (helpful-answer rate / click-through on a suggestion) above the target threshold.
2. **Recommendation/personalization effect:** a measurable improvement in retention and discovery-per-user relative to the Phase 1 baseline.
3. **Data and reputation maturity:** the new reputation algorithm is stable and anti-gaming is effective; user photo quality is under moderation control.
4. **AI stability:** inference cost/latency within an acceptable range, a stable embedding pipeline.
5. **Monetization-readiness signal:** observable vendor-side demand for presence/engagement (the foundation of the Phase 3 business panel).

---

### 1.3 Phase 3 — Business & Scale (business panel, reservations, monetization, mobile, city expansion)

#### Goal
Turn Jairo from a discovery community into a **two-sided platform** with value for businesses and a revenue path, and **scalability** beyond Tehran and beyond the web.

#### Features (exactly per the request)
- **Vendor self-service panel:** a dashboard for the business owner (visit statistics, information management, replying to reviews).
- **Claim vendor:** the process of claiming and verifying ownership of an existing `Vendor` by a business.
- **Reservation:** table/capacity reservations (the first transactional capability — a Phase 1 Non-Goal).
- **Partnerships:** contracts and special presence.
- **Promotions:** vendor discounts/special offers (with quality control).
- **Fuller AI:** a more advanced chatbot, richer answers, possibly multi-step generation/recommendation.
- **Native mobile app:** (JWT is compatible from Phase 1).
- **Multi-city:** lifting the "Tehran only" restriction.

#### Data/technical prerequisites (Prerequisites)
- **Product/legal:** the business model and contracts, a conflict-of-interest policy (real reviews vs. promotions), payment/reservation requirements (PSP, settlement).
- **Technical:** multi-tenancy/city dimensions in the schema, a payment/reservation framework, a mobile app (React Native or similar), strengthening the AI infrastructure.
- **Data:** sufficient vendor coverage and user demand in the next target city before expansion.

#### Exit Criteria
This phase is the end of the current horizon; its exit criteria are defined as **growth/revenue targets** (claim rate, promotion/reservation revenue, stability of the second city) and the details fall outside the scope of this version of the document.

---

### 1.4 Compact Phase Overview

| Axis | Phase 1 — MVP | Phase 2 — Intelligence | Phase 3 — Business & Scale |
|---|---|---|---|
| Focus | user base + collecting clean data | creating value from data (light AI) | two-sided platform + scale |
| Chatbot | Coming Soon (prompt only) | initial, on Jairo data | fuller |
| Financial transactions | none | none | reservations/promotions |
| Vendor side | admin builds the vendor | — | self-service + claim |
| Scope | Tehran only, web only | Tehran, web | multi-city, web + mobile |
| Entry gate | seed + infrastructure stability | **data-volume gate** (section 5) | chatbot adoption + monetization signal |

---

## 2. Detailed MVP Release Plan (Phase 1)

Breaking Phase 1 into milestones M0…M11 with a **logical order and dependencies**. The sequence is exactly as proposed: infrastructure/auth → DB + initial admin → seed vendors + map → vendor page + SEO → review + vote + moderation → reputation + badge + leaderboard → events + collections → add vendor → chatbot coming soon → reports → polish/launch.

> Each milestone has: a **Deliverable** (a specific, deliverable output), **involved teams**, and a **dependency** (which milestones must have finished before it). The length estimate of each milestone is relative (sprints).

### M0 — Foundation: Infrastructure + Auth
- **Deliverable:** setting up Postgres 15 + PostGIS, Redis + BullMQ, the NestJS skeleton (modularization, basic RBAC, error/response convention), the Next.js 14 skeleton (App Router, Tailwind RTL, TanStack Query, Zustand), CI/CD + Docker, PostHog (self-hosted). **Full Auth:** phone+OTP with Kavenegar, OTP in Redis with a 120s TTL, rate-limiting (per phone + per IP), short-lived JWT access + revocable refresh. Canon rule 5 (the phone number is never in the public API) is in place from here.
- **Teams:** Data/Infra (lead), BE, FE, Design (base RTL system).
- **Dependency:** — (starting point; equivalent to Phase 0 — Foundation in the PRD).
- **Estimated length:** ~2 sprints.

### M1 — Full DB Schema + Initial Admin + RBAC
- **Deliverable:** full implementation of the schema per [`05-database-schema-erd.md`](./05-database-schema-erd.md) and canon (all tables, enums, unique constraints, soft delete, `reputation_ledger`, `admin_audit_logs`, the reserved `embedding vector` column without activation). A separate admin panel skeleton (`admin.jairo.app`) with RBAC (`admin`/`super_admin`), admin login, and **initial Vendor CRUD** (with a unique `slug` + PostGIS location) + automatic recording in `AdminAuditLog`. Populating the reference tables: `interests`, `tags`, `badges`.
- **Teams:** BE (lead), Admin, Data/Infra.
- **Dependency:** M0.
- **Estimated length:** ~2 sprints.

### M2 — Seed Vendors + Map (basic Discovery)
- **Deliverable:** Neshan integration (Leaflet rendering), a bbox/PostGIS query endpoint for the markers of `active` vendors, map + list on the frontend, clustering at low zoom. **Start of internal seeding operations** (section 3) using the M1 admin CRUD tool: entering the initial core of vendors. Basic `vendor_type` filter.
- **Teams:** FE (map lead), BE (geo query), Admin (seeding), Design.
- **Dependency:** M1 (needs Vendor CRUD and schema).
- **Estimated length:** ~2 sprints.

### M3 — Vendor Page + SEO + Full Search/Filter
- **Deliverable:** the SSR vendor page (SEO, Persian metadata, `slug`) with `MenuItem`, `VendorTag`, `hero_image` (ArvanCloud), and a placeholder for the review section (still empty). Full combined `tag_category` filtering (`occasion`/`vibe`/`cuisine`/`feature`) as AND + displaying the result count. Persian Postgres FTS search. 404 logic for non-`active`/`deleted` vendors.
- **Teams:** FE (lead, SSR), BE (FTS + endpoints), Design, Admin (adding MenuItem/Tag during seed).
- **Dependency:** M2.
- **Estimated length:** ~2 sprints.

### M4 — Review + Vote + Moderation (the heart of the Moat)
- **Deliverable:** a review-submission form with a mandatory `review_experience_type` + `ReviewTag` + text + optional photo → initial `pending` status. Showing only `approved` reviews on the vendor page. Editing/deleting your own review (edit → back to `pending`; delete → soft + reversing the delta). **ReviewVote** (`helpful`/`not_helpful`) with the rules of canon section 4 (toggle, not on your own review, only `approved`, unique). **Moderation queue in the admin panel:** approve/reject/flag + recording in `AdminAuditLog` + optimistic lock to prevent double-action (EC-15).
- **Teams:** BE (lead, moderation + vote rules), FE, Admin (moderation queue), Design.
- **Dependency:** M3 (needs the vendor page and auth).
- **Estimated length:** ~2 sprints.

### M5 — Reputation + Badge + Leaderboard
- **Deliverable:** an event-driven implementation of `reputation_ledger` (each event: delta + reason), the canon formula, displaying `max(0, score)`. Connecting deltas to M4 events (review approved +10, helpful +3, not_helpful −1) with correct reversal on edit/delete/vote change. BullMQ background jobs for badge evaluation (canon conditions), computing `rank`, and the weekly leaderboard (sum of deltas over 7 days). Displaying badge/score/rank in the profile section. The `newcomer` badge with profile completion = 100%.
- **Teams:** BE (lead, ledger + jobs), FE (profile + leaderboard), Design.
- **Dependency:** M4 (scoring events come from review/vote).
- **Estimated length:** ~1 to 2 sprints.

### M6 — Events + Collections (+ save actions)
- **Deliverable:** **Events:** admin event CRUD, event list/page with "ongoing/finished" logic (canon rule 4), `EventUserAction` (`interested`/`going`/`went`), counting toward the `event_goer` badge. **Collections:** admin CRUD (curated), an SSR collection page with `CollectionVendor` ordering, `SavedCollection` (toggle). **Vendor actions:** `SavedVendor` (toggle/idempotent) and `UserVendorAction` (`want_to_go`/`visited` with unique and a UI suggestion). Initial event/collection seed.
- **Teams:** BE, FE, Admin (CRUD + seed), Design.
- **Dependency:** M3 (vendor), M0 (auth). Can proceed partly in parallel with M5 since it does not depend on the ledger (except the badge counting).
- **Estimated length:** ~2 sprints.

### M7 — Add Vendor (VendorSubmission)
- **Deliverable:** a vendor-suggestion form by the user (name, `vendor_type`, location on the map/address, suggested tags) → `vendor_submission_status=pending`. The submission queue in admin: approve (→ creating a `Vendor` + `+25` ledger) / reject / `duplicate` (without points) / `needs_more_info` (feedback to the user) + audit log.
- **Teams:** BE (lead), FE (form + map), Admin (submission queue), Design.
- **Dependency:** M5 (needs the ledger for +25), M2 (map for location selection), M4 (the moderation pattern).
- **Estimated length:** ~1 sprint.

### M8 — Chatbot Prompt Waitlist (Coming Soon)
- **Deliverable:** a "where should I go?" box with a `Coming Soon` label on the home page. Recording `ChatbotPromptWaitlist` with `detected_intent` (rule/keyword from `chatbot_intent`) and `suggested_collection_ids`. Allowed for Guests (`user_id` nullable) — to collect the dataset from day one. A friendly confirmation message + (optional) a few related collection suggestions. The `chatbot_prompt_submit` event with the `detected_intent` property.
- **Teams:** BE (intent rule + storage), FE (box UI), Design.
- **Dependency:** M6 (for `suggested_collection_ids` it needs collections to exist). Light and low-risk; intentionally late in the sequence since it only collects the dataset and is not depended upon by the rest.
- **Estimated length:** ~1 sprint.

### M9 — Reports
- **Deliverable:** recording a `Report` on entities (`report_entity_type` + `report_reason`) with an `open` status. The report queue in admin: `in_progress`/`resolved`/`dismissed` + audit log; resolved-as-valid → `+5` ledger for the reporter.
- **Teams:** BE, Admin (reports queue), FE (report form), Design.
- **Dependency:** M5 (ledger for +5), and the existence of reportable entities (M4/M6/M7).
- **Estimated length:** ~1 sprint.

### M10 — Analytics + Full Profile + Onboarding
- **Deliverable:** full implementation of PostHog events (the list in PRD section 10), observing the server-side convention for moderation/scoring events (`review_approved`, `badge_earned`, `reputation_changed`, `vendor_submission_approved`). Completing onboarding (selecting ≥3 interests, weighted fields, profile completion 0–100). The full profile page (badge/score/statistics/history). Funnels and basic dashboards for go/no-go.
- **Teams:** FE (lead onboarding/profile), BE (server-side events), Data/Infra (PostHog), Design.
- **Dependency:** in practice it connects to all features; it is best to stabilize it near the end (many events also have initial instrumentation in earlier milestones, and here they are completed/verified).
- **Estimated length:** ~1 to 2 sprints (partly in parallel with M6–M9).

### M11 — Polish, Hardening & Launch
- **Deliverable:** full execution of the **Launch Checklist** (section 4), meeting the NFRs (Performance: SSR TTFB < 800ms, read p95 < 300ms; map < 1s), graceful degradation for Neshan/Kavenegar/ArvanCloud (EC-12), load testing, a security review (aligned with [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md)), basic accessibility, an RTL/Persian review, finalizing the seed, and a **go/no-go** meeting.
- **Teams:** all teams.
- **Dependency:** M0–M10.
- **Estimated length:** ~1 to 2 sprints.

### 2.1 Dependency Graph

```
M0 (Infra+Auth)
  └─> M1 (DB+Admin+RBAC)
        └─> M2 (Seed+Map)
              └─> M3 (Vendor Page+SEO+Search/Filter)
                    ├─> M4 (Review+Vote+Moderation)
                    │     └─> M5 (Reputation+Badge+Leaderboard)
                    │           ├─> M7 (Add Vendor)        [+M2 for map]
                    │           └─> M9 (Reports)           [+entities]
                    └─> M6 (Events+Collections+Saves)      [parallel with M5; needs M3]
                          └─> M8 (Chatbot Prompt)          [needs collections from M6]
M10 (Analytics+Profile+Onboarding)  ── connected to all, stabilized near the end
M11 (Polish+Launch)  ── after M0–M10
```

**Critical Path:** `M0 → M1 → M2 → M3 → M4 → M5` is the value backbone (from auth to the full participation loop). A delay in any of them pushes back the launch. M6/M8/M9/M10 have parallelization capacity.

---

## 3. Internal Seeding Strategy (solving Cold Start)

### Why seeding before launch is mandatory
Risk R-1 (content cold start) is the most serious threat to the day-one experience. The chain of reasoning:

- Jairo is an **experience community**, not a directory (the canon golden principle). A new user's value comes from **existing content**.
- If the day-one user sees an empty map, a review-less vendor page, and an empty collection → they do not perceive the value → they leave (churn) → the participation loop never ignites.
- So **the admin must build the initial core** so that the first user sees a "live product": a populated map, a few attractive collections, a few events, and a minimum of real experiences. This core is **the fuel that ignites the loop** (the user sees, gets inspired, posts a review/submission, earns points, others see them…).
- This is precisely PRD assumption A-5: "The volume of initial seeded content is sufficient to start the loop."

### Minimum Seed for Meaningful Launch
The numbers serve as a **proposed operational target** for launch day (finalized in [`12-open-questions-decisions.md`](./12-open-questions-decisions.md)). Philosophy: "depth in a few high-demand neighborhoods, not a shallow spread across all of Tehran."

| Content type | Proposed minimum | Rationale |
|---|---|---|
| **Vendors** (`active`) | ~150–300 | The map should not look empty; focus on 5–8 high-demand neighborhoods (e.g., Velenjak, Jordan, Enghelab, …) with all `vendor_type`s. |
| **Reviews** (`approved`) on key vendors | ~1–3 reviews on at least 30–50 flagship vendors | At minimum, flagship pages must show an "experience," not just an address. (Seed reviews with transparency and per the content policy.) |
| **Collections** (curated) | ~8–15 | occasion/vibe themes ("جای دنج برای دیت" (a cozy spot for a date), "کافه‌ی کارِ با لپ‌تاپ" (a café for working with a laptop), "فوتبال با رفقا" (football with friends)) — they tie directly to product positioning and fuel the chatbot's `suggested_collection_ids`. |
| **Events** (`active`, ongoing) | ~5–15 | Shows the product is "alive"; real short-term events. |
| Reference tables | complete | `interests`, `tags` (all `tag_category`s), `badges` (per the canon table) — a prerequisite for onboarding, filtering, and reputation. |

> This operation is done with the M1/M2/M6 admin CRUD tools and is filled gradually across milestones M2 (vendors), M3 (menu/tags), M6 (collections/events), and finalized in M11. Quality > quantity: each seed item must meet the same user-moderation standard so that the dataset (moat) stays clean from day one (R-5).

---

## 4. Launch Checklist + Go/No-Go

The Phase 1 launch-readiness checklist, grouped. Each item must be checked before go.

### 4.1 Product
- [ ] All features in the scope of PRD section 5.1 implemented and tested end-to-end.
- [ ] The full loop works: signup → onboarding → discovery → review → moderation → approve → vote → reputation → badge.
- [ ] Guest actions correctly route to signup; a Guest can view/submit public content + a prompt.
- [ ] The minimum seed (section 3) loaded and verified.
- [ ] Brand tone and the Persian UI copy (canon section 7) reviewed.

### 4.2 Technical
- [ ] Performance NFRs met (SSR TTFB < 800ms, read p95 < 300ms, map < 1s).
- [ ] uptime/health-check and alerting in place; target ≥ 99.5%.
- [ ] graceful degradation for Neshan/Kavenegar/ArvanCloud (EC-12) tested (each service taken down in a controlled way).
- [ ] background jobs (BullMQ: reputation, badge, rank, leaderboard) stable + monitoring.
- [ ] migrations and a rollback plan ready; regular DB backups enabled.
- [ ] CI/CD green; staging environment equivalent to production verified.
- [ ] the `embedding vector` column present but inactive as a reserve (Phase 2 readiness).

### 4.3 Content
- [ ] Reference tables complete: `interests`, `tags`, `badges`.
- [ ] Seed vendors/collections/events at moderation-grade quality.
- [ ] Persian SEO metadata for vendor/collection/event pages (`slug`, title, description) verified; sitemap/robots ready.
- [ ] No placeholder or test content left in production.

### 4.4 Security
- [ ] Canon rule 5: the mobile number is never returned in any public API response (explicit test).
- [ ] OTP/API rate-limiting active and tested; short-lived JWT access + revocable refresh.
- [ ] Admin RBAC (`admin`/`super_admin`) and the `admin.jairo.app` separation applied.
- [ ] `AdminAuditLog` records all admin actions (approve/reject/edit/ban/merge/manual_adjust).
- [ ] Mandatory moderation: no `Review`/`VendorSubmission` becomes public without `approved` (canon rule 1).
- [ ] A security review per [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md) done; TLS/secret management in place.

### 4.5 Analytics
- [ ] All events of PRD section 10 are recorded in PostHog and visible on a dashboard.
- [ ] Moderation/scoring events sent server-side (`review_approved`, `badge_earned`, `reputation_changed`, `vendor_submission_approved`).
- [ ] Key funnels (signup, first review, Guest→Registered) and the success-metrics dashboards (PRD section 9) ready for monitoring from day one.

### 4.6 Go / No-Go Criteria
A go/no-go meeting with the CPO/CTO/Admin lead present. **Go** only if all of the following hold:

| Axis | Go condition | If not met |
|---|---|---|
| Functional | the full loop and the scope features work without a blocker bug | **No-Go** |
| Seed/Cold-start | the minimum data of section 3 present and high-quality | **No-Go** |
| Performance/Stability | NFRs and health-checks green, no critical regression | **No-Go** |
| Security/Privacy | rule 5 + moderation + audit + RBAC verified; no critical finding in the security review | **No-Go** (any critical finding = blocker) |
| Analytics | events and basic dashboards active (to measure same-day) | **Soft No-Go** (can go with temporary manual monitoring if everything else is green) |
| External deps | graceful degradation for Neshan/Kavenegar/ArvanCloud tested | **Soft No-Go** (at minimum a clear error message is mandatory) |

---

## 5. Metrics Gates Between Phases (Phase Gates)

This section answers the key question: **what thresholds are needed for Phase 2 — especially the chatbot on data — to become sensible?** Since the chatbot and recommendation need **a sufficient volume of data**, entry into Phase 2 is locked behind a data-volume gate, not behind the calendar.

### 5.1 Gate logic
The chatbot on Jairo data (retrieval/embedding) only gives a high-quality answer when, for the frequent intents (`find_date_spot`, `find_cafe`, `find_football_spot`, …), **enough covering vendors and tagged approved reviews** exist. Recommendation also needs sufficient behavioral signal (`SavedVendor`/`UserVendorAction`). Therefore the gate is **multi-dimensional**: volume, quality, and coverage all together.

### 5.2 Phase-2 Entry Gate thresholds
The thresholds are derived from the success metrics of PRD section 9 (the initial 3-month target). The gate means "this level has been reached and the upward trend is stable."

| Signal | Source | Proposed gate threshold | Why it is needed for Phase 2 |
|---|---|---|---|
| **Registered users** | verified `users` | ≥ ~3,000 | a minimum user base for personalization/feedback. |
| **WAU / MAU** | PostHog | WAU ≥ ~800 / MAU ≥ ~2,000 stable | without active users, the chatbot is not used. |
| **`approved` reviews** | `reviews` | ≥ ~1,500 (approval rate ≥ 70%) | **the main fuel for chatbot retrieval**; quality = dataset cleanliness. |
| **`active` vendors** (seed + user) | `vendors` | sufficient coverage, including ≥ ~200 user-verified vendors | without coverage, the chatbot gives empty answers for intents. |
| **chatbot prompts** | `chatbot_prompts` | ≥ ~2,500 with a meaningful `detected_intent` distribution | **the direct NLU dataset**; it shows which intents have demand and where data is scarce. |
| **votes** | `review_votes` | ≥ ~5,000 | a quality signal for the AI to weight credible sources. |
| **NSM** | composite | ≥ ~400 high-quality experiences/week, upward trend | the overall health metric of the moat; it guarantees data accumulates fast enough. |

> **Gate rule:** entry into Phase 2 requires the simultaneous satisfaction of the "approved reviews," "vendor coverage," and "prompt volume" thresholds (the three critical sides of the chatbot). The rest are supporting signals. If the volume is reached but the **intent distribution** is imbalanced (e.g., 80% one intent), the chatbot can be activated **in a limited way only for intents with sufficient coverage** (gradual rollout).

### 5.3 Phase 2 → Phase 3 gate
Entry into Phase 3, instead of data volume, is locked to a **market and adoption signal**: chatbot usage/satisfaction rate above target, retention improvement from personalization, and observable vendor-side demand (the foundation of monetization). The details are finalized in `12` as the phase approaches.

---

## 6. Risks and Mitigations (Schedule, Cold-start, External Deps)

This section focuses on the risks of **scheduling**, **cold-start**, and **external dependencies** (complementing the risk table in PRD section 11.2).

| # | Risk | Domain | Impact on the roadmap | Mitigation |
|---|---|---|---|---|
| RR-1 | **Scope creep** (early addition of the chatbot/a Phase 2/3 feature to the MVP) | scheduling | the launch falls behind, focus is diluted | strict commitment to Non-Goals (R-8); every request → `12`, not the current sprint; CPO ownership over the scope gate. |
| RR-2 | **Delay on the critical path** (M0→M5) | scheduling | the entire launch slips | protect the critical path; parallelize M6/M8/M9/M10; a time buffer in M11; weekly review of dependencies. |
| RR-3 | **Content cold start** | cold-start | empty map/pages, day-one churn, the loop does not ignite | the seeding strategy of section 3 as a go/no-go item; deep focus on a few neighborhoods; +25 submission points to encourage participation (R-1). |
| RR-4 | **Moderation bottleneck** after launch | cold-start/quality | delay in content going public, dissatisfaction, slowing of dataset growth | efficient moderation tooling in M4/the admin panel, queue prioritization, an internal SLA, sufficient admin capacity in the first days (R-2). |
| RR-5 | **Neshan integration** (map/geocoding) | external dep | delay in M2/M3; an unstable map | early start of the integration in M2, a map-layer abstraction for future replacement (Mapbox/Google — canon), graceful degradation + caching of markers (EC-12). |
| RR-6 | **Kavenegar** (OTP) | external dep | blocking signup (the entry path for the whole product) | retry + a queue for SMS, a clear error message, rate-limiting, a future alternative SMS.ir (canon); testing the down case in M11 (EC-12). |
| RR-7 | **ArvanCloud Object Storage** (photos) | external dep | vendor/review photos do not load | S3 SDK abstraction, fallback to a placeholder, CDN cache, an outage test in M11. |
| RR-8 | **reputation/vote gaming** | quality/Phase 2 scheduling | contamination of the quality signal → the Phase 2 gate becomes invalid | unique constraints + monitoring of suspicious patterns + recalculation + `manual_adjust` by super_admin (R-3); a better reputation algorithm in Phase 2. |
| RR-9 | **Not reaching the Phase-2 gate in the expected time** | phase scheduling | the chatbot becomes sensible late | accepting that the gate is not calendar-based; strengthening the participation loop in Phase 1.5 (CTAs, easier sign-up), analyzing prompts to target more seeding in low-coverage neighborhoods/intents. |
| RR-10 | **Mutual data dependency of milestones** (e.g., M8 on M6's collections) | scheduling | half-finished/blocked work | the dependency graph of section 2.1 as the planning reference; no milestone starts before its data prerequisite is ready. |

---

## 7. Estimated Timeline Overview (Relative, not calendar-locked)

> Everything is relative (Sprint = 2 weeks). The team can compress/stretch the sprints; what stays fixed is the **dependency order**. Total estimate for the MVP: about 15–19 sprints (≈ 7–9 months), assuming a focused team and possible parallelization.

```
Sprint:    1   2   3   4   5   6   7   8   9  10  11  12  13  14  15 ...
           |---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
M0  Infra+Auth        [████████]
M1  DB+Admin+RBAC             [████████]
M2  Seed+Map                          [████████]      (seeding starts gradually here)
M3  Vendor+SEO+Search                          [████████]
M4  Review+Vote+Mod                                     [████████]
M5  Reputation+Badge                                             [██████]
M6  Events+Collections                                  [████████]   (parallel with M4/M5)
M7  Add Vendor                                                   [████]
M8  Chatbot Prompt                                                   [████]
M9  Reports                                                          [████]
M10 Analytics+Profile      [..gradual instrumentation along the way..][████]
M11 Polish+Launch                                                        [████████] → 🚀
```

| Range (relative) | Axis | Milestones | Result |
|---|---|---|---|
| Sprint ~1–4 | foundation and auth | M0, M1 | infrastructure + DB + admin + user login works. |
| Sprint ~5–8 | discovery and vendor | M2, M3 (+ start of seeding) | map, SEO vendor page, search/filter; the map is no longer empty. |
| Sprint ~9–12 | the heart of the community | M4, M5, M6 (parallel) | the full review→vote→reputation→badge loop + events/collections/saves. |
| Sprint ~12–14 | completing participation | M7, M8, M9, M10 | add vendor, chatbot waitlist, reports, full analytics/profile. |
| Sprint ~14–19 | launch | M11 | polish, hardening, go/no-go → **Public Launch**. |
| Post-launch | Phase 1.5 — Iteration | — | strengthening the loop, fixing the moderation bottleneck, analyzing prompts; monitoring the **Phase-2 gate** (section 5). |
| After passing the gate | Phase 2 | — | chatbot on data + recommendation + personalization + user photos (section 1.2). |
| Later | Phase 3 | — | business panel, claim, reservations, promotions, fuller AI, mobile, other cities (section 1.3). |

> Reminder: entry into Phase 2 is **not calendar-based**; it is tied to passing the data-volume gate (section 5). Phase 1.5 (Iteration, summarized in PRD section 12) is the bridge between launch and reaching that gate.

---

## 8. References

- [`00-shared-conventions.md`](./00-shared-conventions.md) — the canonical reference for names/enums/formula/stack.
- [`01-product-strategy-prd.md`](./01-product-strategy-prd.md) — strategy, scope, success metrics, risks (the basis of the phases and gates).
- [`05-database-schema-erd.md`](./05-database-schema-erd.md) — the schema that M1 implements.
- [`09-analytics-tracking.md`](./09-analytics-tracking.md) — details of the M10 events.
- [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md) — the basis of the M11 security checklist.
- [`12-open-questions-decisions.md`](./12-open-questions-decisions.md) — open decisions requiring approval (seed numbers, exact gate thresholds, the Phase 2 model selection, the scope of the next gates).
