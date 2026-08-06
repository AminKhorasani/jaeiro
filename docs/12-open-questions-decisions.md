# 12 — Open Questions & Product Decisions Needed

> Purpose of this document: to consolidate all the default decisions already made in the canon that only need **stakeholder approval**, plus all the **genuinely open questions** that still lack a definitive answer — together with the CPO's recommendation, the impact on the MVP, and urgency. This file is a sub-document of [`00-shared-conventions.md`](./00-shared-conventions.md); every approved decision must first be recorded/updated in `00` before execution. If you see a conflict, `00` takes precedence.

Version: `v1.0 (MVP)` — Scope: Tehran only — Ownership: CPO (with consensus of CTO and Admin lead).

> ### ⚠️ Decision status update (2026-08)
>
> Several items below have since been **decided and implemented**. This block records the outcome; the original entries are kept for context.
>
> | ID | Outcome |
> |---|---|
> | **D-1** | ⚠️ **Amended.** Backend is **Next.js 15 Route Handlers**, not NestJS. Frontend/DB/Prisma as specified. Ratified. |
> | **D-2** | ⚠️ **Amended.** Map is **Leaflet + free keyless OpenStreetMap/Carto tiles**. No Neshan, no Google, no key, no geocoding/routing in the MVP. Provider abstraction retained for a later Neshan/Map.ir migration. |
> | **D-3** | ✅ **Approved & implemented.** Kavenegar behind a `SmsProvider` seam (`src/lib/sms/`). Needs a live account + approved template before launch. |
> | **D-6** | ✅ **Approved & implemented.** UUID v7 everywhere + slug for public URLs. |
> | **D-7** | ✅ **Approved & implemented.** snake_case payloads, `/api/v1/<plural-kebab>` routes. |
> | **D-8 / D-9** | ✅ **Approved & implemented** with the canon numbers, pending real-data calibration. |
> | **D-10** | ✅ **Approved & implemented.** Vote is toggleable, one per `(review_id, user_id)`, never on your own review, only on `approved` reviews. |
> | **D-11** | ✅ **Approved & implemented.** Moderation-first for Review and VendorSubmission. |
> | **D-14** | ⚠️ **Amended.** Enums are **native Postgres enums**, not `TEXT + CHECK`. Values unchanged. Ratified. |
> | **D-17** | ✅ **Implemented and tightened.** Codes are stored as keyed HMAC (never plaintext), generated with a CSPRNG, verified in constant time, and burned after max attempts. Limits: 60s resend, 5/phone/hour, 10/phone/day, 20/IP/hour, 5 attempts. |
> | **D-12** | ❌ **Not yet implemented.** No refresh-token table; sessions are a single long-lived JWT and are not revocable on ban. Still open. |
> | **Q-2** | ✅ **Decided: one active review per (user, vendor)**, enforced in the database, with an edit path. Editing an approved review re-enters moderation when the rating or text meaningfully changes. This closes the duplicate-review reputation-farming hole. |
> | **Q-4** | ✅ **Decided: option (a)** — single `hero_media_id` per vendor, admin-set URL. `media_assets` remains schema-ready but unused. No user photo upload in the MVP. |

---

## 1. Introduction: Two Types of Items in This Document

This file deliberately separates two completely different types of items so that the stakeholder approval meeting is efficient:

- **(a) Default decisions already made (Decision Log):** Decisions that the technical/product team (acting as CTO/CPO) **have already made** and recorded in the canon (`00`) and other documents. These are not "open"; they have a clear default path and the team can build on them right now. What we want is only **the stakeholder's informed approval** (or a veto with justification). These appear in **Section 2** (the Decision Log table, identifier `D-…`).

- **(b) Genuinely open questions (Open Questions):** Items that **have not yet been decided** and require a choice — either because they have several valid options, or because they depend on future data/market, or because they go beyond the technical scope and involve policy/business. These appear in **Section 3** (broken down by area, identifier `Q-…`) and the high-level business questions in **Section 4**.

The priority summary (Launch blocker / Important but deferrable / Long-term) is in **Section 5**.

> Working rule: any `D-…` item the stakeholder approves → gets marked "approved" and is no longer debated. Any `Q-…` that receives an answer → is promoted to a `D-…` and recorded in `00`.

---

## 2. Decision Log — Canon Decisions Needing Approval

These decisions have been made and are anchored in the documents; the status of all of them is "needs stakeholder approval" unless stated otherwise.

| ID | Topic | Current decision (canon) | Rationale | Risk / impact | Status |
|---|---|---|---|---|---|
| **D-1** | Backend/frontend/database stack | **NestJS** (Node+TS) + **Next.js 14 App Router** (React+TS) + **PostgreSQL 15 + PostGIS** + **Prisma** (canon §5) | Full-stack single language (TS), modular structure and clean RBAC in Nest, SSR/SEO in Next, geospatial search via PostGIS, type-safe migrations | Relative lock-in to the Node ecosystem; the Nest learning curve for a new team | Needs approval |
| **D-2** | Map = **Neshan + Leaflet rendering** | Domestic map/geocoding/routing provider with an abstraction layer for future replacement (canon §5, RR-5) | Stability in Iran, Persian API and addresses, independence from services subject to filtering | Feature limitations relative to Mapbox/Google; external dependency (requires graceful degradation EC-12) | Needs approval |
| **D-3** | OTP / SMS = **Kavenegar** | Phone+OTP authentication via Kavenegar, future fallback to SMS.ir (canon §5, RR-6) | Dedicated OTP panel, domestic stability, the sole user entry path | Single point of failure for all signup; SMS cost; need for retry/queue | Needs approval |
| **D-4** | File storage = **ArvanCloud Object Storage** | Photos on S3-compatible storage with a domestic CDN, presigned client uploads (canon §5, RR-7) | Domestic CDN, S3 SDK compatibility, independence from foreign S3 | External dependency; need for a placeholder fallback | Needs approval |
| **D-5** | Analytics = **PostHog (self-hosted)** | Event tracking/funnel with domestic hosting (canon §5, `09`) | Full data control (no PII leaves), fit with Iran's network restrictions, dataset ownership (moat) | Cost of self-host operations; infrastructure maintenance | Needs approval |
| **D-6** | Primary key = **UUID v7 for all tables** | Instead of BIGINT auto-increment; a separate slug for SEO URLs (canon §5, `05` §CTO final decision) | Both time-ordering and non-enumerable (anti-enumeration), schema uniformity, compatible with merge/distribution | Slightly more storage/index than BIGINT; need to generate UUIDv7 in the app or via an extension | Needs approval |
| **D-7** | API contract = **snake_case** in payloads | API fields aligned with DB columns; routes kebab-case plural `/api/v1/...` (canon §2) | DB↔API consistency, less server-side mapping, readability for the future AI dataset | Frontend must map to camelCase if needed | Needs approval |
| **D-8** | Reputation formula and weights | `review_approved ×10`, `helpful_vote ×3`, `not_helpful ×(−1)`, `submission_approved ×25`, `valid_report ×5`; display `max(0, score)` (canon §4) | Rewards approved, high-quality contributions; higher weight for submissions (discovery) | The numbers are arbitrary and may not fully cover gaming; to be tuned in phase 2 (RR-8) | Needs approval |
| **D-9** | Badge thresholds | Canon's definitive table: `active_foodie`=10 reviews, `trusted_critic`=50 helpful votes, `burger_expert`=5, `cafe_hopper`=10, `discoverer`=3 submissions, `event_goer`=5, `tehran_guide`=1000 points (canon §4) | Tiered gamification to encourage participation; event-driven evaluation via a background job | The numbers are not calibrated against real data; they may be too hard/easy | Needs approval |
| **D-10** | **Changeable** vote (toggle) | A user can change/retract a helpful/not_helpful vote; the review owner's ledger is updated; one active vote per `(review_id, user_id)` (canon §4.2, `02` §3, `05`) | More natural experience; correcting mistakes; vote only on `approved` | Complexity of ledger synchronization; trivial level of gaming via repeated toggling | Needs approval |
| **D-11** | **Moderation-first** for Review and Submission | Every `Review` and `VendorSubmission` requires admin approval before public display; initial status `pending` (canon §4.1, `10` §1) | The main line of defense for anti-spam and guaranteeing a clean dataset (moat) from day one | Moderation bottleneck and delay in going public (RR-4); need for admin capacity and SLA | Needs approval |
| **D-12** | `refresh_tokens` as a **table** (revocable) | Instead of relying solely on Redis, a table `(id, user_id, token_hash, expires_at, revoked_at, device, created_at)` for secure revocation (canon §6, `05` §8.3, `06`) | Real logout/ban and token revocation; ready for a future mobile app | An extra table and cleanup cycle; slightly more complexity than purely stateless | Needs approval |
| **D-13** | Counter/score computation = **service + reconciliation job, no Postgres trigger** | Logic in a NestJS service (atomic in a transaction) + reconciliation job; trigger is only a documented option (`05` §8, `06`) | Clearer and more debuggable for a small team; no hidden logic in the DB | Logic load on the app; risk of drift, controlled via reconciliation | Needs approval |
| **D-14** | enum as **TEXT + CHECK** (not native Postgres ENUM) | All enums are strings with a CHECK constraint (`05` §2) | Adding a new value without a heavy migration; more readable for the AI dataset | Weaker validation than native ENUM (compensated by CHECK) | Needs approval |
| **D-15** | Font = **Vazirmatn** (OFL, Variable) | Default font for the entire UI; Persian numerals via Persian-rendered strings (`04` §font) | License freedom, one file for all weights, readability at small sizes | More distinctive branding (Yekan Bakh) deferred to phase 2 → `Q-16` | Needs approval |
| **D-16** | Moderation SLAs (`10` §4.4) | Pending review ≤ 24h, submission ≤ 48h, `inappropriate_*`/`flagged` reports ≤ 12h, other reports ≤ 48h; FIFO order + soft-lock | Guaranteeing the user experience and controlling high-risk content; basis for operational alerts | Dependent on real admin capacity; may be violated at the launch peak → `Q-9` | Needs approval |
| **D-17** | Rate-limit and OTP policy (`10` §2) | 6-digit OTP, 120s TTL, hash-only, max 5 verification attempts per code, 30-minute lockout, sending 1/60s and 5/h and 10/day per phone | Anti-bruteforce and anti SMS-bombing; SMS cost control | Tension with user convenience if overly strict | Needs approval |
| **D-18** | Ban policy on reviews (`10` §7.1) | On ban, the user's `approved` reviews move to `flagged` (not immediate deletion); the profile is removed from public; reputation is corrected via recalc; ledger/audit untouched | Preserving valuable, neutral content for the community + the ability for case-by-case review | Delay in cleaning up the banned person's content; manual decision load on the admin → `Q-8` | Needs approval |

---

## 3. Open Questions — Broken Down by Area

For each question: description, options, CPO recommendation (with rationale), impact on the MVP, urgency.

### 3.1 Product / UX

#### Q-1 — Server-side draft for reviews
- **Description:** `review_status` in the canon does not include `draft`; should a review draft be stored server-side or client-only? (`02` §3-d, `03`, `07` §Draft)
- **Options:** (a) client-side only (sessionStorage, `useReviewDraftStore`) until the moment of submit; (b) add a server-side `draft` state to the enum and the table; (c) a separate lightweight draft table.
- **Recommendation (CPO):** Option (a) for the MVP. Rationale: simple, no canon change, low risk; a server-side draft is valuable when the user switches between devices, which is not a priority in a mobile-first, single-session MVP.
- **MVP impact:** Low (frontend only).
- **Urgency:** Can come later (default (a) is safe).

#### Q-2 — One review per (user, vendor) or multiple reviews?
- **Description:** Does each user have only one active review per vendor, or can they record multiple separate experiences? (`02` §duplicate review)
- **Options:** (a) one active review per `(user, vendor)` → redirect to editing; (b) multiple reviews allowed (e.g. per visit/experience_type separately); (c) one review but with the ability to add a "new experience" to the same one.
- **Recommendation (CPO):** Option (a) for the MVP with a soft uniqueness check in the service. Rationale: dataset quality and preventing duplication/gaming; message "you already submitted one, edit it?". Multiple reviews (b) make more sense given the "experience-driven" positioning and are a phase-2 candidate after measuring behavior.
- **MVP impact:** Medium (service constraint + edit UI + impact on the reputation formula).
- **Urgency:** Launch blocker (the data model and reputation definition depend on it).

#### Q-3 — Mandatoriness of review fields
- **Description:** Is only the overall rating mandatory and the four other dimensions optional? (`02` §3)
- **Options:** (a) overall required + the rest recommended (current UX canon); (b) all dimensions required; (c) only text + experience_type required.
- **Recommendation (CPO):** (a) — balance of quality and low friction. `review_experience_type` should remain required (R-5) since it is the main column of the dataset.
- **MVP impact:** Low.
- **Urgency:** Can come later.

#### Q-4 — Number of vendor photos / using `media_assets` in the MVP
- **Description:** The schema has both `hero_media_id` (single hot-path photo) and `media_assets` (polymorphic gallery); the PRD says "photos only, no user upload". In the MVP, should multiple photos and a multi-item gallery be enabled? (`05` §3.25 and §6, `01` Non-Goals, `03`)
- **Options:** (a) only `hero_media_id`, a single admin-placed photo in the MVP, `media_assets` schema-ready only; (b) a multi-photo vendor gallery enabled (e.g. 3–5) from the MVP; (c) user photo upload in reviews/submissions.
- **Recommendation (CPO):** (a) for the MVP — one hero per vendor (admin/seed), `media_assets` ready but disabled; user upload (c) is explicitly a Non-Goal and a phase-2 candidate. Rationale: reducing the image-moderation load and simplicity of cold-start.
- **MVP impact:** Medium (gallery UI and image moderation only if (b)/(c)).
- **Urgency:** Launch blocker (defining photo scope).

### 3.2 Data / Reputation

#### Q-5 — Calibration of reputation weights and badge thresholds
- **Description:** The numbers in D-8 and D-9 were chosen without real data; should we launch with the current numbers and calibrate later?
- **Options:** (a) launch with the canon numbers + monthly review based on the real distribution; (b) spend time on modeling before launch.
- **Recommendation (CPO):** (a). Rationale: without real data, tuning is a guess; recalculation and `manual_adjust` (super_admin) provide the ability to correct later (RR-8). We keep the numbers in `00` so their changes are centralized.
- **MVP impact:** Low (the same current numbers).
- **Urgency:** Can come later (review after data accumulates).

#### Q-6 — Adding `polarity` to Tag for `review_sentiment` coloring
- **Description:** The UI wants to color sentiment tags by positive/negative/neutral; needs a `polarity` field on the tag table (`04` §sentiment, reference to `05`).
- **Options:** (a) add a `polarity` column (`positive|negative|neutral`) to `tags`; (b) no field, everything neutral (primary tint).
- **Recommendation (CPO):** (a) — trivial cost, UX value, and preparing sentiment for future AI. To be recorded in `00`/`05`.
- **MVP impact:** Low (one column + seeding a value for sentiment tags).
- **Urgency:** Can come later (the neutral default is safe).

### 3.3 Moderation

#### Q-7 — Behavior of duplicate reports on a single entity
- **Description:** If one user reports a target multiple times, or multiple users report one target, dedupe or count? (`02` §report)
- **Options:** (a) count and sort the queue by "most reported"; (b) dedupe per (user, entity); (c) combination: dedupe per user + total count for the target.
- **Recommendation (CPO):** (c). Rationale: preventing report gaming by a single person + a priority signal for the admin (aligned with the sorting in `08` §reports).
- **MVP impact:** Low-medium (service logic + index).
- **Urgency:** Can come later (the count default is sufficient).

#### Q-8 — The fate of a banned user's reviews: flagged, anonymized, or deleted?
- **Description:** D-18 takes the `flagged` default; but should valuable content remain anonymized or be deleted? (`10` §7.1 and §7.3)
- **Options:** (a) all to `flagged` and a manual admin decision (the D-18 default); (b) remain anonymized (preserving community value, removing identity); (c) delete everything at once.
- **Recommendation (CPO):** (a) as the MVP default + permission to anonymize upon user request/high value. Rationale: balance of moat and user rights; we should coordinate the final policy decision with legal (`Q-13`).
- **MVP impact:** Medium (the anonymize/recalc path).
- **Urgency:** Can come later (bans are few in the first days; the default is safe).

#### Q-9 — Real moderation capacity and SLA at the launch peak
- **Description:** The D-16 SLAs are targets; is admin capacity sufficient to meet them at the launch peak? (`10` §4.4, RR-4)
- **Options:** (a) several on-call admins + queue prioritization; (b) conditional auto-approve for high-reputation users (quality risk); (c) limiting the review submission rate in the first days.
- **Recommendation (CPO):** (a) for the MVP, with option (b) only in phase 1.5 after the reputation signal's trustworthiness is proven. Moderation-first (D-11) stays untouched.
- **MVP impact:** Operational (human resources) more than technical.
- **Urgency:** Launch blocker (part of go/no-go: moderation capacity).

### 3.4 Map

#### Q-10 — Slug format: Persian (URL-encoded) or Latin (transliterated)?
- **Description:** What format should the slug for vendor/collection/event URLs have? (`07` §slug, reference to `05`)
- **Options:** (a) transliterated Latin (e.g. `kafe-naderi`); (b) URL-encoded Persian (e.g. `کافه-نادری` ("Café Naderi")); (c) combination: Latin + short id for uniqueness.
- **Recommendation (CPO):** (a) or (c). Rationale: greater link stability, clean sharing, tool compatibility; canonical always on the slug-bearing version. Final decision with the CTO in `05`.
- **MVP impact:** Medium (slug-generation function + redirect).
- **Urgency:** Launch blocker (SEO and URLs are fixed from day one).

#### Q-11 — Final number of map markers and clustering behavior
- **Description:** With ~150–300 seed vendors, display all markers or clustering? Neshan's stability under zoom/high load? (RR-5, `11` §seed)
- **Options:** (a) clustering + loading markers within the viewport; (b) displaying all.
- **Recommendation (CPO):** (a) — performance and readability; with marker caching and graceful degradation (EC-12).
- **MVP impact:** Medium (map implementation).
- **Urgency:** Can come later (optimization after the basic functionality works).

### 3.5 Auth

#### Q-12 — Policy for the return of a `deleted` user with the same number
- **Description:** A user whose account is `deleted` and who logs in again with the same phone: a new account or recovery of the previous one? (`02` §1.5)
- **Options:** (a) a completely new account (previous data is not restored); (b) recovery of the same account (reactivate); (c) new but with the ability for manual recovery by support within a limited window.
- **Recommendation (CPO):** (c). Rationale: respecting the deletion request (privacy) + a safety-net for accidental deletion; the phone stays unique, the old account is soft-deleted, a new account is created, and recovery is only manual/audited. Aligned with retention in `10`.
- **MVP impact:** Medium (auth logic + retention policy).
- **Urgency:** Launch blocker (the auth path and user rights must be clear).

#### Q-13 — Token transport and storage location (httpOnly cookie or memory)
- **Description:** refresh in an httpOnly+Secure+SameSite=Strict cookie and access in memory? Final approval of the transport (`06` §auth, final decision in `10`).
- **Options:** (a) refresh = httpOnly cookie, access = memory (the `06` recommendation); (b) both in memory/localStorage (XSS risk).
- **Recommendation (CPO):** (a) — most secure for the MVP web and compatible with CSRF mitigation; the future mobile app uses secure storage.
- **MVP impact:** Low-medium (auth implementation).
- **Urgency:** Launch blocker (basic security).

### 3.6 Tech

#### Q-14 — Generating UUID v7: in the app or the `pg_uuidv7` extension?
- **Description:** Where should UUIDv7 (D-6) be generated? (`05` §migration)
- **Options:** (a) in the app (NestJS) with a library; (b) the database extension `pg_uuidv7`.
- **Recommendation (CPO/CTO):** (a) for the MVP — independence from the extension's presence on each environment, control in the code.
- **MVP impact:** Low.
- **Urgency:** Can come later (implementation detail).

#### Q-15 — IP-gating / VPN-gating for `admin.jairo.app`
- **Description:** Should access to the admin panel be restricted to an IP allowlist/VPN? (`08` §12, `10` §3)
- **Options:** (a) IP allowlist + RBAC + a separate domain; (b) RBAC only + a separate domain; (c) VPN-only.
- **Recommendation (CPO):** (a) if we have fixed IP infrastructure, otherwise (b) with future MFA. Rationale: defense in depth for a high-risk panel.
- **MVP impact:** Low (infrastructure configuration).
- **Urgency:** Can come later (supplementary security, not a basic blocker).

#### Q-16 — Dark mode and the heading font layer (Yekan Bakh)
- **Description:** Timing for enabling Dark mode and adding Yekan Bakh for headings (`04` §color/font).
- **Options:** (a) tokens dark-ready but enabling in a phase close after launch; (b) enabled from the MVP; (c) never.
- **Recommendation (CPO):** (a) — the tokens are dark-ready from now; enabling and the brand heading font are deferred to phase 2 (dependent on the brand budget). Out of MVP scope.
- **MVP impact:** Low (only token naming, which is done).
- **Urgency:** Long-term.

### 3.7 Legal / Privacy

#### Q-17 — Level of IP anonymization in PostHog
- **Description:** We need the city for segmentation but do not want the full IP; what is the exact masking level? (`09` §privacy, `10`)
- **Options:** (a) masking the last octet of the IP + keeping the city; (b) not storing the IP; (c) the full IP (since self-hosted).
- **Recommendation (CPO):** (a) — minimum necessary data (data minimization); since self-hosted, even the full IP does not leave our infrastructure, but masking reduces the risk.
- **MVP impact:** Low (PostHog configuration).
- **Urgency:** Can come later.

#### Q-18 — CAPTCHA on high-risk points
- **Description:** Is a CAPTCHA needed on the OTP request after several attempts? (`10` §5)
- **Options:** (a) out of the MVP, only upon observing abuse; (b) from the MVP.
- **Recommendation (CPO):** (a) — rate-limit per phone/IP (D-17) and the SMS cost are sufficient for now; a CAPTCHA adds friction.
- **MVP impact:** Low.
- **Urgency:** Can come later.

### 3.8 Growth / Seeding

#### Q-19 — Final seed numbers and selection of target neighborhoods
- **Description:** The proposed seed minimum (~150–300 vendors, 8–15 collections, 5–15 events, reviews on 30–50 flagship vendors) and the selection of 5–8 neighborhoods should be finalized (`11` §3).
- **Options:** (a) depth in 5–8 high-demand neighborhoods (Velenjak/Jordan/Enghelab/…); (b) shallow coverage of all of Tehran.
- **Recommendation (CPO):** (a) decisively — "depth, not breadth" to light up the loop (RR-3). We should lock the exact numbers and the neighborhood list with the content team.
- **MVP impact:** High (part of go/no-go).
- **Urgency:** Launch blocker.

#### Q-20 — Transparency of seed reviews
- **Description:** How should admin seed reviews be labeled/managed so that trust is not damaged? (`11` §3)
- **Options:** (a) real reviews by the team/volunteers with the same moderation standard and transparency; (b) fake content (rejected).
- **Recommendation (CPO):** (a) only; never fake content — a direct conflict with the brand tone and a trust risk. If needed, an official "Jairo team" account with transparency.
- **MVP impact:** Medium (content policy).
- **Urgency:** Launch blocker (trust).

---

## 4. High-Level Business Questions Not Yet Asked (CPO's View)

These have no answer in the technical documents but are vital to the MVP's success.

#### Q-21 — Growth strategy and acquiring the first users (Go-to-Market)
- **Description:** Content seeding solves cold-start, but where does the first wave of users come from? What is the channel, message, and budget?
- **Options:** community-led (Tehran food influencers, food pages); launch in target neighborhoods (aligned with seeding); referral; paid advertising.
- **Recommendation (CPO):** community-led + aligned with the seed neighborhoods (Q-19): start with a few local food accounts and light up the participation loop with that same audience; referral in phase 1.5.
- **MVP impact:** Vital (without users, seeding is useless).
- **Urgency:** Launch blocker.

#### Q-22 — External incentive for reviews (beyond points/badges)
- **Description:** Reputation/badges are intrinsic incentives; do we need an external incentive for the initial spark?
- **Options:** no external reward (relying on gamification); a periodic contest/raffle; featuring a "critic of the week"; a real reward (vendor discount — later phase).
- **Recommendation (CPO):** a light combination: "critic of the week/leaderboard" (existing) + a short-term featuring campaign at launch; a real vendor-driven reward to Phase 3 (monetization).
- **MVP impact:** Medium (direct effect on the NSM).
- **Urgency:** Important but deferrable (can be tuned in phase 1.5).

#### Q-23 — Data Quality Bar
- **Description:** Moderation rejects bad content, but what is the standard for "a high-quality review usable for AI" and how is it measured?
- **Options:** merely approve/reject; a structured quality criterion (text length, presence of experience_type/tag, helpful signal); periodic sampling.
- **Recommendation (CPO):** define a light "quality bar" in the moderation guideline + monitoring the distribution of experience_type/tag in PostHog; the NSM counts only a "high-quality experience", so its definition must be operationalized.
- **MVP impact:** Medium-high (directly affects the validity of the Phase-2 gate, RR-8).
- **Urgency:** Important but deferrable (the definition is needed before serious data accumulation).

#### Q-24 — Privacy and legal permits in Iran
- **Description:** The legal requirements for collecting mobile numbers, location data, and user-generated content in Iran; the need for permits/seals (such as the e-namad / Electronic Trust Symbol), Terms of Use, and a privacy policy.
- **Options:** legal review before launch + drafting ToS/Privacy Policy; launch without review (risk).
- **Recommendation (CPO):** mandatory legal review before launch + a ToS and Privacy Policy page and a data-deletion mechanism (aligned with `10` retention and Q-12). Stakeholder approval on the need for a seal/permit.
- **MVP impact:** Vital (a legal blocker risk).
- **Urgency:** Launch blocker.

#### Q-25 — Future business model (Monetization)
- **Description:** The MVP is not revenue-generating; what is the future revenue path so that today's data/feature decisions stay compatible with it?
- **Options:** a business panel/vendor claim + promoted listings; reservation/commission; user subscription; B2B data/insight.
- **Recommendation (CPO):** the Phase 3 working assumption = business panel + promoted + reservation (canon roadmap). Today, we only ensure that the schema and data ownership do not obstruct it (which they do not). The definitive decision when approaching Phase 3.
- **MVP impact:** Low on execution, high on direction.
- **Urgency:** Long-term.

#### Q-26 — Required data threshold for enabling the chatbot (Phase-2 Gate)
- **Description:** Are the proposed gate thresholds approved? (`11` §5): signups ≥3,000, WAU≥800/MAU≥2,000, approved reviews ≥1,500 (approval ≥70%), user vendors ≥200, prompts ≥2,500, votes ≥5,000, NSM ≥400/week. The three critical pillars: approved reviews + vendor coverage + prompt volume.
- **Options:** (a) approve the thresholds as a multi-dimensional gate + gradual per-intent chatbot rollout; (b) a calendar gate (rejected per the roadmap philosophy); (c) different thresholds.
- **Recommendation (CPO):** (a). Rationale: a chatbot on insufficient data creates a bad experience and damages trust; the gate must be data-volume, not calendar, with the ability to enable it in a limited way for covered intents.
- **MVP impact:** Low on the MVP, decisive for entering phase 2.
- **Urgency:** Long-term (but the intent distribution must be monitored from day one of the MVP).

---

## 5. Prioritization Summary

| Category | Items | Why this category |
|---|---|---|
| **Launch blocker** (must be decided/approved before go) | All of `D-1`…`D-18` (approved together in the stakeholder meeting) · `Q-2` (one/multiple reviews) · `Q-4` (photo scope) · `Q-9` (moderation capacity) · `Q-10` (slug format) · `Q-12` (return of a deleted user) · `Q-13` (token transport) · `Q-19` (seed numbers/neighborhoods) · `Q-20` (seed transparency) · `Q-21` (GTM/user acquisition) · `Q-24` (permit/legal) | They directly affect the data model, basic security, cold-start, trust, or the legality of the launch. |
| **Important but deferrable** (have a safe default; finalized after launch/in phase 1.5) | `Q-1` (server-side draft) · `Q-3` (field mandatoriness) · `Q-5` (reputation/badge calibration) · `Q-6` (tag polarity) · `Q-7` (duplicate reports) · `Q-8` (banned-user reviews) · `Q-11` (map clustering) · `Q-14` (UUIDv7 generation) · `Q-15` (panel IP-gating) · `Q-17` (IP anonymization) · `Q-18` (CAPTCHA) · `Q-22` (external incentive) · `Q-23` (data quality bar) | Launch is possible with the current default; optimization/tuning after observing real behavior is more valuable. |
| **Long-term** (phase 2/3 or dependent on data/market) | `Q-16` (Dark mode + brand font) · `Q-25` (business model) · `Q-26` (chatbot Phase-2 gate) | Out of MVP scope; tied to the brand budget, the market, or data accumulation. |

> **Suggested next action:** a stakeholder approval meeting with two agenda items: (1) bulk approval of the Decision Log (`D-1`…`D-18`), (2) decision-making on the "Launch blocker" category items. Every approved decision is immediately anchored in [`00-shared-conventions.md`](./00-shared-conventions.md) and the corresponding item here is marked "approved".
