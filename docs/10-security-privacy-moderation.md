# 10 — Jairo Security, Privacy & Moderation

> Purpose of this document: a definitive, executable definition of "the security, privacy and moderation line" for the Jairo MVP — with concrete values (TTL, number of attempts, rates, SLA, retention) — so the backend/frontend/operations team can implement it without ambiguity, and so this file is the reference for every security decision referenced in `06` and `08`.

Version: `v1.0 (MVP)` — Date: 1405/04 (June 2026) — Scope: Tehran only.

> Canonical reference: all entity names, enums, statuses, roles, the reputation formula, the business rules (Section 4), and the security entities (`admin_audit_logs`, `reputation_ledger`, `otp_requests`, `refresh_tokens`) come from [`00-shared-conventions.md`](./00-shared-conventions.md). If you see any contradiction, that file takes precedence.
>
> Primary references for this document:
> - Module architecture, RBAC guards, backend interceptors, BullMQ jobs and endpoints: [`06-backend-architecture.md`](./06-backend-architecture.md)
> - Admin panel pages, the admin/super_admin matrix, moderation actions and side-effects: [`08-admin-panel.md`](./08-admin-panel.md)
> - Table schema (users, reviews, review_votes, reports, admin_audit_logs, ...): [`05-database-schema-erd.md`](./05-database-schema-erd.md)

Cross-cutting governing principles that are assumed in every section:

1. **Moderation first (canon Section 4 item 1):** every `Review` and every `VendorSubmission` requires admin approval before public display. This is the primary anti-spam line of defense in the MVP.
2. **Defense-in-depth:** every security control is enforced in the backend (not only the UI). The UI merely improves the experience; it is never a security boundary.
3. **The mobile number is private (canon Section 4 item 5):** it is never returned in a public API response.
4. **Soft delete, not hard delete (canon Section 4 item 6):** physical deletion is only a separate retention process.
5. **Least privilege:** every role has the minimum access it needs; every admin change is recorded in `admin_audit_logs`.

---

## 1. Privacy & PII

### 1.1 Data Classification

We define three sensitivity levels; each field falls into exactly one, and the system's behavior (display, logging, encryption, deletion) follows its level:

| Level | Definition | Examples | Behavior rule |
|---|---|---|---|
| **public** | Data that is intentionally displayed to everyone (even guests) | `display_name`, `username`, `avatar`, `bio`, `city`, `reputation_score`, `reputation_rank`, badges, the count of approved reviews, the text of an approved review | Free to use in API responses and SSR. Indexable by search engines. |
| **private** | The user's personal data that only the user themselves (and an authorized admin) can see | `phone_number`, `phone_verified_at`, `age_range`, `neighborhood`, `occupation`, `last_login_at`, the user's `pending`/`rejected`/`flagged` content, saved_vendors/saved_collections, actions | Only in responses to the authenticated user themselves (the `/me/*` path) or to an admin. Never in others' public responses. |
| **sensitive** | Data whose disclosure carries a serious security/identity risk | `phone_number` (unique identity), OTP code, JWT/refresh token, `password`-equivalents (we have none), `admin_audit_logs.ip_address`, `reputation_ledger` and the full audit | Highest protection: no logging, masking by default, full disclosure = an auditable event, dedicated rate-limit. `phone_number` is both private and sensitive. |

> Note on the data model: in `users` (canon/schema `05` Section 3.1) the name is stored as **a single `display_name` field** (not a separate `first_name`/`last_name`). What the problem statement calls "last_name" is, in our model, a subset of `display_name`; the policy is that the display name is public by the user's choice, but **the mobile number and personal fields are never** made public alongside it. Similarly, we do not store "exact age" at all; only `age_range` (data minimization, Section 8).

### 1.2 Explicit user PII table: public versus private

This table is the **definitive source** for the decision on building public DTOs (implemented in `06` as `PublicUserDto`):

| `users` field | Class | In others' public response? | Note |
|---|---|:---:|---|
| `id` (UUID v7) | public | ✅ | Identifier; UUID to prevent enumeration (canon Section 5). |
| `display_name` | public | ✅ | The user's chosen display name. |
| `username` | public | ✅ | For the profile URL. |
| `avatar` (media) | public | ✅ | Profile photo. |
| `bio` | public | ✅ | Short bio. |
| `city` | public | ✅ | City (MVP Tehran only). |
| interests (`user_interests`) | public | ✅ | Interests on the public profile. |
| `reputation_score` | public | ✅ | Display = `max(0, score)`. |
| `reputation_rank` | public | ✅ | Rank on the leaderboard. |
| badges (`user_badges`) | public | ✅ | Earned badges. |
| `approved_reviews_count` | public | ✅ | Count of approved reviews. |
| `phone_number` | **private/sensitive** | ❌ never | **The hard rule of Section 1.3.** |
| `phone_verified_at` | private | ❌ | `/me` only. |
| `age_range` (age range, not exact age) | **private** | ❌ | `/me` and admin only. |
| `neighborhood` | private | ❌ | Personal; `/me` and admin only. |
| `occupation` (job) | **private** | ❌ | `/me` and admin only. |
| `last_login_at` | private | ❌ | `/me` and admin only. |
| `role`, `status` | private | ❌ | Internal; not made public. |
| denormalized counters (`helpful_votes_received`, `valid_reports_count`, ...) | mixed | partial | `helpful_votes_received` may be public; `valid_reports_count` is private. |

> "name/display name" in the profile-completion score (canon Section 4) = the same `display_name`; it is public because the user chose it for display, but it is never returned correlated with `phone_number`.

### 1.3 The hard no-phone-leak rule (No-PII-Leak Rule)

- `phone_number` (and the other private fields) **never** appears in any public API response, SSR payload, sitemap, or analytics event.
- **Implementation (in `06`):** a `PublicUserDto` with an explicit field allowlist (not a blocklist). Serialization with `class-transformer` `@Expose()` only on permitted fields; every other field is `@Exclude` by default. No public endpoint should return the raw `User` entity.
- **Mandatory regression test:** an e2e test that, for every public endpoint that returns a user, scans the response body and fails if it sees the key `phone_number`/`phone`/the pattern `+98|09\d{9}` in the response.
- **In the admin panel (canon/`08` Section 0):** the number is displayed masked (`0912***4567`); full disclosure is only via the "show number" action, which is itself an auditable event (Section 6).
- **In admin search:** searching for a user by number is allowed (exact match/suffix) but the list result is still masked.

---

## 2. Authentication Security

Identity = **phone + OTP** (no password). Auth = **short-lived JWT access + Refresh token** (canon Section 5). SMS channel details: Kavenegar (canon Section 5).

### 2.1 OTP policy (definitive MVP values)

| Parameter | Value | Reason |
|---|---|---|
| Code length | **6 numeric digits** | A space of 10^6 combinations; balanced between brute-force and UX. |
| Generation | CSPRNG (`crypto.randomInt`), not `Math.random` | Unpredictable. |
| Code TTL | **120 seconds (2 minutes)** | Short window; after expiry the code is invalid. |
| Storage | Only the **hash** of the code (HMAC-SHA256 with a server secret) in Redis under the key `otp:{phone}` and `EXPIRE=120s` | The raw code is never stored/logged at-rest (Section 6). |
| Number of verification attempts | At most **5 attempts** per code | After 5 wrong attempts the code is invalidated and the user must request a new code. |
| Lockout after failed attempts | After **5 consecutive failed codes** (rejected verification attempts) for one phone → **30-minute lockout** for that phone | Prevents distributed brute-force. |
| Resend interval | At least **60 seconds** between two send requests for one phone | Prevents SMS-bombing (Section 10). |
| Code single-use | The code is immediately removed from Redis after a successful verification | Prevents replay. |
| Binding | The code is bound to the `phone` and (if present) the session `request_id` | Prevents using one phone's code for another phone. |

### 2.2 Precise OTP rate limiting

Implemented with Redis (sliding window / fixed-window counter; canon Section 5). **Both the phone and IP axes** are applied simultaneously (the strictest wins):

| Axis | Action | Limit |
|---|---|---|
| **per phone** | Send OTP (`/auth/otp/request`) | **1 per 60 seconds**, at most **5 per 1 hour**, at most **10 per 24 hours** |
| **per phone** | Verify OTP (`/auth/otp/verify`) | **5 attempts per code** + 30-minute lockout (Section 2.1) |
| **per IP** | Send OTP | At most **10 per 10 minutes**, **30 per 1 hour** (covering multiple phones from one IP) |
| **per IP** | Verify OTP | At most **30 per 10 minutes** |
| **global circuit-breaker** | All SMS sending | If the total send rate exceeds the daily SMS-budget threshold → alert + temporary throttle (cost/abuse protection) |

- Response when exceeding the limit: `429 Too Many Requests` with `Retry-After`.
- **No user-existence disclosure:** the `/auth/otp/request` response is identical whether the number is registered or not (preventing number enumeration).
- (Optional canon) the `otp_requests` table only if SMS-send auditing is needed; the MVP uses only Redis (canon Section 6, schema `05`).

### 2.3 JWT / Refresh token security

| Parameter | Value/policy |
|---|---|
| Signing algorithm | **RS256** (asymmetric) or at minimum HS256 with a strong secret; RS256 preferred for separating verify/sign |
| Access token TTL | **15 minutes** |
| Refresh token TTL | **30 days** (sliding; not extended on each use except via rotation) |
| Claims | `sub` (user id), `role`, `status`, `iat`, `exp`, `jti`; **no PII** (no phone, no name) |
| **Rotation** | Each use of a refresh → issue a new refresh + invalidate the previous one (one-time-use). Reuse of an invalidated refresh = a sign of theft → **revoke the entire token family** of that user and force re-login |
| **Revoke / store** | Refresh is kept **stateful**: a table `refresh_tokens (id, user_id, token_hash, expires_at, revoked_at, device, created_at)` (schema `05`, canon Section 6) or Redis. Only `token_hash` (SHA-256) is stored, not the token itself. |
| Revoke triggers | logout (revoke that same token), suspend/ban/soft-delete of a user (revoke all of the user's tokens — `08` Section 3.6), role change, theft detection |
| Access-token denylist | Because access is short-lived, a denylist is not needed; but after a ban, middleware checks the user's `status` on every request (or a short Redis cache) so a banned user is cut off immediately |
| Secure client-side storage | **The refresh token in a cookie with `HttpOnly`, `Secure`, `SameSite=Strict`** (not in `localStorage` — resistant to XSS). The access token is kept in JS memory, not localStorage. |
| CSRF for the refresh-cookie | Because the refresh is in a cookie, the refresh endpoint is protected with a CSRF token / double-submit (Section 9). |

### 2.4 Auxiliary auth policies
- **Account = phone:** registration and login are a single path (phone + OTP). The absence of a password means no password leak, but the security of the number and OTP is critical.
- **After 3 consecutive lockouts** for one phone within 24 hours → flag for manual review (abuse pattern, Section 5).
- step-up auth for sensitive admin actions (Section 3.4).

---

## 3. Authorization & RBAC

Three canon roles (Section 3): `user` | `admin` | `super_admin`. Full enforcement in the backend with a guard based on `role` from the JWT (guard details in [`06`](./06-backend-architecture.md)).

### 3.1 Role access matrix (high level)

| Capability category | user | admin | super_admin |
|---|:---:|:---:|:---:|
| Browse public content (vendor/collection/approved review/event) | ✅ | ✅ | ✅ |
| Submit review/submission/report/vote/action (requires login) | ✅ | ✅ | ✅ |
| Manage own data (`/me/*`, edit own review) | ✅ | ✅ | ✅ |
| Enter the admin panel (`admin.jairo.app`) | ❌ (`403` + audit) | ✅ | ✅ |
| Moderate review/submission, manage content, report, suspend | ❌ | ✅ | ✅ |
| Recalculate a user's score | ❌ | ✅ | ✅ |
| **ban / soft-delete a user, archive a vendor** | ❌ | ❌ (escalate) | ✅ |
| **manual adjustment of score** | ❌ | ❌ | ✅ |
| **create/manage/change role of admins** | ❌ | ❌ | ✅ |
| **view the full system Audit Log** | ❌ | ❌ (own log only) | ✅ |
| View the full mobile number (with audit) | ❌ | ✅ | ✅ |

> This matrix is exactly consistent with [`08`](./08-admin-panel.md) Section 1.4; the detail of the actions and side-effects is there.

### 3.2 Ownership checks (definitive)

These checks are mandatory at the backend service level (not only the UI):

| Rule | Enforcement |
|---|---|
| **Voting on one's own review is forbidden** (canon Section 4 item 2) | Before recording, the vote service checks `review.user_id != voter.user_id`; otherwise `403`. (A DB-level CHECK cannot be cross-table — schema `05` Section 3.9/8.) |
| **One active vote per (review, user)** | A unique constraint in the DB on `(review_id, user_id)` in `review_votes` (canon Section 4 item 2, schema `05`). Changing a vote = updating the same row (toggle). |
| **Voting only on an `approved` review** | The service checks the `reviews.status='approved'` status. |
| **Edit/delete only by the owner** | A review/submission/report can be edited/deleted only by `owner_id == current_user.id` (or an admin). |
| **Restriction on a user editing an approved review** | A user can edit their own review, but editing an `approved` review reverts it to `pending` (re-moderation) so the new content is reviewed before display. |
| **Access to `/me/*`** | Always only the authenticated user's data; no input `user_id` parameter is accepted for viewing others' private data. |

### 3.3 Protecting admin endpoints

- All admin routes are behind `RolesGuard` (≥ `admin`) and sensitive actions are behind a `super_admin` guard (Section 3.1).
- **Server-side enforcement, not the UI:** the frontend merely hides/disables unauthorized items (defense-in-depth); any direct attempt against the API without a sufficient role → `403` + recording in the audit.
- **Separate domain** `admin.jairo.app` (canon Section 5, `08` Section 0): stricter CSP and headers, CORS only for this origin, and the possibility of **IP allowlist / VPN-gating** for panel access (final decision in [`12`](./12-open-questions-decisions.md)).
- **Every admin write → a row in `admin_audit_logs`** via a backend interceptor (non-bypassable — `08` Section 1.3).

### 3.4 Step-up auth for sensitive admin actions
High-risk actions (`user.ban`, `user.soft_delete`, `reputation.manual_adjust`, `admin.create`, `admin.role_change`) require **re-confirmation**: either a fresh OTP to the admin's number, or two-step confirmation within the same session. The admin session is short-lived (idle timeout **30 minutes**).

---

## 4. Moderation Policy

The moderation engine is the product's primary line of defense (canon Section 4 item 1). The full actions and state transitions are in [`08`](./08-admin-panel.md) (Sections 5, 6, 10); here the **policy and criteria** are made definitive.

### 4.1 Review approve / reject criteria

A review is `pending` after submission and must be approved by an admin before display.

**Approve when:** it is relevant to the vendor, experience-based (not merely advertising/spam), free of insults/prohibited content (Section 4.3), without contact information/external links, and in understandable Persian.

**Reject when (with a mandatory `note` — `08` Section 6.5):**
- Prohibited content (Section 4.3) or an insult toward the vendor/user (contrary to the brand tone — canon Section 7).
- Advertising/spam/links/contact number/referral to another business.
- Irrelevant, meaningless, or obviously duplicated (copy-paste).
- A false/defamatory claim or deliberate misinformation.
- Leaking third-party PII (another person's name/number).

**Edit instead of reject:** if the review is valuable but a small part is problematic (a minor insult/spelling mistake), the admin edits it; **the full before/after in the audit** (`08` Section 6.5) — transparency about changing user content is mandatory.

### 4.2 Vendor-submission moderation criteria (`vendor_submissions`)

- **Approve** (→ create vendor + 25 points): a real place, in Tehran, sufficient information (name + type + a valid address/location), non-duplicate.
- **Duplicate**: the place already exists (detected by name/distance — `08` Section 5; system suggestion: distance < 100m + name similarity). No points are awarded.
- **Needs more info**: incomplete information (no address/location). It stays in the queue.
- **Reject** (with a mandatory `note`): fake, advertising, outside Tehran, or a rules violation.
- **Merge**: useful data is added to the existing vendor; merge points are **not awarded by default** unless the admin checks "this user was the discoverer" (preventing gaming — `08` Section 5.4).

### 4.3 Prohibited Content
Immediate reject/removal: insults, hate speech, sexual/violent content, threats, defamation, unauthorized advertising/spam, leaking others' PII, illegal content (gambling/drugs/...), identity impersonation, and anything contrary to the brand tone (canon Section 7: never insulting toward a vendor/user).

### 4.4 Proposed queue SLAs (MVP)

Processing order = FIFO (oldest first — `08` Section 12.3). Handling-time targets:

| Queue | SLA target (initial response) | Priority |
|---|---|---|
| `pending` reviews | At most **24 hours** | Medium (the user's experience of seeing their own review) |
| pending `vendor_submissions` | At most **48 hours** | Medium |
| `reports` with `inappropriate_*` | At most **12 hours** | **High** (potentially harmful content) |
| `reports` for other reasons (wrong_info/closed_place/...) | At most **48 hours** | Low |
| review/content `flagged` after a report | At most **12 hours** | **High** |

- An operational alert when any item exceeds its SLA (a red badge on the dashboard — `08` Section 2).
- **soft-lock** while an item is open by one admin so there is no collision (`08` Section 12.3).

### 4.5 Flagging suspicious content
An admin can set a review to `flagged` (removing it from public for further review — `08` Section 6.5). Flagged content does not immediately reclaim points until a final decision (re-approve or reject) is made; then reputation is corrected via recalculation if rejected.

### 4.6 End-to-end report cycle (definitive)

```
[user] submit report  (reports.status = open, is_valid = null)
        entity_type ∈ {vendor, review, event, collection, tag}
        reason ∈ {wrong_info, closed_place, wrong_address, wrong_tag,
                  inappropriate_review, wrong_event, inappropriate_content}
            │
            ▼
[system] inappropriate_* content → high priority in the queue (SLA 12h). If one
        target is reported beyond a threshold (e.g. ≥ 3 open reports on one entity) →
        suggest auto-flagging that content for immediate review (human, not automatic deletion).
            │
            ▼
[admin] Take  → status = in_progress  (audit)
            │
            ├─► Review: jump to the entity, apply correction
            │     • inappropriate review → flag/reject
            │     • closed vendor → status=closed
            │     • wrong address/tag → correct
            │
            ├─► Resolve (status=resolved, is_valid=true if it was valid)
            │     • +5 points to the reporter (once, ledger source_type=report_valid)
            │       (canon Section 4: valid_reports_count × 5)
            │     • audit (report.resolve)
            │
            └─► Dismiss (status=dismissed, is_valid=false)
                  • no points (preventing gaming via bogus reports)
                  • audit (report.dismiss)
```

- Awarding +5 only for a valid report and **once** per report (`08` Section 10.4, schema `05`: `reports.is_valid`).
- Reported content, during review, if it is inappropriate, is immediately set to `flagged` so it does not remain public.

---

## 5. Anti-spam / Anti-abuse (MVP level)

Principle: **the moderation gate is the primary line of defense**; anti-abuse complements it, **without complex algorithms** (consistent with the MVP scope). The combination = rate-limit + unique constraint + honeypot + the human moderation engine.

### 5.1 Rate limiting of user actions (definitive values)

Redis-based, per user (authenticated) and per IP. The strictest wins. Exceeding = `429` with `Retry-After`.

| Action | per user | per IP | Note |
|---|---|---|---|
| Submit a **review** | **5 per hour**, **20 per day** | 30 per hour | All go to the `pending` queue (moderation gate). |
| **vendor_submission** | **5 per day** | 20 per day | Prevents bulk submission. |
| **vote** on a review | **60 per hour** | 200 per hour | The unique constraint prevents duplicate voting (Section 5.2). |
| **report** | **10 per day** | 30 per day | Prevents report-bombing/abuse. |
| **action** (want_to_go/visited/saved/event action) | **100 per hour** | — | unique constraint per (user, vendor, action_type). |
| **chatbot prompt** | 20 per day (user); 10 per day per session (guest) | 50 per day | Storage only; low risk. |
| **file/photo upload** | 20 per day | — | + file validation (Section 9). |

### 5.2 Preventing duplicate votes
- **DB unique constraint** on `review_votes (review_id, user_id)` (canon Section 4 item 2, schema `05`). A second vote → update of the same row (toggle helpful↔not_helpful), not a new row.
- Voting on one's own review, and voting on a non-`approved` review, are rejected at the service level (Section 3.2).
- Every vote change updates the review owner's ledger (idempotent; schema `05` Section 3.9).

### 5.3 Preventing duplicate submissions / spam
- Duplicate detection in moderation (name + geographic distance < 100m — Section 4.2) before creating the vendor.
- (Optional) a soft unique on the normalized name+neighborhood to prevent identical back-to-back registrations.
- Because every submission is moderated before becoming public, spam is never published directly.

### 5.4 Honeypot and form throttling
- **Honeypot field:** a hidden field in the submission forms (review/submission/prompt) that is invisible to the user; if it is filled in = a bot → the request is silently rejected.
- **Time-trap:** if a form is submitted in < 2 seconds after loading = suspected bot → challenge/reject.
- **client throttle + server rate-limit:** client-side debounce + server limit (Section 5.1) — the real boundary is the server.
- (future/if needed) CAPTCHA only on high-risk points (OTP request after several attempts) — outside the base MVP, in [`12`](./12-open-questions-decisions.md).

### 5.5 Simple abuse-pattern detection (heuristic, not ML)
Simple signals that flag an item/user for manual review (without a malicious automatic action):
- A high volume of reviews/submissions in a short time from one user/IP.
- Several accounts from one IP in a short interval (a sign of fake accounts — Section 10).
- A coordinated voting pattern on one user's reviews (vote manipulation — visible on the review page for the admin, `08` Section 6.4).
- A high reject rate for one user's content → a suspend candidate.
- Several consecutive OTP lockouts for one phone (Section 2.4).

In the MVP these signals merely produce a **flag for human review**; the final decision is the admin's.

### 5.6 The moderation gate as the primary line of defense
No user-generated content (review/submission) becomes public without passing `pending → approved` by an admin (canon Section 4 item 1). This means that even if all the technical controls are bypassed, no spam is published without human approval. The MVP investment is in the **speed and quality of the moderation queue**, not in complex algorithmic filters.

---

## 6. Audit & Logging

### 6.1 `admin_audit_logs` (a security requirement)
Every admin write action → one row, via a backend interceptor (non-bypassable — `08` Section 1.3, schema `05` Section 3.24). Columns: `admin_id`, `action`, `entity_type`, `entity_id`, `before(jsonb)`, `after(jsonb)`, `note`, `ip_address(inet)`, `created_at`.

Actions that are definitely logged (a sample, not the full list):
- moderation: `review.approve/reject/edit/flag/delete`, `vendor_submission.approve/reject/duplicate/merge`.
- content: `vendor.create/update/activate/archive`, `tag.*`, `event.*`, `collection.*`.
- user: `user.suspend/reactivate/ban/soft_delete`, `user.phone_reveal` (revealing the number).
- reputation: `reputation.recalculate`, `reputation.manual_adjust` (with before/after).
- admin management: `admin.create/role_change/disable`, a `403` panel attempt by a `user`.

**The before/after rule:** for an update, a full snapshot of the changed fields in `before`/`after`; for a create, `before=null`. Each bulk item = a separate row (`08` Section 12.2). **append-only** (no update/delete on this table).

### 6.2 Application logs
- Structured logging (JSON) with `request_id`/`trace_id`, leveling (`error/warn/info`), and correlation for debugging.
- Logging security events: login/logout, `429`, `403`, OTP lockout, token revoke, stolen-refresh detection.
- Log retention per retention policy (Section 8).

### 6.3 No logging of PII / OTP (the hard rule)
- **Never** log: the OTP code (even a hash in the output log), the full JWT/refresh token, the full `phone_number` (masked if needed: `0912***4567`), the body of forms containing PII.
- In error tracking (Sentry and similar): automatic scrubbing of sensitive fields (`phone`, `otp`, `token`, `authorization`, `cookie`).
- In PostHog (canon Section 5): no PII in event properties; the user identifier = UUID, not phone.
- Requests containing the `Authorization`/`Cookie` header are redacted before logging.

---

## 7. Account Lifecycle

`user_status`: `active` | `suspended` | `banned` | `deleted` (canon Section 3). Transition details and access in [`08`](./08-admin-panel.md) Section 3.6; here, the data policy for each.

| Status | Effect on access | Effect on the user's content | Effect on reputation |
|---|---|---|---|
| **suspended** | No login/post; refresh token invalidated | Existing approved reviews **remain public** unless separately moderated | Unchanged |
| **banned** (super_admin only) | Permanent access cutoff; all tokens invalidated; profile removed from public | All approved reviews go to review/hidden (`flagged` or removed from public — final decision below); pending submissions → rejected | **Unchanged** for accountability; correction only via manual adjust + recalc (ledger) |
| **deleted** (soft, super_admin only) | Removed from all public views; `deleted_at` is set | Content anonymized/deleted per retention | Per the data policy |

### 7.1 The ban-on-reviews policy decision (definitive MVP)
On ban, the user's approved reviews are moved to **`flagged`** (not immediate deletion) so that if they contained valuable, neutral content, the admin can decide separately; the user's profile is immediately removed from public. Then reputation is reconciled via recalculate (`08` Section 3.6). (This open decision is recorded in [`12`](./12-open-questions-decisions.md).)

### 7.2 User soft delete and data policy
- soft delete = `users.deleted_at = now()`, `status='deleted'`. Filtered out of all public queries (canon Section 4 item 6; global Prisma middleware — schema `05` Section 6).
- **Anonymize:** `display_name` → «کاربر حذف‌شده» (deleted user), `username`/`bio`/`avatar`/`occupation`/`neighborhood`/`age_range` → null, `phone_number` → hash/tombstone (to prevent re-registration by an abusive user with the same number, but irrecoverable as PII).
- **Related data:** approved reviews can remain anonymized (community value) or be deleted — the decision depends on the user's request (Section 7.3). `reputation_ledger` and `admin_audit_logs` remain as the audit record (append-only).
- The `admin_id` FK in the audit is `ON DELETE RESTRICT` (schema `05`); so an admin is only soft-deleted, not hard.

### 7.3 Right to delete / download data (Data Subject Rights)
- **Right to download (export):** a user can request, from `/me`, an export of their own data (profile, reviews, actions, prompts) as JSON; produced via a job, delivered with a secure short-lived link.
- **Right to delete:** an account-deletion request → soft delete + anonymize (Section 7.2). A full hard delete after the retention window in a separate process.
- These requests are recorded in the audit.

---

## 8. Data Protection

### 8.1 Encryption
- **In-transit:** **TLS 1.2+** mandatory on all traffic (API, admin, object storage). HSTS enabled (Section 9). Automatic HTTP→HTTPS redirect.
- **At-rest:** disk encryption of the database and object storage (ArvanCloud — canon Section 5). Backups encrypted.
- **Sensitive data:** OTP only hashed in Redis; refresh token only hashed in DB/Redis (Section 2); phone in the DB as plaintext (for login/unique) but never in a public response and in a UQ column with restricted access.

### 8.2 Secrets management
- secrets (DB credentials, JWT signing key, Kavenegar API key, ArvanCloud S3 key, Redis) **only** in the environment/secret manager — **never** in code or git.
- Secret separation between Production and Staging; periodic rotation (at least annually, or immediately on a leak).
- The JWT signing key (in the case of RS256) with private/public separation; the private key only on the issuing service.
- `.env` in `.gitignore`; secret-leak scanning in CI (Section 9).

### 8.3 Data Minimization
- Only the necessary data is collected: **age range** (`age_range`) instead of an exact birth date; job/neighborhood optional; no mandatory email.
- JWT claims without PII (Section 2.3). Analytics events without PII (Section 6.3).

### 8.4 Retention and Backup
| Data | retention |
|---|---|
| OTP (Redis) | TTL 120 seconds |
| refresh token | until expiry (30 days) or revoke; then a cleanup job |
| application/security logs | **90 days** then delete/archive |
| `admin_audit_logs` / `reputation_ledger` | **long-term** (at least 2 years; append-only, a candidate for monthly partitioning — schema `05` Section 7) |
| soft-deleted account | immediate anonymize; hard delete after **30 days** |
| DB backup | **daily**, encrypted, retained **30 days**; periodic (quarterly) restore test |

---

## 9. Application security checklist (OWASP-style)

| Topic | MVP control |
|---|---|
| **Input validation** | Validate all inputs with **Zod (frontend) + class-validator/DTO (backend)** — a shared schema (canon Section 5). Allowlist, not blocklist. phone length/type/format (E.164). |
| **SQL Injection** | Queries only via **Prisma ORM** (parametrized); no raw SQL except parametrized `$queryRaw`. No string-concat in queries. |
| **XSS** | React's default escaping; **no use of `dangerouslySetInnerHTML`** for user content; sanitize review text on display; CSP (below). |
| **CSRF** | The main API is stateless with a Bearer token in the header (immune to CSRF). Only the refresh endpoint, which reads a cookie, is protected with a **double-submit CSRF token** / `SameSite=Strict` (Section 2.3). |
| **SSRF** | Upload from the client to ArvanCloud (presigned), not a server fetch from a user URL. Calling **Neshan** only to Neshan's allowlisted domain with the server key; no user-input URL is fetched directly. If a fetch-from-URL is ever needed → allowlist the domain + block internal/metadata IPs. |
| **Secure file upload** | Only allowed mime types (`image/jpeg,png,webp`); a size cap (e.g. **5MB**); magic-bytes validation (not just the extension); renaming the file (UUID key); serving from a separate domain/CDN with `Content-Disposition` and no script execution; strip EXIF metadata. |
| **CORS** | An explicit origin allowlist (`jairo.app`, `admin.jairo.app`); no wildcard `*` on authenticated endpoints; `credentials` only for allowed origins. |
| **Security headers** | `Strict-Transport-Security` (HSTS), `Content-Security-Policy` (default-src self; stricter on admin), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a restricted `Permissions-Policy`. (In NestJS with `helmet`.) |
| **Dependency scanning** | `npm audit` + Dependabot/Renovate in CI; block merge on a critical vuln; secret-leak scanning (gitleaks/trufflehog) in CI. |
| **Mass assignment** | A DTO with an input-field allowlist; `role`/`status`/`reputation_score` are never accepted from the user's body. |
| **Error handling** | A generic error message to the user; stack trace only in the server log; no disclosure of internal structure. |

---

## 10. Threat Model Summary

The most important threats to Jairo's community-driven product and the corresponding controls:

| Threat | Description | Controls |
|---|---|---|
| **Review / vote manipulation** (gaming reputation) | Creating fake reviews or coordinated voting to inflate score/rank | mandatory review moderation (4.1); unique vote constraint + prohibition on self-voting (3.2, 5.2); reputation only from approved sources (canon Section 4 item 7); displaying voters to detect a pattern (`08` 6.4); heuristic flag (5.5); manual adjust + recalc with the ledger (`08` 11). |
| **Fake accounts (Sybil)** | Mass account creation for spam/gaming | OTP per phone (unique phone, schema `05`); OTP rate-limit per phone/IP (2.2); SMS cost as a natural barrier; detecting multiple accounts per IP (5.5); the moderation gate (5.6). |
| **Scraping the community data** | Mass extraction of reviews/vendors (the product's proprietary asset) | rate-limit per IP on read endpoints; pagination; UUID (no enumeration, canon Section 5); no PII disclosure (Section 1); (if needed) lightweight bot detection and adaptive throttling. |
| **OTP / SMS-bombing** | Mass sending of OTPs to a victim or draining the SMS budget | precise rate-limit per phone (1/60s, 5/h, 10/day) and per IP, a global circuit-breaker, no user-existence disclosure (2.1, 2.2). |
| **Token theft / session hijack** | Stealing a refresh and gaining permanent access | rotation + reuse detection (revoke the family), refresh in an HttpOnly cookie, short-lived access, checking `status` after a ban (2.3). |
| **Privilege escalation / admin access** | An ordinary user reaching an admin endpoint, or an admin reaching a super_admin action | server-side RBAC guard (3.3), step-up auth (3.4), a separate domain + IP-gating, full audit (6.1). |
| **PII disclosure** | Leaking phone/personal data | allowlist DTO + regression test (1.3), masking in admin, no PII logging (6.3), TLS/at-rest (8). |
| **Malicious/insulting content** | Prohibited content in a review | the moderation gate + reject criteria (4.1, 4.3), report flow with high priority (4.6), sanitize/XSS (9). |

---

## 11. Incident Response and the go-live checklist

### 11.1 Incident Response (summary)
1. **Detect:** alerts (an abnormal `429`/`403` rate, an error spike, SMS failure, stolen-refresh detection, an SLA breach).
2. **Triage & Contain:** classify severity; take immediate containment action (revoke the token family, suspend/ban the attacker's account, rotate the leaked secret, enable emergency throttle/CAPTCHA, turn off the affected feature).
3. **Eradicate & Recover:** fix the root cause, patch, restore from backup if needed (Section 8.4).
4. **Notify:** notify affected users in the case of a PII leak, per requirements.
5. **Post-mortem:** blameless root-cause analysis, corrective action, updating this document.
- Response owner: CTO; the runbook and incident-announcement channel are defined.

### 11.2 Security go-live checklist
- [ ] TLS 1.2+ + HSTS on all domains; HTTP→HTTPS redirect.
- [ ] Security headers (helmet) + CSP enabled; stricter CSP on `admin.jairo.app`.
- [ ] Explicit CORS allowlist; no wildcard on authenticated.
- [ ] OTP: 6 digits, TTL 120s, hash-only, 5 attempts, 30m lockout, rate-limit per phone/IP.
- [ ] JWT access 15m + refresh 30d with rotation/revoke; refresh in an HttpOnly cookie.
- [ ] Server-side RBAC guard on all admin endpoints; super_admin for sensitive actions; step-up auth.
- [ ] `admin_audit_logs` via an interceptor on every write (non-bypassable); `ip_address` recorded.
- [ ] `PublicUserDto` allowlist + the phone no-leak regression test is green.
- [ ] rate-limit on all write actions (review/submission/vote/report/upload) enabled.
- [ ] unique constraint `review_votes(review_id,user_id)` and the other uniques in migration.
- [ ] honeypot + time-trap on the submission forms.
- [ ] File upload: type/size/magic-bytes/EXIF-strip/presigned/separate CDN.
- [ ] Neshan/SSRF: server key, domain allowlist, no fetch of a user URL.
- [ ] No logging of PII/OTP/token; scrubbing in Sentry; PostHog without PII.
- [ ] secrets only in the secret manager; gitleaks in CI; `npm audit`/Dependabot without a critical vuln.
- [ ] daily encrypted backup + restore test; retention configured.
- [ ] soft delete + anonymize implemented; data export/delete path.
- [ ] Separate Production/Staging environments with separate secrets and a visual indicator in the panel (`08` Section 1).
- [ ] A new admin defaults to `admin` (least privilege); promotion only by super_admin + audit.

---

> End of document 10. Open decisions (panel IP-gating, the exact ban-on-reviews policy, CAPTCHA) are listed in [`12-open-questions-decisions.md`](./12-open-questions-decisions.md). Implementation of the guards, the audit interceptor, the rate-limiter and the jobs in [`06-backend-architecture.md`](./06-backend-architecture.md); the operational use of moderation in [`08-admin-panel.md`](./08-admin-panel.md).
