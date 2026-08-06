# 01 — Product Strategy and Complete MVP PRD for Jairo

> Purpose of this document: to define "why, for whom, and exactly what" we are building in the Jairo MVP — in an actionable and testable way, so that the product/backend/frontend/admin teams can proceed without ambiguity.

Version: `v1.0 (MVP)` — Date: 1405/04 (June 2026) — Scope: Tehran only.

> Canonical reference: all names, enums, statuses, the reputation formula, and stack decisions in this document come from [`00-shared-conventions.md`](./00-shared-conventions.md). If you find any contradiction anywhere, that file takes precedence.

---

## 1. Product Strategy

### 1.1 Vision

> "Jairo wants to become the number-one reference for 'Where should I go?' for the people of Tehran — not with a dry list of restaurants, but with the real experiences of real people."

Long-term vision: a smart experience-discovery assistant that, when you ask "I'm looking for a cozy place for a Friday-night date in Velenjak," gives you an accurate, trustworthy answer — because it sits on a mountain of real, structured experiences. The MVP builds the first layer of this mountain: a user base + clean, experience-driven data.

### 1.2 Positioning — Why We Are Not a "Directory"

The product's golden principle (canon section 1): **"Jairo is not a directory; it is an experience community."**

| Axis | Typical directory (e.g. general maps, listing apps) | Jairo |
|---|---|---|
| Unit of content | Place record (address, phone, working hours) | **Situational experience** (`Review` with `review_experience_type` such as `date`/`mafia`/`football`) |
| User's main question | "Where is this restaurant?" | "**Where should I go** for X?" |
| Source of trust | Faceless star rating | Scored community (`reputation_score`, `Badge`, `ReviewVote`) |
| User's role | Passive consumer | Rewarded contributor (review, vote, submission, collection) |
| Data output | Static list | Structured, embeddable data for future AI |

Key difference: we organize around **occasion/vibe**, not merely around "type of food." The tags `tag_category = occasion` and `vibe`, along with `review_experience_type`, are the backbone of this distinction.

### 1.3 Why Now?

- **A real community gap:** existing tools are either dry directories/maps or delivery-focused; none of them collect "situational experience" in a structured way.
- **An established habit of user-generated content:** the generation of Tehrani users is used to recording experiences and seeing others' experiences (stories, audio/text reviews), but this data is scattered and not searchable.
- **Maturity of domestic infrastructure:** maps (Neshan), SMS/OTP (Kavenegar), object storage (ArvanCloud), and Postgres+PostGIS are now stable — a serious product can be built (canon section 5).
- **The AI window:** the cost of building a smart assistant on proprietary data has dropped dramatically; every month of clean, experience-driven data we collect now is an asset tomorrow.

### 1.4 The Core Moat = Proprietary, Experience-Driven Data

Jairo's defensible competitive advantage is **data**, not features. Every MVP feature is deliberately designed to produce a type of structured, proprietary data that a competitor cannot easily copy:

| Data source | What proprietary asset it produces | Why it is gold for future AI |
|---|---|---|
| `Review` + `review_experience_type` + `ReviewTag` | Real experience tagged to a situation ("it was great for a date, expensive but worth it") | training data for intent matching (occasion → vendor) |
| `ChatbotPromptWaitlist` with `detected_intent` | Real user sentences in the form of "Where should I go?" | a direct NLU dataset for the Phase 2 chatbot |
| `ReviewVote` + `reputation_score` | A community-driven quality signal on each experience | weighting of trusted sources in AI ranking |
| `UserVendorAction` (`want_to_go`/`visited`) + `SavedVendor` | An implicit signal of interest and intent | recommendation and personalization |
| `Collection` + `CollectionVendor` | Human curation around a theme | a seed for categorized chatbot answers |

> Design requirement (canon section 5): review text, tags, experience_type, and prompts must all be stored structured and embeddable. The `embedding vector` column will be added in Phase 2; in the MVP we only keep the schema clean.

### 1.5 How the MVP Builds This Moat

The MVP is deliberately released **without a real chatbot** (only `Coming Soon` + recording the `prompt`). The logic:

1. First build the **user base and data**, then mount intelligence on top of it. A chatbot without data is worthless.
2. The "Where should I go?" box in the MVP merely stores the prompt with a `detected_intent` → from day one, a real dataset of the user's language is collected, with no cost of building a model.
3. Every participation loop (review → vote → reputation → badge) is the engine that produces high-quality data; moderation guarantees the data stays clean.

---

## 2. Product Overview and Problem Statement

### 2.1 Product Overview

Jairo is a **community-driven web app for discovering Tehran's food experiences** (`vendor_type`: `restaurant` | `cafe` | `fast_food` | `juice_ice_cream`). A user can discover on a map and a list, record a situational experience, vote on others' experiences, suggest a vendor, view collections and events, and save / mark "want to go" / "visited" on places. The "Where should I go?" box currently records the prompt for a future chatbot.

### 2.2 Problem Statement

> **The real problem:** when a Tehrani wants to go out, they get stuck on the question "Where should I go?" — but this question is never "Where is there food?"; it is always **situational**.

Real examples of situations that current tools fail to answer:

- "A cozy place for a **date** on Friday night, not too crowded, not too expensive." → requires `vibe=دنج` (cozy) + `occasion=دیت` (date) + a price signal.
- "A place that shows **football** and where 6 people can go." → requires `event_type=football` or a related tag + capacity.
- "A cafe for **working on a laptop** that has Wi-Fi and power outlets." → requires `feature=وای‌فای/مناسب کار` (Wi-Fi / suitable for work).
- "A 10-person birthday get-together, a fun place." → `occasion=تولد/دورهمی` (birthday / get-together).

**Why current tools fail:**
1. They are organized around "type of food/place," not around "situation."
2. The star rating is faceless; it does not lend the trust of a real person's experience.
3. Situational experience (mafia, football, date) is simply not recorded in a structured way at all.

Jairo fills precisely this gap with structured recording of situational experience + a credible community.

---

## 3. Target Users / Personas

The four main MVP personas. (The participation motivation is tied directly to the reputation/badge loops of canon section 4.)

### Persona 1 — "The Foodie Explorer" (active consumer)
- **Who they are:** 22–35 years old, fond of going out, always looking for a new place.
- **Need:** to quickly figure out "where to go" for today's situation; to feel confident based on others' real experiences.
- **Behavior:** does a lot of discovery (map/filter/collection), saves places and taps "want to go," sometimes reads reviews but rarely writes them.
- **Participation motivation:** ease of discovery + the feeling of "I found this place." Saving and "want to go" are their entry point into participation.

### Persona 2 — "The Date/Get-together User" (situation-driven)
- **Who they are:** 20–32 years old, active on Friday nights and special occasions; makes group decisions.
- **Need:** a place suited to a specific occasion (date, birthday, mafia, football) with the right vibe.
- **Behavior:** filters on `occasion`/`vibe`, checks events (`interested`/`going`), views themed collections, tries the "Where should I go?" box.
- **Participation motivation:** sharing a good place they discovered with friends; after a good experience, they write a situational review.

### Persona 3 — "The Contributor / Critic" (data producer)
- **Who they are:** 25–40 years old, an active reviewer, sometimes a local micro-influencer.
- **Need:** to be seen, to gain credibility, to feel like a reference.
- **Behavior:** writes high-quality reviews, suggests new vendors (`VendorSubmission`), votes on reviews, files error reports (`Report`).
- **Participation motivation:** **directly** reputation/badge. This persona is the engine of the moat; the reputation formula (+10 review, +25 submission, +3 helpful vote) is designed for exactly this. Badges (`active_foodie`, `trusted_critic`, `discoverer`) are their goal.

### Persona 4 — "The Guest" (Guest / curious not-logged-in user)
- **Who they are:** a newcomer from a link/search/SEO; has not signed up yet.
- **Need:** to understand what this product is and see its value without signing up.
- **Behavior:** views the vendor/collection/event page (public content), pans the map, reads `approved` reviews; any write action (save/vote/review) directs them to sign up.
- **Participation motivation:** conversion to Registered. The Guest→Registered conversion rate is one of the key signals (section 9).

---

## 4. Goals & Non-Goals

### 4.1 MVP Goals
1. Build an initial Tehran user base with lightweight onboarding based on phone+OTP and interests.
2. Launch the complete participation loop: review → moderation → vote → reputation → badge.
3. Collect structured, clean, experience-driven data (mandatory moderation, canon enums).
4. Easy discovery: map (Neshan), occasion/vibe/type filtering, curated collections, events.
5. Record "Where should I go?" prompts with a `detected_intent` as a dataset for the future chatbot.
6. AI-ready infrastructure (clean, embeddable schema) without building a model in the MVP.

### 4.2 MVP Non-Goals ("not yet")
- **A real chatbot / smart answer** — only `Coming Soon` + recording the prompt.
- **A native mobile app** — only a web app (responsive). (JWT was chosen so that a future mobile app is compatible.)
- **Table reservation / ordering / payment / delivery** — no financial transactions.
- **Vendor panel (Vendor self-service)** — vendors are added by admins/users, not by the business owner themselves.
- **Push / email notification system** — `Notification` is on the roadmap (canon section 6).
- **User-to-user messaging / follow / social feed.**
- **Multiple cities / multiple languages** — Tehran only, Persian only.
- **Active embedding/vector search** — the column is reserved, not activated.
- **Video / story upload** — photos only (`hero_image`).
- **Loyalty / financial discount program** — the reward is reputation/badge only.

---

## 5. MVP Scope

### 5.1 In Scope

| # | Feature | Short description |
|---|---|---|
| S1 | Auth + Onboarding | Sign-up/login with phone+OTP (Kavenegar), JWT+Refresh, interest selection, profile completion |
| S2 | Discovery | Neshan map + list, Persian FTS filter/search, `vendor_type`/`tag_category` filtering |
| S3 | Vendor page | Information, `MenuItem`, tags, `approved` reviews, actions |
| S4 | Vendor actions | `SavedVendor` (save), `UserVendorAction` (`want_to_go`/`visited`) |
| S5 | Review | Recording an experience-driven review with `review_experience_type` + `ReviewTag` + photo; moderation |
| S6 | ReviewVote | `helpful`/`not_helpful` vote with the rules of canon section 4 |
| S7 | VendorSubmission | Vendor suggestion by a user; moderation |
| S8 | Events | Event list/page, `EventUserAction` (`interested`/`going`/`went`) |
| S9 | Collections | Curated collections (admin), `SavedCollection` |
| S10 | Chatbot Prompt Waitlist | "Where should I go?" box, Coming Soon + recording `ChatbotPromptWaitlist` |
| S11 | Reports | Reporting an issue on entities (`report_entity_type`) |
| S12 | Reputation & Badges | The formula and badges of canon section 4 (event-driven + background job) |
| S13 | Profile | User profile, badges, stats, action history |
| S14 | Admin Panel | Moderation, CRUD for vendor/collection/event, reports, reputation, audit log |
| S15 | Analytics | PostHog events (section 10 and [`09-analytics-tracking.md`](./09-analytics-tracking.md)) |

### 5.2 Out of Scope
Exactly per section 4.2 (Non-Goals): a real chatbot, a native app, reservation/payment/delivery, a vendor panel, notifications, a social feed/follow, multi-city/multi-language, active embedding, video/story, financial loyalty.

---

## 6. User Stories (with testable Acceptance Criteria)

Format: "As a … I want … so that …" + AC in Given/When/Then form. Roles: **Guest**, **Registered (`user_role=user`)**, **Admin (`admin`/`super_admin`)**.

### 6.1 Auth and Onboarding

**US-A1 (Guest)** — As a guest, I want to sign up/log in with my mobile number so that I can participate.
- Given a valid number `09xxxxxxxxx`, When I request an OTP, Then a 6-digit code is sent via Kavenegar and stored in Redis with a TTL (default 2 minutes).
- Given a correct OTP within the TTL window, When I submit it, Then a `User` with `user_status=active` is created/logged in and an `access`+`refresh` JWT is returned.
- Given an incorrect OTP 5 times, When I try again, Then I am temporarily blocked by rate-limiting (Redis) and see a clear message.
- Given a mobile number, When the user's public profile is returned, Then the number is **never** in the response (canon rule 5).

**US-A2 (Registered)** — As a new user, I want to complete the interests onboarding so that suggestions become more relevant and I earn a badge.
- Given the first login, When I select ≥3 `Interest`s (from the `interest_category`s), Then the `UserInterest`s are stored and the profile completion percentage is updated.
- Given the weighted fields are completed up to 100% (canon section 4), When I save, Then the `newcomer` badge is activated.
- Given a user without ≥3 interests, When they skip onboarding, Then they are allowed to continue (soft gating; no feature is locked).

**US-A3 (Registered)** — As a user, I want my session renewed with a refresh token so that I don't have to log in repeatedly.
- Given an expired `access` and a valid `refresh`, When I send a refresh request, Then a new `access` is issued without OTP.
- Given a logout, When it is done, Then the `refresh` is invalidated.

### 6.2 Discovery

**US-D1 (Guest/Registered)** — As a user, I want to see vendors on the map so that I can discover nearby places.
- Given the Neshan map, When I move the viewport, Then only vendors with `vendor_status=active` and `deleted_at IS NULL` are loaded as markers (with a PostGIS bbox).
- Given a click on a marker, When it opens, Then a vendor preview + a link to the full page is shown and the `vendor_click` event is recorded.

**US-D2 (Guest/Registered)** — As a user, I want to filter by occasion/vibe/type so that I can find "where to go" for my situation.
- Given the list/map, When I apply the filter `tag_category=occasion=دیت` (date) + `vendor_type=cafe`, Then only matching vendors are returned.
- Given several filters at once, When they are applied, Then the combination is a logical AND and the number of results is displayed.
- Given a Persian text search, When I type a phrase, Then Postgres Persian FTS returns the relevant results (canon section 5).

**US-D3 (Guest/Registered)** — As a user, I want to see curated collections so that I can quickly get ideas.
- Given the home page, When collections are loaded, Then the published `Collection`s are shown in the order of `CollectionVendor` and the `collection_click` click is recorded.

### 6.3 Vendor Page

**US-V1 (Guest/Registered)** — As a user, I want to see the full vendor page so that I can decide whether to go or not.
- Given an `active` vendor, When the page opens (SSR for SEO), Then the information, `hero_image`, `MenuItem`s, `VendorTag`s, and **only `approved`** reviews are displayed.
- Given an `inactive`/`closed`/`archived` vendor or one with `deleted_at`, When a Guest opens it, Then they see a 404 / "not available" page.

### 6.4 Vendor Actions: Save / Want to Go / Visited

**US-S1 (Registered)** — As a user, I want to save a vendor so that I can find it later.
- Given a login, When I tap «ذخیره» (Save), Then a `SavedVendor` record is created and the `vendor_save` event is recorded; tapping again toggles (removes) it.
- Given a Guest, When they tap «ذخیره» (Save), Then they are directed to sign up.

**US-S2 (Registered)** — As a user, I want to tap «می‌خوام برم» (Want to go) / «رفتم» (Visited) so that my intent and experience are recorded.
- Given a login, When I tap `want_to_go`, Then a `UserVendorAction` with `action_type=want_to_go` is created (unique on `(user_id, vendor_id, action_type)` — canon rule 3).
- Given I already have `want_to_go`, When I tap «رفتم» (Visited), Then `visited` is recorded and the UI suggests removing `want_to_go` (not mutually exclusive, only a UI suggestion).
- Given a repeat of the same action, When I record it again, Then a duplicate record is not created (idempotent).

### 6.5 Review

**US-R1 (Registered)** — As a user, I want to record my experience with its situation so that I can help others and earn points.
- Given a login + an `active` vendor, When I submit the review form with text + `review_experience_type` (such as `date`) + `ReviewTag`s + an optional photo, Then a `Review` with `review_status=pending` is created (canon rule 1) and the `review_submit` event is recorded.
- Given a successful submission, When it is pending, Then **it is not shown in the public view**; the user themselves sees it in their profile with the label «در انتظار تأیید» (Pending approval).
- Given admin approval, When it becomes `approved`, Then the review becomes public and `+10` is recorded in the review owner's `ReputationLedger` (canon formula).

**US-R2 (Registered)** — As a user, I want to edit/delete my own review.
- Given my own review, When I edit it, Then its status reverts to `pending` and it is moderated again.
- Given a deletion, When it is done, Then `review_status=deleted` (soft) and the reverse point delta is recorded in the ledger.

### 6.6 ReviewVote

**US-VT1 (Registered)** — As a user, I want to vote helpful/not-helpful on reviews so that quality improves.
- Given an `approved` review that is not mine, When I tap `helpful`, Then a `ReviewVote` is created and `+3` is recorded in the review owner's ledger (canon rule 2).
- Given a previous `helpful` vote, When I tap `not_helpful`, Then the vote is toggled/switched and the review owner's ledger is corrected (delta from +3 to −1).
- Given my own review, When I vote, Then it **is rejected** (`review.user_id != voter.user_id`).
- Given a `pending`/`rejected` review, When I vote, Then it is rejected (only on `approved`).

### 6.7 Adding a Vendor (VendorSubmission)

**US-VS1 (Registered)** — As a user, I want to suggest a new place I know so that it gets discovered and I earn points.
- Given a login, When I submit the submission form (name, `vendor_type`, location on the map/address, suggested tags), Then a `VendorSubmission` with `vendor_submission_status=pending` is created and the `vendor_submission` event is recorded.
- Given admin approval (`approved`), When the `Vendor` is created, Then `+25` is recorded in the user's ledger (canon formula).
- Given a duplicate detected by the admin, When it becomes `duplicate`, Then no points are awarded and the user sees an appropriate message.
- Given incomplete information, When the admin marks `needs_more_info`, Then feedback is given to the user.

### 6.8 Events

**US-E1 (Guest/Registered)** — As a user, I want to see current events so that I can make plans.
- Given the event list, When it loads, Then only "current" events (`status=active` and `end_time >= now()` — canon rule 4) are displayed; a separate tab for "finished."

**US-E2 (Registered)** — As a user, I want to announce my interest/attendance for an event.
- Given a current event, When I tap `interested`/`going`, Then an `EventUserAction` is recorded and the `event_click`/action event is recorded.
- Given a finished event, When I tap `went`, Then it is recorded and counts toward the `event_goer` badge (5 going/went events).

### 6.9 Collections

**US-C1 (Guest/Registered)** — As a user, I want to see a themed collection so that I have a ready-made list.
- Given a published collection, When it opens (SSR/SEO), Then the vendors are displayed in the order of `CollectionVendor`.

**US-C2 (Registered)** — As a user, I want to save a collection.
- Given a login, When I tap «ذخیره» (Save), Then a `SavedCollection` is created/removed (toggle).

> Note: in the MVP, **creating a collection is admin-only** (curated). User-created collections are on the roadmap.

### 6.10 Chatbot Prompt ("Where should I go?")

**US-CB1 (Guest/Registered)** — As a user, I want to write my question in the "Where should I go?" box so that I get an answer (soon).
- Given the box on the home page with a `Coming Soon` label, When I write text and submit it, Then a `ChatbotPromptWaitlist` is stored with a `detected_intent` (rule/keyword from `chatbot_intent`) and `suggested_collection_ids`, and the `chatbot_prompt_submit` event is recorded.
- Given the submission, When it is done, Then a friendly message «گرفتیمش! به‌زودی جوابتو می‌دیم 😋» (Got it! We'll answer you soon 😋) + (optionally) a few related collections are suggested.
- Given a Guest, When they submit, Then it is allowed (to collect the dataset); `user_id` is nullable.

### 6.11 Reports

**US-RP1 (Registered)** — As a user, I want to report an issue with an entity so that the data stays clean.
- Given an entity from `report_entity_type` (e.g. `vendor`/`review`), When I submit a `Report` with a `report_reason` (such as `closed_place`), Then it is created with `report_status=open`.
- Given the admin deems the report valid (resolved-as-valid), When it is closed, Then `+5` is recorded in the reporter's ledger (canon formula).

### 6.12 Reputation and Badge

**US-REP1 (Registered)** — As a user, I want to see my points and badges so that I am motivated to participate.
- Given a point-earning event (review approved / vote received / submission approved / valid report), When it occurs, Then a `ReputationLedger` row with `delta`+`reason` is recorded and `reputation_score` is updated; the displayed score = `max(0, score)`.
- Given a badge condition is met (e.g. `approved_reviews_count=10` → `active_foodie`), When the background job evaluates it, Then the `UserBadge` is activated and shown on the profile.
- Given the weekly leaderboard, When it is computed, Then it = the sum of the ledger `delta`s over the last 7 days (canon section 4).

### 6.13 Admin

**US-ADM1 (Admin)** — As an admin, I want to moderate `pending` reviews and submissions so that only credible content becomes public.
- Given the `pending` queue, When I tap `approve`/`reject`/`flag`, Then `review_status`/`vendor_submission_status` is updated and an `AdminAuditLog` row (before/after) is recorded.
- Given the approval of a review/submission, When it is done, Then the appropriate point delta is recorded in the `ReputationLedger`.

**US-ADM2 (Admin)** — As an admin, I want to CRUD a vendor/collection/event so that I can build the base and curated content.
- Given a vendor form, When I create/edit, Then a `Vendor` with a unique `slug` and a PostGIS location is stored and recorded in the audit log.

**US-ADM3 (Admin)** — As an admin, I want to handle the reports (`reports`).
- Given an `open` report, When I set it to `in_progress`/`resolved`/`dismissed`, Then the status and the audit log are updated; resolved-as-valid → points to the reporter.

**US-ADM4 (Super Admin)** — As a super_admin, I want to create an admin and manually adjust reputation.
- Given `super_admin`, When I create a new admin or record a `manual_adjust` in the ledger, Then it is recorded with `created_by=admin_id` in the ledger and the audit log (canon section 6).
- Given a recalculation request, When it runs, Then the user's `reputation_score` is recomputed from the ledger.

---

## 7. Functional Requirements

Numbered and grouped by module. Each FR is traceable to a user story and to the DB/Backend.

### FR-AUTH (authentication and onboarding)
- **FR-1** The system must support sign-up/login with phone (`09xxxxxxxxx`) + OTP via Kavenegar.
- **FR-2** The OTP must be stored in Redis with a TTL (default 120 seconds) and invalidated after use/expiry.
- **FR-3** The system must apply rate-limiting (per phone + per IP) for sending OTPs and for verification attempts.
- **FR-4** After OTP verification, a short-lived `access` JWT + a `refresh` must be issued; the refresh is revocable.
- **FR-5** Onboarding must support selecting ≥3 `Interest`s and the profile fields, and compute profile completion (0–100) according to the canon weights.
- **FR-6** The mobile number must **never** be returned in public API responses.

### FR-DISC (discovery and search)
- **FR-7** The map must render with Neshan and return `active` vendors within the viewport using a bbox/PostGIS.
- **FR-8** Filtering must work on `vendor_type` and `tag_category` (`cuisine`/`vibe`/`occasion`/`feature`) in a combined (AND) manner and show the result count.
- **FR-9** Persian text search must be performed with Postgres FTS over the vendor's name/description/tags.
- **FR-10** Only vendors with `vendor_status=active` and `deleted_at IS NULL` must be returned in the public view.

### FR-VENDOR (vendor page)
- **FR-11** The vendor page must be SSR'd (SEO) and display `MenuItem`s, `VendorTag`s, `hero_image`, and **only `approved`** reviews.
- **FR-12** The public address must not expose sensitive information (internal contact, private number).

### FR-ACT (user actions on a vendor)
- **FR-13** `SavedVendor` must be toggle and idempotent; logged-in only.
- **FR-14** `UserVendorAction` must be recorded with a unique on `(user_id, vendor_id, action_type)`; `want_to_go`/`visited` per canon rule 3 (UI suggestion to remove want_to_go after visited).

### FR-REV (review)
- **FR-15** Submitting a review must require a login + an `active` vendor, with an initial status of `pending`.
- **FR-16** A review must support `review_experience_type` (required) + `ReviewTag` (from `review_sentiment`/occasion) + text + an optional photo.
- **FR-17** Only `approved` reviews must be seen in the public view; editing a review reverts its status to `pending`.
- **FR-18** approve/reject/flag/delete must record/reverse the corresponding delta in the `ReputationLedger`.

### FR-VOTE (vote)
- **FR-19** A vote is only for logged-in users, only on an `approved` review, and not on the user's own review.
- **FR-20** Each user has at most one active vote per review (unique on `(review_id, user_id)`); the vote toggles/switches between `helpful`/`not_helpful` and updates the review owner's ledger.

### FR-SUB (vendor submission)
- **FR-21** A `VendorSubmission` is recorded with an initial status of `pending` and the fields name/`vendor_type`/location/suggested tag.
- **FR-22** approve → create `Vendor` + `+25` ledger; `duplicate`/`rejected` → no points; `needs_more_info` → feedback to the user.

### FR-EVT (event)
- **FR-23** The event list must display "current" events with `status=active` and `end_time >= now()`, and "finished" events separately.
- **FR-24** `EventUserAction` (`interested`/`going`/`went`) must be recorded for logged-in users and count toward the `event_goer` badge.

### FR-COL (collection)
- **FR-25** Published collections must be SSR'd and displayed in the order of `CollectionVendor`.
- **FR-26** `SavedCollection` must be a toggle; creating a collection in the MVP is admin-only.

### FR-CHAT (chatbot prompt waitlist)
- **FR-27** The "Where should I go?" box must be `Coming Soon` and store the prompt in `ChatbotPromptWaitlist` with a `detected_intent` (from `chatbot_intent`) and `suggested_collection_ids`.
- **FR-28** Submitting a prompt must also be allowed for a Guest (`user_id` nullable) and produce structured data for future AI.

### FR-REP (report)
- **FR-29** A `Report` is recorded with `report_entity_type` + `report_reason` + an initial status of `open`.
- **FR-30** resolved-as-valid → `+5` to the reporter's ledger; `dismissed` → no points.

### FR-REPU (reputation and badge)
- **FR-31** `reputation_score` must be computed event-driven from the `ReputationLedger` with the canon formula and displayed as `max(0, score)`.
- **FR-32** Badges must be evaluated with a background job (BullMQ) after each point-earning event according to the canon conditions and recorded in `UserBadge`.
- **FR-33** The `rank` and weekly leaderboard must be computed with a background job (leaderboard = sum of the deltas over the last 7 days).
- **FR-34** The `newcomer` badge is activated at profile completion = 100%.

### FR-PROF (profile)
- **FR-35** The profile must display badges, `reputation_score`, stats (number of reviews/submissions/...), and action history; without exposing the number.

### FR-ADM (admin)
- **FR-36** The admin panel (`admin.jairo.app`) must work with RBAC (`admin`/`super_admin`) on the same API.
- **FR-37** Every admin action (approve/reject/edit/ban/merge/manual_adjust) must be recorded in the `AdminAuditLog` with before/after.
- **FR-38** The admin must have a review/submission/report moderation queue and CRUD for vendor/collection/event.
- **FR-39** The `super_admin` must be able to create an admin, record a `manual_adjust` in the ledger, and run a score recalculation.

### FR-ANL (analytics)
- **FR-40** The system must record key events in PostHog (list in section 10; details in [`09-analytics-tracking.md`](./09-analytics-tracking.md)).

---

## 8. Non-Functional Requirements

| Category | Requirement | Acceptance criterion |
|---|---|---|
| **Performance** | Fast initial load and API response | TTFB of SSR pages (vendor/collection) < 800ms on a normal network; p95 of read API responses < 300ms; map marker load < 1s |
| **Performance/Map** | Optimized geographic query | bbox query on PostGIS with a spatial index; at most N markers in the viewport (clustering at low zoom levels) |
| **Availability** | MVP stability | target uptime ≥ 99.5%; external dependencies (Kavenegar/Neshan/ArvanCloud) with graceful degradation (e.g. if SMS is down, a clear message to the user) |
| **RTL/Persian** | Full right-to-left | the entire UI with the Tailwind RTL plugin; Persian numerals and Jalali (Shamsi) dates in the UI, ISO/UTC in the DB (canon section 7); Persian FTS for search |
| **Security** | Protection of data and access | private mobile number (canon rule 5); JWT with a short-lived access; OTP/API rate-limiting; RBAC in admin; complete audit log; details in [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md) |
| **Security/Content** | Mandatory moderation | no `Review`/`VendorSubmission` becomes public without being `approved` (canon rule 1) |
| **Privacy** | Minimal disclosure | public responses contain only permitted fields; soft delete with `deleted_at` and filtering it out of public queries (canon rule 6) |
| **Scalability** | Growth of user base and data | stateless architecture (JWT); background jobs on a separate BullMQ; DB with proper indexes; cache with Redis; horizontally scalable |
| **Data Reliability** | Integrity | unique constraints (vote, action), FK, soft delete; the ledger as the source of truth for points with the ability to recalculate |
| **Future AI Readiness** | Embeddable schema | structured review text/tag/experience_type/prompt; a reserved `embedding vector` column (pgvector) in Phase 2; each prompt with a `detected_intent`+`suggested_collection_ids` (canon section 5) |
| **SEO** | Discovery from Google | vendor/collection/event pages SSR/SSG with a unique `slug` and Persian metadata |
| **Observability** | Monitoring | structured logging, basic API metrics, and PostHog events |
| **Accessibility** | Basic accessibility | sufficient contrast, keyboard navigation, alt text for photos |

---

## 9. Success Metrics

For each metric: definition, measurement method, and a suggested initial target (the first three months after the MVP launch). Implementation details of the events are in [`09-analytics-tracking.md`](./09-analytics-tracking.md).

| Metric | Definition | Measurement method | Initial target (3 months) |
|---|---|---|---|
| **Number of sign-ups** | Users verified by OTP (`User` `active`) | count of `users` with a verified phone; `signup_completed` event | 3,000 |
| **Active users (WAU/MAU)** | A user who had at least one meaningful action (discovery/save/review/vote) in the period | PostHog active users based on key events | WAU 800 / MAU 2,000 |
| **Approved reviews** | `Review` with `review_status=approved` | count from DB + `review_submit` event → approval rate | 1,500 approved reviews (approval rate ≥ 70%) |
| **User-added vendors** | `Vendor`s created from a `VendorSubmission` with `approved` | count of `approved` submissions | 200 user-approved vendors |
| **Votes cast** | Active `ReviewVote`s (`helpful`+`not_helpful`) | count of `review_votes` + vote event | 5,000 votes |
| **Vendor saves** | Number of `SavedVendor`s (and the ratio of users with at least one save) | count of `saved_vendors` + `vendor_save` event | 6,000 saves; ≥ 40% of users with at least one save |
| **Clicks on map/vendor/event/collection** | Discovery interaction | the `map_interaction`, `vendor_click`, `event_click`, `collection_click` events in PostHog | ≥ 10 discovery clicks per active user per month |
| **Recorded chatbot prompts** | Recorded `ChatbotPromptWaitlist` (Guest+Registered) | count of `chatbot_prompts` + `chatbot_prompt_submit` event | 2,500 prompts (with a `detected_intent` distribution) |

### North Star Metric (proposed)

> **The "number of high-quality structured experiences produced per week"** = (`approved` reviews + `approved` submissions + recorded chatbot prompts) per week.

Why this NSM: it directly measures the **moat** (proprietary, experience-driven data), not a vanity metric. Its growth means that, at the same time, the community is active, the data is clean (because approved), and fuel for the future AI is accumulating. Initial target: ≥ 400 high-quality experiences per week by the end of the third month.

NSM supporting metrics: the Guest→Registered conversion rate, the review approval rate, and the ratio of "contributing" users (those with at least one review/vote/submission) to all active users.

---

## 10. Analytics Events

A short list; the exact name, properties, and schema are in [`09-analytics-tracking.md`](./09-analytics-tracking.md). Tool: PostHog (canon section 5).

- `signup_started`, `otp_requested`, `otp_verified`, `signup_completed`
- `onboarding_interest_selected`, `profile_completed`
- `map_interaction`, `search_performed`, `filter_applied`
- `vendor_click`, `vendor_view`, `vendor_save`, `want_to_go_set`, `visited_set`
- `review_submit`, `review_approved` (server-side), `review_vote` (`helpful`/`not_helpful`)
- `vendor_submission`, `vendor_submission_approved` (server-side)
- `event_click`, `event_action_set` (`interested`/`going`/`went`)
- `collection_click`, `collection_save`
- `chatbot_prompt_submit` (with the property `detected_intent`)
- `report_submitted`
- `badge_earned` (server-side), `reputation_changed` (server-side)

> Convention: events dependent on moderation/points (such as `review_approved`, `badge_earned`, `reputation_changed`) are sent **server-side** so that they are reliable and tamper-proof.

---

## 11. Edge Cases, Risks, and Assumptions

### 11.1 Edge Cases

| # | Scenario | Correct behavior |
|---|---|---|
| EC-1 | Expired/duplicate OTP / 5 wrong attempts | clear message + rate-limit; ability to request again after a cooldown |
| EC-2 | Casting a vote on the user's own review | reject with a 403 error/message; the UI disables the button (canon rule 2) |
| EC-3 | Voting on a non-`approved` review | reject; the vote button is shown only on approved ones |
| EC-4 | Duplicate submission (an existing vendor) | the admin marks `duplicate`; no points; a respectful message to the user |
| EC-5 | A `closed`/`archived` vendor that the user had saved | shown in the saved list with a "closed/not available" badge; removed from public discovery |
| EC-6 | Editing an approved review | revert to `pending` + temporary reversal of the delta until re-approval |
| EC-7 | Deleting a review that has received a helpful vote | `deleted` (soft) + reverse the point delta in the review owner's ledger |
| EC-8 | An event with a past `end_time` but `status=active` | combined "current/finished" computation (canon rule 4); it exits "current" |
| EC-9 | Negative reputation | display `max(0, score)`; the ledger can have a negative delta |
| EC-10 | Point gaming (reciprocal/fake votes) | vote unique constraint + moderation + ability to recalculate + manual_adjust by super_admin; monitoring of suspicious patterns |
| EC-11 | A chatbot prompt by a Guest | allowed with `user_id=null`; records `detected_intent` for the dataset |
| EC-12 | Neshan/Kavenegar/ArvanCloud going down | graceful degradation + a clear message; queuing/retry for SMS |
| EC-13 | Inappropriate photo in a review/submission | moderation before public; report with `inappropriate_content` |
| EC-14 | A `suspended`/`banned` user | block write actions; previous content handled per policy |
| EC-15 | Two admins on one moderation item at the same time | optimistic lock / prevention of a double-action; both in the audit log |

### 11.2 Risks

| # | Risk | Effect | Mitigation |
|---|---|---|---|
| R-1 | **Content cold start** (few vendors/reviews at the start) | empty discovery, the user leaves | initial admin seed (vendor + collection + event); encourage submissions with high points (+25) |
| R-2 | High moderation volume | delay in content becoming public, dissatisfaction | an efficient moderation tool in the admin panel + queue prioritization; an internal SLA criterion |
| R-3 | Reputation/vote gaming | discrediting of the quality signal | constraints + a pattern-detection algorithm + recalculation + manual_adjust |
| R-4 | Dependence on Iranian external services | disruption in OTP/map/photos | graceful degradation, retry, and future alternatives (Mapbox/SMS.ir) in canon |
| R-5 | Low-quality reviews / wrong tags | pollution of the dataset (the moat) | ready-made tags (`review_sentiment`), required `review_experience_type`, moderation |
| R-6 | Low participation rate (consumption only) | the NSM does not grow | the reputation/badge loop, clear CTAs, making it easy to record an experience |
| R-7 | Number privacy | legal/trust risk | canon rule 5, encryption in transit, no disclosure in the API |
| R-8 | Scope creep (adding the chatbot/features too early) | launch delay, waste of resources | adherence to the Non-Goals; managed in [`12-open-questions-decisions.md`](./12-open-questions-decisions.md) |

### 11.3 Assumptions

- A-1: The target user has an active Iranian mobile phone and OTP via SMS is acceptable to them.
- A-2: The Neshan, Kavenegar, and ArvanCloud services are sufficiently stable within the Iranian domain.
- A-3: Users are willing to record experiences for reputation/badge (a non-financial reward).
- A-4: Tehran alone is a sufficient market to validate the MVP.
- A-5: The initial seeded content volume is enough to start the loop.
- A-6: Keeping a clean, embeddable schema in the MVP minimizes the cost of activating AI in Phase 2.
- A-7: A rule/keyword for `detected_intent` is "good enough" in the MVP (high accuracy is not required; the goal is to collect a dataset).

---

## 12. Release Phases and Future Roadmap

A summary; details and timeline are in [`11-roadmap-release-plan.md`](./11-roadmap-release-plan.md).

### Release Phases (summary)
- **Phase 0 — Foundation:** infrastructure (Postgres+PostGIS, NestJS, Next.js, Redis/BullMQ, CI/CD), base schema, phone+OTP auth, initial vendor/collection seed by the admin.
- **Phase 1 — MVP Public Launch (this document):** discovery + map, vendor page, review/vote/moderation, save/want_to_go/visited, submission, events, collections, chatbot prompt waitlist, reports, reputation/badge, admin panel, analytics.
- **Phase 1.5 — Iteration:** improving discovery quality, strengthening the participation loop, fixing the moderation bottleneck, analyzing prompts for intent design.

### Future Roadmap (summary)
- **A real chatbot** on the collected dataset (`ChatbotPromptWaitlist` + structured reviews) + activating `pgvector`/embedding.
- **User-created collections** and light social capabilities.
- **Notification** (canon section 6).
- **A native mobile app** (JWT already compatible).
- **Expansion to other cities** and possibly a vendor panel (self-service).
- Stack alternatives if needed (Mapbox/Google, Meilisearch/Elasticsearch — canon section 5).

> Every decision requiring stakeholder approval is listed in [`12-open-questions-decisions.md`](./12-open-questions-decisions.md).
