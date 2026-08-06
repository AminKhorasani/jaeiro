# 09 — Jairo Analytics & Event Tracking (MVP)

> Purpose of this document: a complete definition of "what is measured, where, with which property, and for which metric" — so that the frontend/backend team can instrument without ambiguity, and the product team can measure funnels, retention, and the North Star from day one of launch. This document is the **canonical source of event names and properties**; every event fired in the code must be defined here.

Version: `v1.0 (MVP)` — Date: 1405/04 (June 2026) — Scope: Tehran only.

> Canonical reference: all enums, statuses, entity names, and stack decisions come from [`00-shared-conventions.md`](./00-shared-conventions.md). Success metrics and the North Star come from [`01-product-strategy-prd.md`](./01-product-strategy-prd.md) §9. Privacy rules, non-disclosure of PII, IP anonymization, and consent come from [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md). If you find a contradiction, the canon file (00) takes precedence.

> Naming note: PRD §10 had a short initial list of events (such as `vendor_click`, `review_submit`). This document normalizes that list into the precise `object_action` convention (e.g., `vendor_viewed`, `review_submitted`). The mapping of old → canonical names is in §11 (appendix) so that PRD references are not lost.

---

## Table of Contents

1. Principles & Conventions (Tool, Naming, Identity)
2. User Properties / Identify
3. Super Properties (shared properties)
4. Complete Event Dictionary
5. Key Funnels
6. North Star & Event ↔ Metric Mapping
7. Recommended PostHog Dashboards
8. Client-side vs Server-side, Avoiding Double-Count, Privacy
9. Implementation Map (Data Layer + Frontend Wrappers + Backend)
10. Governance & Event QA Checklist
11. Appendix: PRD name → canonical mapping

---

## 1. Principles & Conventions

### 1-1. Tool

- **PostHog (self-hosted)** — a canon decision (00 §5). Self-hosted because: full data control (no PII leaves), compatibility with Iran's network constraints, and dataset ownership (aligned with the "moat = data" principle in PRD §1.4).
- Capabilities used: **Events / Autocapture (off)**, **Funnels**, **Trends**, **Retention**, **Paths**, **Cohorts**, **Feature Flags** (for gradual rollout), **Group Analytics** (optional, for treating a vendor as a group).
- **We turn Autocapture off** (`autocapture: false`). Only the explicit events defined in this document are recorded — to prevent noise, cost, and the unintended leakage of sensitive text/selectors.
- Two sending sources: the **browser SDK** (`posthog-js`) for client-side events and the **server SDK** (`posthog-node`) for trust-sensitive events (§8).

### 1-2. Event Naming Convention

- Pattern: **`object_action`** in **`snake_case`**; the object is singular, the action is a past-tense verb (it happened). Example: `vendor_saved`, `review_submitted`, `map_filter_applied`.
- Names are **English** (descriptions in Persian). Objects belong to the same family as the entity names in canon §2 (`vendor`, `review`, `event`, `collection`, `vendor_submission`, `report`, `chatbot_prompt`).
- Properties are also English `snake_case`. Enum values are **exactly** equal to canon §3 (e.g., `experience_type: "date"`, `vendor_type: "cafe"`).
- Entity identifier properties always carry the `_id` suffix and have the same type as the DB (UUID / BIGINT as a string). For entities that have a slug, both `*_id` and `*_slug` are sent.
- Avoid high cardinality in the event name: differences are pushed into properties, not into the name. (For example, a single `event_action_set` with the property `action_type`, rather than three separate events — except where a funnel needs a distinct step; §4.)

### 1-3. Identity: Identified vs Anonymous

| Status | Who | How they are identified |
|---|---|---|
| **Anonymous** | Guest (not logged in) — Persona 4 of the PRD | PostHog creates an `anonymous_id` (a random distinct_id) in a cookie/localStorage. All discovery, prompt, and view events are recorded under this id. |
| **Identified** | Logged-in user (`user_role=user`) | After OTP confirmation, they are connected to `user_id` (the UUID from the DB) via `posthog.identify(user_id, …)`. |

- The **final `distinct_id` = `user.id` (UUID)** for a logged-in user. The same id is used on client and server so that events from the two sources land on a single profile (§8).
- **Never** use a phone number, email, or any PII as the distinct_id (canon rule 5 + document 10).

### 1-4. Anonymous → User Stitching (after login)

This is the most important rule for the correctness of the "Activation" funnel, because the real user flow **starts as a Guest** (discovery → action 🔒 → AuthModal → login) — per the return-to-action in [`02`](./02-user-flows-ux.md) §2.

```
[Guest browses]            distinct_id = anon_xxx   (vendor_viewed, map_opened, chatbot_prompt_submitted ...)
        │
        ▼ action 🔒 → AuthModal → otp_verified (backend tells us is_new)
        │
        ▼ immediately after receiving the token, on the client:
   posthog.identify(user_id, { ...userProps })   ← aliases (merges) the anon history into user_id
        │
        ▼ session continues with distinct_id = user_id (resume pendingAction)
```

- In PostHog, calling `identify(user_id)` while the current distinct_id is anonymous automatically performs an **anon→identified merge** (the anon history attaches to the user profile). So a funnel that starts at `vendor_viewed` (anon) and reaches `review_submitted` (identified) is counted on a single person.
- Technical rule: **call `identify` exactly once and immediately after auth success (both signup and login)**, before resuming the `pendingAction`. If the user is already identified and has reopened the session, call `identify` once with fresh properties during app bootstrap (idempotent).
- **`posthog.reset()`** is called on logout so the distinct_id returns to anonymous and the next user's events on the same device do not attach to the previous profile.
- On the **server**, events are always sent with `distinct_id = user_id`; the server never knows (and should never know) the anonymous_id. We have no fully anonymous server-side events.

---

## 2. User Properties / Identify

These properties are set on the user profile with `posthog.identify(user_id, { $set: {...}, $set_once: {...} })`. **None of them are sensitive PII** — per document 10 and canon rule 5: **phone number, OTP code, real name, exact address, token — are never sent.** Only identifiers, counters, and coarse categories.

| Property | Type | Source / computation | $set or $set_once | Example | Description |
|---|---|---|---|---|---|
| `user_id` | string (UUID) | DB `users.id` | distinct_id | `"018f...c2"` | Same as distinct_id; also set as a property for convenient querying. |
| `city` | string | profile | `$set` | `"tehran"` | In the MVP always `tehran` (product scope). Kept for a future multi-city expansion. |
| `age_range` | string | onboarding | `$set` | `"25_34"` | Coarse age band (not an exact birth date — privacy). Suggested enum: `under_18`,`18_24`,`25_34`,`35_44`,`45_plus`. |
| `interests_count` | integer | count of `user_interests` | `$set` | `5` | For the "user with rich interests" cohort. |
| `top_interest_categories` | string[] | from `interest_category` | `$set` | `["food","vibe"]` | Coarse category, not the granular interests themselves (cardinality control). |
| `reputation_score` | integer | `max(0, score)` from the ledger | `$set` | `130` | Updated server-side after each score change (§8). |
| `reputation_tier` | string | bucketing of score | `$set` | `"contributor"` | Suggested buckets: `newbie(0)`,`active(1-99)`,`contributor(100-499)`,`expert(500-999)`,`guide(1000+)`. For segmentation without high cardinality. |
| `rank` | integer | background job rank | `$set` | `42` | Position based on `reputation_score` (canon §4). Optional — only if the sync cost is acceptable. |
| `badges_count` | integer | count of `user_badges` | `$set` | `3` | Number of badges earned. |
| `badge_slugs` | string[] | slugs from canon §4 | `$set` | `["newcomer","active_foodie"]` | For the "holders of badge X" cohort. Limited cardinality (8 badges). |
| `profile_completion` | integer (0–100) | canon §4 formula | `$set` | `100` | Profile completion percentage. |
| `is_profile_complete` | boolean | `profile_completion == 100` | `$set` | `true` | Derived; for the activation cohort. |
| `approved_reviews_count` | integer | DB | `$set` | `12` | For the "contributor" segmentation (PRD §9, supporting metric for the NSM). |
| `approved_submissions_count` | integer | DB | `$set` | `2` | — |
| `helpful_votes_received` | integer | DB | `$set` | `40` | — |
| `signup_date` | string (ISO date) | `users.created_at` | `$set_once` | `"2026-06-26"` | Only once; the basis for retention cohorts and age. |
| `signup_method` | string | auth flow | `$set_once` | `"phone_otp"` | In the MVP always `phone_otp`. |
| `user_role` | string | canon §3 | `$set` | `"user"` | `user`/`admin`/`super_admin`. Admins are usually filtered out of product dashboards. |
| `user_status` | string | canon §3 | `$set` | `"active"` | `active`/`suspended`/`banned`/`deleted`. |
| `is_internal` | boolean | team/test | `$set` | `false` | A flag to exclude internal traffic from metrics (team, QA, seed). |

**Rules:**
- Counter and score properties that depend on moderation/scoring are updated **server-side** (via `posthog.capture` or `posthog.identify` in the backend after committing the transaction) so they remain trustworthy.
- Onboarding properties (`age_range`, `interests_count`, `top_interest_categories`, `city`) are set client-side when onboarding is recorded.
- On each `identify`, only deltas are not required; setting the full snapshot is lightweight and reduces drift to zero. But leave high-churn properties (score/rank) to the server event, not to every pageload.
- **Never** set `phone`, `phone_number`, `otp`, `full_name`, `lat/lng of home`, `email`, `access_token`, `ip` as a user property (document 10).

---

## 3. Super Properties (shared properties)

With `posthog.register({...})` these are automatically attached to **all** client-side events. The server adds these manually to the properties on every `capture` (because there is no `register` on the server side).

| Super Property | Type | Example | Description |
|---|---|---|---|
| `platform` | string | `"web"` | In the MVP always `web` (web app). Reserved for a future native (canon Non-Goals). server-side: `"server"`. |
| `is_logged_in` | boolean | `true` | A snapshot of the auth status at the moment of the event (complementing distinct_id, for fast segmentation). |
| `app_version` | string | `"1.0.0"` | From the build (env `NEXT_PUBLIC_APP_VERSION` / short git sha). For tracking event regressions after a deploy. |
| `locale` | string | `"fa-IR"` | In the MVP always `fa-IR`. |
| `device_type` | string | `"mobile"` | `mobile`/`desktop`/`tablet` — the product is mobile-first (07 §8); for analyzing behavioral differences. |
| `is_internal` | boolean | `false` | An internal-traffic flag (both a super and a user prop; for global filtering). |
| `surface` | string | `"map"` | (optional, per-event override) the location/surface of the event: `map`,`home_feed`,`vendor_page`,`search`,`profile`,`collection`,`event`,`assistant`. For attributing events to the UI surface. |

> PostHog collects `referrer`, `utm_*`, `$current_url`, `$browser`, `$os`, `$device_type` (raw) as built-ins; no manual register is needed. But to ensure product-level meaning, we also keep our own `device_type`.

---

## 4. Complete Event Dictionary

Convention for the "Side" column: `C` = client-side (`posthog-js`), `S` = server-side (`posthog-node`, after committing the transaction), `C→S` = the client sends the intent version, but the truth comes from the server (§8).

> The shared properties of §3 (super properties) are attached to all of them and are not repeated in the tables. Only the properties specific to each event are listed. All events implicitly have `timestamp` and `distinct_id`.

### 4-1. Auth & Onboarding

| Event | Side | Trigger (where/when) | Properties (type — example) | Metric/Funnel |
|---|---|---|---|---|
| `signup_started` | C | Opening the `AuthModal` with intent to sign up/log in (clicking "Log in / Sign up" or any action 🔒). [02 §3-a Step1] | `entry_point` (string — `"navbar"`/`"gated_action"`/`"assistant"`), `gated_action_type` (string\|null — e.g., `"vendor_saved"`) | Activation Funnel step 0; Guest→Registered |
| `otp_requested` | C→S | A successful OTP request sent to the backend (`POST /auth/otp/request`). The client event is for UX, the server event is the trustworthy one (for rate/delivery). | `resend` (boolean — `false`), `attempt_no` (integer — `1`) | Activation step 1; OTP delivery rate |
| `otp_verified` | S | Successful OTP verification in the backend (`POST /auth/otp/verify`). **Server-side** because it is the truth point of identity. | `is_new` (boolean — `true` means signup, `false` means login) | Activation step 2; signup/login split |
| `user_signed_up` | S | Only when `is_new=true` (a new user was created). The same moment the `active` `User` is created. | `signup_method` (string — `"phone_otp"`) | **The "number of signups" metric** (PRD §9 = 3000); the canonical form of the PRD's `signup_completed` |
| `onboarding_interest_selected` | C | Each time an interest is selected/deselected in the onboarding wizard (or batched at the end of the step). [02 §3-a Onboarding] | `interest_category` (string — `"food"`), `selected_count` (integer — `3`) | Interest-richness analysis; input to future personalization |
| `onboarding_completed` | C | Successful completion of the onboarding wizard (final save of fields + interests). | `interests_count` (integer — `5`), `profile_completion` (integer — `100`), `skipped` (boolean — `false`) | **Activation Funnel step 3**; activation of the `newcomer` badge |
| `profile_completed` | S | `profile_completion` reaching 100% (computed by the server, because it depends on weighted fields). Equivalent to the condition for the `newcomer` badge. | `profile_completion` (integer — `100`) | Activation support; trigger for the `newcomer` badge |

> Note: `onboarding_completed` (wizard finish, client) and `profile_completed` (reaching 100%, server) may not be simultaneous (the user can complete the profile later). We keep both separate.

### 4-2. Discovery: Map / Search / Filter / Feed

| Event | Side | Trigger | Properties | Metric/Funnel |
|---|---|---|---|---|
| `map_opened` | C | Opening/mounting the map (the Map page or the map tab of Home). Once per mount, not per pan. | `default_filters` (object — `{type:[],tag:[]}`), `marker_count` (integer — `48`) | **Map engagement funnel step 0**; map-click metric |
| `map_moved` | C | End of pan/zoom (debounced, e.g., 500ms of stillness). Throttle/debounce is mandatory to prevent flooding. | `zoom` (integer — `14`), `result_count` (integer — `32`) | Map engagement; depth of exploration |
| `map_filter_applied` | C | Applying a filter on the map/list (a change to `useMapFilterStore` that syncs to the URL — 07 §7-3). Debounced. | `vendor_type` (string[] — `["cafe"]`), `tag_slugs` (string[] — `["cozy","date"]`), `occasion` (string\|null — `"date"`), `open_now` (boolean — `false`), `result_count` (integer — `12`) | **Map engagement funnel step 1**; the canonical form of the PRD's `filter_applied` |
| `search_performed` | C | Submitting a Persian FTS text search (debounced; only on submit/stillness, not on every keystroke). | `query_length` (integer — `8`), `has_results` (boolean — `true`), `result_count` (integer — `5`) | Search analysis; **the query text is not recorded** (privacy, §8) |
| `vendor_viewed` | C | Displaying the full vendor page (`/vendors/[slug]` mount) or opening the preview card from a marker. | `vendor_id` (string), `vendor_slug` (string), `vendor_type` (string — `"cafe"`), `surface` (string — `"map"`/`"search"`/`"home_feed"`/`"collection"`), `position` (integer\|null — position in the list) | **Activation funnel step 4 (first vendor view)**; the canonical form of the PRD's `vendor_click`+`vendor_view` |
| `collection_viewed` | C | Opening the collection page (`/collections/[slug]`) or clicking a collection on Home. | `collection_id` (string), `collection_slug` (string), `surface` (string — `"home_feed"`) | Collection-click metric; the canonical form of `collection_click` |
| `event_viewed` | C | Opening the event page (`/events/[id]`) or clicking an event card. | `event_id` (string), `event_type` (string — `"football"`), `event_status` (string — `"active"`), `is_live` (boolean — canon 4-clause 4 computation) | Event-click metric; the canonical form of `event_click` |

### 4-3. Vendor Actions (Save / Want-to-go / Visited)

These are 🔒 (logged-in only — canon rule 3). The client sends the event optimistically; correctness is settled by the server invalidate (07 §5-3). To prevent double-count, **the event fires only on a real transition** (not on every idempotent click).

| Event | Side | Trigger | Properties | Metric/Funnel |
|---|---|---|---|---|
| `vendor_saved` | C | Success of `useSaveVendor` in the toggle-on state (a `SavedVendor` was created). toggle-off → `vendor_unsaved`. | `vendor_id` (string), `vendor_type` (string), `surface` (string) | **The "vendor saves" metric** (PRD §9 = 6000); the canonical form of `vendor_save` |
| `vendor_unsaved` | C | Save toggle-off (the `SavedVendor` was deleted). | `vendor_id` (string) | Net save rate; preventing over-count |
| `vendor_want_to_go` | C | Success of `useVendorAction` with `action_type=want_to_go` (a record was created, not an idempotent repeat). [02 §3-c] | `vendor_id` (string), `vendor_type` (string), `surface` (string) | Intent signal (PRD §1.4 moat); the canonical form of `want_to_go_set` |
| `vendor_visited_clicked` | C | Clicking "I went" → a `UserVendorAction` with `action_type=visited` (a new record). Usually the hook that starts a review (02 §3-d). | `vendor_id` (string), `vendor_type` (string), `prompted_review` (boolean — whether the review CTA was shown) | Experience signal; input to the Contribution funnel; the canonical form of `visited_set` |

### 4-4. Review (5-step submission + Moderation + Vote)

The review submission flow is a 5-step wizard (07 §6-3, 02 §3-d). To measure each step's drop-off, in addition to `review_started` and `review_submitted`, we also have a lightweight step event.

| Event | Side | Trigger | Properties | Metric/Funnel |
|---|---|---|---|---|
| `review_started` | C | Opening the review wizard (Step 1) — from the "Submit experience" CTA, the post-`visited` hook, or the profile. | `vendor_id` (string), `entry_point` (string — `"vendor_page"`/`"post_visit"`/`"profile"`) | **Contribution funnel step 2** |
| `review_step_completed` | C | Finishing each wizard step and moving to the next. | `step` (integer — `1..5`), `step_name` (string — `"experience_type"`/`"rating"`/`"text"`/`"tags"`/`"photo"`), `vendor_id` (string) | Within-step drop-off analysis of the wizard |
| `review_draft_saved` | C | Saving a draft (manual or auto in `useReviewDraftStore`). [07 §6-3] | `vendor_id` (string), `last_step` (integer — `3`) | Draft recovery; return rate |
| `review_submitted` | C→S | Successful form submit → a `Review` with `review_status=pending` was created (canon rule 1). Client UX, but `review_id` and the truth come from the server response. | `review_id` (string), `vendor_id` (string), `experience_type` (string — `"date"`), `tag_count` (integer — `3`), `tag_slugs` (string[]), `has_photo` (boolean — `true`), `text_length` (integer — `180`; **not the text**), `rating_overall` (integer — `4`) | **The "approved reviews" metric (input)**; Contribution step 3; NSM; the canonical form of `review_submit` |
| `review_approved` | **S** | The admin set the review to `approved` (after commit + recording `+10` in the ledger). [08 moderation] | `review_id` (string), `vendor_id` (string), `author_user_id` (string), `experience_type` (string), `time_to_approval_hours` (number — `4.2`), `moderator_id` (string — for moderation throughput) | **The "approved reviews" metric (= 1500, approval rate ≥70%)**; NSM; Contribution step 4 |
| `review_rejected` | **S** | The admin set the review to `rejected`/`flagged`. | `review_id` (string), `reason` (string\|null), `moderator_id` (string) | Approval rate; content quality |
| `review_voted_helpful` | C→S | The user cast a `helpful` vote on an `approved` review (not their own) or switched from `not_helpful` (canon rule 2). | `review_id` (string), `vendor_id` (string), `review_author_id` (string), `switched_from` (string\|null — `"not_helpful"`) | **The "votes cast" metric (= 5000)**; quality signal; the canonical form of `review_vote(helpful)` |
| `review_voted_not_helpful` | C→S | A `not_helpful` vote or a switch from `helpful`. | `review_id` (string), `vendor_id` (string), `review_author_id` (string), `switched_from` (string\|null) | Vote metric; negative quality signal |
| `review_vote_removed` | C | Removing a vote (toggle-off). | `review_id` (string), `previous_vote` (string — `"helpful"`) | Net vote rate; preventing over-count |

> We make the vote events `C→S`: the client fires the event for optimistic UI, but the **valid metric count comes from the server** (`review_voted_*` in the backend, after writing `ReviewVote` and the ledger). To prevent double-count in the metric count, the vote metric dashboard is filtered on the **server-side version** (property `$lib == "posthog-node"` or the explicit property `source:"server"`; §8).

### 4-5. Events (EventUserAction)

| Event | Side | Trigger | Properties | Metric/Funnel |
|---|---|---|---|---|
| `event_interested` | C | An `EventUserAction` with `interested` was recorded. [02 §3-z] | `event_id` (string), `event_type` (string — `"mafia"`), `is_live` (boolean) | Event interaction; the canonical form of `event_action_set(interested)` |
| `event_going` | C | An `EventUserAction` with `going` was recorded. | `event_id` (string), `event_type` (string), `is_live` (boolean) | Counts toward the `event_goer` badge |
| `event_went` | C | An `EventUserAction` with `went` (a finished event). | `event_id` (string), `event_type` (string) | `event_goer` badge |
| `event_action_removed` | C | Removing an event action (toggle-off). | `event_id` (string), `previous_action` (string) | Net rate |

### 4-6. Collections

| Event | Side | Trigger | Properties | Metric/Funnel |
|---|---|---|---|---|
| `collection_saved` | C | A `SavedCollection` was created (toggle-on). [02 §3-h] | `collection_id` (string), `collection_slug` (string), `surface` (string) | The canonical form of `collection_save` |
| `collection_unsaved` | C | toggle-off. | `collection_id` (string) | Net rate |

### 4-7. Vendor Submission

| Event | Side | Trigger | Properties | Metric/Funnel |
|---|---|---|---|---|
| `vendor_submission_started` | C | Opening the Add Vendor form (07 §6-4, 02 §3-w). | `entry_point` (string — `"map_empty"`/`"profile"`/`"nav"`) | **Submission funnel step 0** |
| `vendor_submission_submitted` | C→S | Successful submit → a `VendorSubmission` with `pending` was created. | `submission_id` (string), `vendor_type` (string — `"restaurant"`), `has_location` (boolean — `true`), `suggested_tag_count` (integer — `4`) | **Submission funnel step 1**; the canonical form of `vendor_submission` |
| `vendor_submission_approved` | **S** | The admin set it to `approved` → a `Vendor` was created + `+25` ledger. [08] | `submission_id` (string), `created_vendor_id` (string), `submitter_user_id` (string), `time_to_decision_hours` (number), `moderator_id` (string) | **The "user-added vendors" metric (= 200)**; NSM; Submission step 2 |
| `vendor_submission_rejected` | **S** | `rejected`/`duplicate`/`needs_more_info`. | `submission_id` (string), `decision` (string — `"duplicate"`), `moderator_id` (string) | Submission quality; moderation throughput |

### 4-8. Chatbot Prompt Waitlist

| Event | Side | Trigger | Properties | Metric/Funnel |
|---|---|---|---|---|
| `chatbot_prompt_submitted` | C→S | Submitting the "Where should I go?" box → a `ChatbotPromptWaitlist` was recorded (Guests are also allowed, `user_id` nullable — FR-28). [02 §3-t] | `prompt_length` (integer — `42`; **not the raw text**), `detected_intent` (string — one of canon §3's `chatbot_intent`, e.g., `"find_date_spot"`), `suggested_collection_count` (integer — `2`), `is_guest` (boolean — `true`) | **The "chatbot prompts" metric (= 2500)**; NSM; Chatbot-intent funnel step 1; the canonical form of `chatbot_prompt_submit` |
| `chatbot_suggestion_clicked` | C | Clicking one of the suggested collections after a prompt (02 §3-t). | `collection_id` (string), `detected_intent` (string), `position` (integer — `0`) | **Chatbot-intent funnel step 2**; measuring the value of the rule-based suggestion |
| `chatbot_coming_soon_seen` | C | Displaying the Coming Soon banner/box (impression, throttled per session). | `surface` (string — `"home"`) | Measuring exposure; the denominator of the prompt-submission rate |

> **Critical privacy note:** the raw prompt text is **not sent to PostHog**; only `detected_intent` and `prompt_length`. The full text stays in the DB (`chatbot_prompts`) for the future dataset (PRD §1.4), and deeper text analysis is done from the DB, not from analytics. (Document 10: do not send free user content to the analytics tool.)

### 4-9. Reports & System (Moderation / Reputation)

| Event | Side | Trigger | Properties | Metric/Funnel |
|---|---|---|---|---|
| `report_submitted` | C→S | Recording a `Report` with `report_status=open` (02 §3-y). | `report_id` (string), `entity_type` (string — canon `report_entity_type`, e.g., `"review"`), `reason` (string — canon `report_reason`), `has_description` (boolean) | Community health; input to moderation |
| `report_resolved` | **S** | The admin closed the report. resolved-as-valid → `+5` ledger for the reporter. | `report_id` (string), `resolution` (string — `"resolved"`/`"dismissed"`), `is_valid` (boolean), `moderator_id` (string), `time_to_resolution_hours` (number) | Content Moderation throughput dashboard |
| `badge_earned` | **S** | A background job found the badge condition satisfied and created a `UserBadge` (canon §4). | `badge_slug` (string — `"active_foodie"`), `trigger_source` (string — `"review_approved"`) | Engagement; effectiveness of the reward loop |
| `reputation_changed` | **S** | Recording a new row in `ReputationLedger` (every delta). | `delta` (integer — `10`), `source_type` (string — `"review_approved"`/`"vote_received"`/`"submission_approved"`/`"report_valid"`/`"manual_adjust"`), `new_score` (integer — `140`) | Loop health; gaming detection (EC-10) |

> The events `*_approved`, `*_rejected`, `*_resolved`, `badge_earned`, `reputation_changed`, `review_approved`, `vendor_submission_approved`, `otp_verified`, `user_signed_up`, `profile_completed` are **all server-side** (PRD §10 convention: moderation/score-dependent events must be tamper-proof).

---

## 5. Key Funnels

Each funnel is built in PostHog as a Funnel Insight. Because of stitching (§1-4), funnels that start at Guest and reach Registered are counted on a single profile. The suggested conversion window is 1 hour to 1 day for short-term funnels, and up to 7 days for Contribution.

### Funnel 1 — Activation (Guest → active contributing user)

```
1. signup_started
2. otp_requested
3. otp_verified            (is_new=true → signup branch)
4. onboarding_completed
5. vendor_viewed           (first vendor view after login — or even before, because it is stitched)
6. review_submitted        (first review — the peak of activation)
```
- KPI: pass rate for step 1→4 = **Onboarding completion**; step 4→6 = **Activation to contribution**.
- This funnel directly feeds the "number of signups" metric and the "contributor ratio" (PRD §9).
- A lighter version of Activation (without requiring a review): `signup_started → otp_verified → onboarding_completed → vendor_saved` (the first meaningful action) — for consumer users (Persona 1).

### Funnel 2 — Contribution (contributing to data generation)

```
1. vendor_viewed
2. review_started
3. review_submitted        (review_status=pending)
4. review_approved         (server-side — the real peak of the NSM)
```
- KPI: step 3→4 = **approval rate** (PRD target ≥70%). step 1→2 = reader-to-writer conversion rate.
- Double-count trap: step 4 is only a server-side event (it cannot be forged client-side).
- The granular wizard sub-funnel (drop-off per step): `review_started → review_step_completed(step=1..5) → review_submitted` with a breakdown on `step`.

### Funnel 3 — Map Engagement (discovery)

```
1. map_opened
2. map_filter_applied  (or map_moved — exploration)
3. vendor_viewed
4. vendor_saved / vendor_want_to_go   (output action)
```
- KPI: map→vendor view rate (depth of discovery), and view→action (the value of discovery). Feeds the "discovery clicks" metric (PRD §9, ≥10/active user per month).
- Breakdown on `vendor_type` and `occasion` to understand which occasion/type gets the most discovery (aligned with the "occasion-first" positioning, PRD §1.2).

### Funnel 4 — Submission (adding a user vendor)

```
1. vendor_submission_started
2. vendor_submission_submitted   (pending)
3. vendor_submission_approved    (server-side → a Vendor was created, +25)
```
- KPI: step 2→3 = submission acceptance rate; feeds the "user-added vendors" metric (= 200) and the NSM.

### Funnel 5 — Chatbot-Intent (measuring demand for "Where should I go?")

```
1. chatbot_coming_soon_seen   (impression)
2. chatbot_prompt_submitted   (with detected_intent)
3. chatbot_suggestion_clicked (clicking a rule-based suggestion)
```
- KPI: seen→submit rate (real demand for the assistant), submit→suggestion_click (the quality of initial intent matching). Breakdown on `detected_intent` → demand distribution (input to the phase-2 chatbot design, PRD §1.5).

---

## 6. North Star & Event ↔ Metric Mapping

### North Star Metric (from PRD §9)

> **"Number of structured, high-quality experiences generated per week"** = (`review_approved` + `vendor_submission_approved` + `chatbot_prompt_submitted`) per week.

- PostHog implementation: a **Trends Insight** with three event series (all three units of a "structured experience"), weekly aggregation (`weekly`), `total count`.
  - The first two series are **server-side** (approved → quality-guaranteed, non-forgeable).
  - The third series (prompt) is client+server — to prevent double-count, only the server-side version is counted (or filter `source:"server"`).
- Initial target: **≥400 high-quality experiences per week** by the end of the third month (PRD §9).
- Supporting metrics (aligned with the PRD): the Guest→Registered conversion rate (Funnel 1), the review approval rate (Funnel 2 step 3→4), and the ratio of contributing users (cohort: users with at least one `review_submitted`/`review_voted_*`/`vendor_submission_submitted`) to total active.

### Metric → Events Mapping Table (aligned with PRD §9)

| Product metric (PRD §9) | 3-month target | Source event(s) | Truth source | Note |
|---|---|---|---|---|
| **Number of signups** | 3,000 | `user_signed_up` | S | `is_new=true`; the canonical form of `signup_completed`. Count of unique distinct_id. |
| **WAU / MAU (active user)** | WAU 800 / MAU 2,000 | Definition of "meaningful action": any one of `vendor_viewed`,`map_filter_applied`,`vendor_saved`,`review_submitted`,`review_voted_*`,`vendor_want_to_go`,`event_*`,`collection_saved` | C+S | PostHog **Active Users** with key events defined (not mere pageviews). Filter `is_internal=false`. |
| **Approved reviews** | 1,500 (approval ≥70%) | Counter: `review_approved`; approval denominator: `review_submitted` | S (counter) | approval rate = `review_approved / review_submitted` over the period. |
| **User-added vendors** | 200 | `vendor_submission_approved` | S | — |
| **Votes cast** | 5,000 | `review_voted_helpful` + `review_voted_not_helpful` | S (server version) | Minus `review_vote_removed` for "net". |
| **Vendor saves** | 6,000; ≥40% of users with ≥1 save | `vendor_saved` minus `vendor_unsaved`; the "≥1 save" cohort | C | User ratio: the cohort with at least one `vendor_saved`. |
| **Discovery clicks** | ≥10 / active user / month | `map_moved`+`map_filter_applied`+`vendor_viewed`+`event_viewed`+`collection_viewed` | C | Average per active user (Trends ÷ Active Users). The canonical form of `map_interaction`+`*_click`. |
| **Chatbot prompts** | 2,500 | `chatbot_prompt_submitted` (breakdown `detected_intent`) | C+S (count S) | Intent distribution = input to chatbot design. |
| **North Star (high-quality experiences/week)** | ≥400/week | `review_approved` + `vendor_submission_approved` + `chatbot_prompt_submitted` | S | Weekly Trends, sum of the three series. |

---

## 7. Recommended PostHog Dashboards

Five main dashboards. Each is built by default with the global filter **`is_internal = false`** and **`user_role != admin`** (excluding internal/admin traffic).

### Dashboard 1 — Acquisition
- **Insights:** Daily/weekly New signups (`user_signed_up`); entry sources (breakdown `entry_point` on `signup_started`); Guest→Registered rate (Funnel: `vendor_viewed`/`map_opened` (anon) → `user_signed_up`); `device_type` distribution and referrer/UTM (built-in).
- **Goal:** understand where the user comes from, with what intent, and how much they convert.

### Dashboard 2 — Activation
- **Insights:** Funnel 1 (full Activation); Onboarding completion rate (`signup_started`→`onboarding_completed`); `profile_completion` distribution; Time-to-first-`vendor_viewed` and Time-to-first-`review_submitted`; rate of earning the `newcomer` badge (`badge_earned` with `badge_slug=newcomer`).
- **Goal:** measure what percentage of new users reach the "value moment" (first discovery/contribution).

### Dashboard 3 — Engagement & Discovery
- **Insights:** WAU/MAU (Active Users on key events); DAU/MAU stickiness ratio; Retention curve (cohort by `signup_date`, returning with any meaningful action); Map engagement funnel (Funnel 3); discovery clicks per active user; discovery breakdown on `vendor_type`/`occasion`; `detected_intent` distribution from prompts; Paths from `map_opened`.
- **Goal:** monitor discovery health and stickiness; understand whether being occasion-first works.

### Dashboard 4 — Contribution / Community Health
- **Insights:** North Star (weekly Trends); Contribution funnel (Funnel 2); review approval rate; daily reviews/submissions/votes; contributor-to-active ratio (cohort); `reputation_tier` distribution; `badge_earned` broken down by `badge_slug`; `reputation_changed` broken down by `source_type` (gaming monitoring — EC-10, an abnormal breakdown of `vote_received`); weekly Leaderboard (sum of `delta` over the last 7 days — canon §4).
- **Goal:** the heart of the product; measuring the data-generation engine (moat) and the health of the reward loop.

### Dashboard 5 — Content Moderation Throughput
- **Insights:** input vs output queue: `review_submitted` vs `review_approved`+`review_rejected`; the same for submission and report; distribution of `time_to_approval_hours` / `time_to_decision_hours` / `time_to_resolution_hours` (p50/p95 — measuring the internal SLA, PRD R-2); throughput per `moderator_id`; approximate backlog (submitted minus decided over the period); reject/duplicate rate.
- **Goal:** ensure moderation does not become a bottleneck (risk R-2) and content goes public on time.

> Additional dashboard (optional) — **Funnels Overview**: all five funnels of §5 side by side for the product's weekly review.

---

## 8. Client-side vs Server-side, Double-Count, Privacy

### 8-1. When client, when server?

| Criterion | Client-side (`posthog-js`) | Server-side (`posthog-node`) |
|---|---|---|
| Event type | UI interaction, intent, navigation, impression | identity truth, moderation, score, badge |
| Examples | `vendor_viewed`, `map_filter_applied`, `review_started`, `vendor_saved` | `otp_verified`, `user_signed_up`, `review_approved`, `vendor_submission_approved`, `badge_earned`, `reputation_changed`, `*_resolved` |
| Why | full UI context, low latency, automatic super properties | non-tamperable from the browser, independent of client success, per the PRD §10 convention |

- PRD §10 rule: **moderation/score-dependent events are always server-side** so they are trustworthy and non-forgeable. This document extends that into the explicit list of §4.
- `C→S` events (such as `review_submitted`, `*_vote*`, `chatbot_prompt_submitted`): the client fires the event for UX/optimistic purposes, but **for count metrics, the server version is the source**. Every server-side event gets a `source: "server"` property (and the client gets `source: "client"`) so that exactly one can be counted in the dashboard.

### 8-2. Avoiding Double-Count

1. **Transition-event idempotency:** toggle actions (save/vote/want_to_go/event action) fire the event only on a **real transition**, not on every click. If the mutation was a no-op because of server idempotency (the record already existed), **the event does not fire**. (07 §5-3 optimistic; onSuccess only when the server response was "created".)
2. **Source separation for C→S:** official metrics are filtered on `source:"server"` so one action is not counted twice (both client and server).
3. **debounce/throttle:** `map_moved`, `map_filter_applied`, `search_performed` with debounce (500ms) so that one continuous interaction becomes one event.
4. **mount-once:** the `*_viewed` and `*_seen` events with a "once per mount/route-change" guard (not per re-render). In App Router with a `useEffect` depending on the route key.
5. **dedup on a stable id:** for sensitive server-side events, in case of retry, an idempotency key (e.g., `review_id`+event_name) is used so the job does not resend (BullMQ is at-least-once → we must build an at-most-once-effect).
6. **StrictMode dev:** in development, `useEffect` runs twice; a ref guard is needed to prevent double-capture in dev (it is not a problem in prod, but we keep the guard).

### 8-3. Privacy (per document 10)

- **No PII goes to PostHog:** not `phone`, not `otp`, not `full_name`, not `email`, not `access_token`, not the home address/coordinates, not the raw text of a review/prompt/search. Only identifiers (UUID), counters, enums, and lengths (`text_length`, `prompt_length`).
- **IP anonymization:** in PostHog, `disable_geoip` cannot be fully requested (we need the city), but to comply with document 10: if needed, use `property_blacklist`/server configuration to **not store the full IP** or to mask the last octet. The final decision on the anonymization level is in [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md). Because it is self-hosted, the IP does not leave our own infrastructure.
- **Consent:** loading `posthog-js` is placed behind a **consent gate**; until the user has given basic analytics consent, init is done with `opt_out_capturing_by_default: true` or it is not loaded at all. The details of the consent policy and banner are in document 10. **Operational server-side events** (transaction success, score counting) that have no PII and are needed for product health are handled separately per the document 10 policy.
- **Reverse proxy:** for stability on Iran's network and to avoid blocking, `posthog-js` is served through a reverse proxy on our own domain (`/ph/*` → the internal instance); because it is self-hosted, this is mostly an internal routing matter.
- **No phone logging:** consistent with 07 §errors — the phone number is never in a log/error/analytics (canon rule 5).
- **Right to deletion:** when a user is deleted (`user_status=deleted`), a job can delete the PostHog profile by distinct_id (the PostHog delete person API) — details in document 10.

---

## 9. Implementation Map

### 9-1. Data Layer (the central event contract)

To prevent drift, **all events go through a single typed central module**, not scattered `posthog.capture` calls.

- Shared package: `@jairo/analytics` (same family as `@jairo/shared/schemas` in 07 §6).
- An **enum/const of event names** + a **typed map of name → property schema** (with Zod or a TS type). Value enums (`vendor_type`, `experience_type`, `detected_intent`, ...) are imported **directly from the canon §3 consts** so they never drift (the same pattern as 07 §6).
- A `track(name, props)` function that: (1) checks the name against the registry, (2) attaches super properties, (3) warns in dev if a property is unknown/missing, (4) calls `posthog.capture`.

```ts
// conceptual — a contract, not the final implementation
export const EVENTS = {
  VENDOR_VIEWED: 'vendor_viewed',
  REVIEW_SUBMITTED: 'review_submitted',
  // ...
} as const;

type EventProps = {
  vendor_viewed: { vendor_id: string; vendor_slug: string; vendor_type: VendorType; surface: Surface; position?: number };
  review_submitted: { review_id: string; vendor_id: string; experience_type: ExperienceType; tag_count: number; has_photo: boolean; text_length: number; rating_overall: number };
  // ...
};

export function track<K extends keyof EventProps>(name: K, props: EventProps[K]): void { /* validate + capture */ }
```

### 9-2. Frontend Wrappers (mapping to the actions of 02 / 07)

Events fire **inside the same hook/mutation that performs the action** (in `onSuccess` with a transition guard), not scattered in the components. Mapping to the 07 structure:

| Action (02/07) | Where it fires | Event |
|---|---|---|
| `AuthModal` open | the `AuthModal` component (07 §4) | `signup_started` |
| `OtpStep` request/verify | `useRequestOtp` / `useVerifyOtp` (verify → the server fires the event) | `otp_requested` (C) / `otp_verified` (S) |
| After a successful verify | auth bootstrap — `posthog.identify(user_id)` + resume `pendingAction` (§1-4) | `identify` (not an event, a property merge) |
| Onboarding wizard finish | `useCompleteOnboarding` | `onboarding_completed` |
| `useSaveVendor` (toggle-on) | onSuccess with a created guard | `vendor_saved` / `vendor_unsaved` |
| `useVendorAction` | onSuccess, breakdown on `action_type` | `vendor_want_to_go` / `vendor_visited_clicked` |
| Review wizard (07 §6-3) | `review_started` on Step1 mount; `review_step_completed` on onNext; `review_submitted` on submit onSuccess | several events |
| `useVoteReview` | onSuccess with `switched_from` | `review_voted_helpful` / `_not_helpful` / `review_vote_removed` |
| `EventActionBar` (07 §4) | `useEventAction` onSuccess | `event_interested` / `event_going` / `event_went` |
| `useSaveCollection` | onSuccess | `collection_saved` / `collection_unsaved` |
| Add Vendor form (07 §6-4) | mount → `vendor_submission_started`; onSuccess → `vendor_submission_submitted` | — |
| Assistant prompt (07 §6-5) | submit onSuccess; clicking a suggestion → `chatbot_suggestion_clicked` | `chatbot_prompt_submitted` |
| Report sheet (02 §3-y) | onSuccess | `report_submitted` |
| Map (07 §7) | mount → `map_opened`; debounced pan → `map_moved`; a change to `useMapFilterStore`/URL sync → `map_filter_applied` | — |
| Page views (`*_viewed`) | mount-once `useEffect` on the page/route, with a ref guard (§8-2) | `vendor_viewed`, `collection_viewed`, `event_viewed` |

- **PostHog Provider** in `app/providers.tsx`: init with `autocapture:false`, `capture_pageview:false` (we have explicit `*_viewed`), reverse-proxy host, consent gate.
- **return-to-action:** because the real action is resumed after login (02 §2), the action event (e.g., `vendor_saved`) fires **after** a successful resume and identify; so it lands on the identified profile and is counted correctly in the funnel.

### 9-3. Backend (NestJS) — server-side events

- An **`AnalyticsModule`** with an `AnalyticsService.capture(distinctId, event, props)` service that wraps `posthog-node` (the same name registry from the shared `@jairo/analytics`).
- Where it fires: in **the same place where the delta/state changes**, **after committing the transaction** (not before) so that the event goes only for a definitely-finalized change:
  - moderation service (approve/reject a review, submission, report) → `review_approved`/`review_rejected`/`vendor_submission_approved`/`report_resolved`.
  - reputation service (writing the ledger) → `reputation_changed`.
  - badge job (BullMQ) → `badge_earned`.
  - auth service (verify OTP, create user) → `otp_verified`, `user_signed_up`, `profile_completed`.
- **idempotency:** because moderation/badge may run in an at-least-once job, capture uses a "has this delta/this badge already fired an event?" guard (or uses the unique key of the ledger/userBadge) so that the double-count of §8-2 does not occur.
- **user property sync:** after a change, the reputation/badge service calls `AnalyticsService.identify(user_id, {$set: {reputation_score, reputation_tier, badges_count, ...}})` so the §2 user properties stay fresh.
- **distinct_id:** always `user.id` (UUID). The server never sends anonymous.
- **batching & flush:** `posthog-node` sends async/batched; in a job/serverless context, make sure `await flush()` is called before the process ends so the event is not lost.

### 9-4. Recommended implementation order (aligned with the PRD §12 phases)

1. Infrastructure: `@jairo/analytics` registry + PostHog provider + consent gate + reverse proxy.
2. Identity: `identify`/`reset`/stitching (§1-4) — a prerequisite for the correctness of all funnels.
3. Acquisition/Activation events (auth + onboarding + first view) → Dashboard 1 and 2.
4. Discovery + Actions events → Dashboard 3.
5. Server-side events (moderation/reputation/badge) → Dashboard 4 and 5 + North Star.
6. Event QA (§10) before launch.

---

## 10. Governance & Event QA Checklist

- **Define before code:** no event should exist in the code that is not listed in §4 of this document. Adding an event = first a PR to this document.
- **Pre-launch QA checklist (with PostHog Live Events / Toolbar):**
  - [ ] Each §4 event fires exactly once on its corresponding action (not zero, not twice).
  - [ ] super properties (§3) are present on all client events.
  - [ ] No property contains PII (manual payload inspection — phone/otp/text/email/ip).
  - [ ] Stitching works: a Guest→login session → anon events were attached to user_id (Funnel 1 was counted as one person).
  - [ ] Server-side events come only after commit and once (idempotency).
  - [ ] Toggles fire the event on a transition, not on an idempotent no-op.
  - [ ] `is_internal=true` is set for team/QA and the dashboards filter it.
- **Versioning:** changing the meaning of an event = a new name (not changing the meaning of the old one), so that historical data does not break.
- **Ownership:** this document is maintained by the product team; any stack/enum change follows the canon (00).

---

## 11. Appendix — Mapping of PRD §10 names → this document's canonical

PRD §10 listed the initial set with short names; the table below maps them to this document's canonical names (the `object_action` pattern) so that references are not lost.

| Name in PRD §10 | Canonical name (this document) | Note |
|---|---|---|
| `signup_started` | `signup_started` | Unchanged |
| `otp_requested` | `otp_requested` | Unchanged |
| `otp_verified` | `otp_verified` | server-side |
| `signup_completed` | `user_signed_up` | Only `is_new=true` |
| `onboarding_interest_selected` | `onboarding_interest_selected` | Unchanged |
| `profile_completed` | `profile_completed` + `onboarding_completed` | Separating wizard-finish from reaching 100% |
| `map_interaction` | `map_opened` + `map_moved` | Separating opening from exploration |
| `search_performed` | `search_performed` | Unchanged |
| `filter_applied` | `map_filter_applied` | — |
| `vendor_click` + `vendor_view` | `vendor_viewed` | Merged into one (with the `surface` property) |
| `vendor_save` | `vendor_saved` (+ `vendor_unsaved`) | — |
| `want_to_go_set` | `vendor_want_to_go` | — |
| `visited_set` | `vendor_visited_clicked` | — |
| `review_submit` | `review_submitted` | — |
| `review_approved` | `review_approved` | server-side |
| `review_vote` | `review_voted_helpful` / `review_voted_not_helpful` | Separated by `review_vote_type` |
| `vendor_submission` | `vendor_submission_submitted` | — |
| `vendor_submission_approved` | `vendor_submission_approved` | server-side |
| `event_click` | `event_viewed` | — |
| `event_action_set` | `event_interested` / `event_going` / `event_went` | Separated by `event_user_action_type` |
| `collection_click` | `collection_viewed` | — |
| `collection_save` | `collection_saved` (+ `collection_unsaved`) | — |
| `chatbot_prompt_submit` | `chatbot_prompt_submitted` | — |
| `report_submitted` | `report_submitted` | Unchanged |
| `badge_earned` | `badge_earned` | server-side |
| `reputation_changed` | `reputation_changed` | server-side |

> New events added by this document (beyond PRD §10): `onboarding_completed`, `map_moved`, `review_started`, `review_step_completed`, `review_draft_saved`, `review_rejected`, `review_vote_removed`, `vendor_unsaved`, `collection_unsaved`, `event_action_removed`, `vendor_submission_started`, `vendor_submission_rejected`, `chatbot_suggestion_clicked`, `chatbot_coming_soon_seen`, `report_resolved`. All are needed to complete the funnels and to measure drop-off/throughput.
