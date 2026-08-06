# 02 — User Flows & UX Jairo (MVP)

> Purpose of this document: A complete operational definition of all user flows, the login-gating logic, the role permissions matrix, and the key state machines of the Jairo product — so that the Frontend / Backend / Admin / QA teams can implement and test without ambiguity. The canonical reference for all enums, statuses, entity names, and business rules is the `00-shared-conventions.md` file; any contradiction with it is an error in this file.

Version: `v1.0 (MVP)` — Scope: Tehran only — UI tone: polite casual/friendly (Section 7 canon).

**Notation conventions in this document:**
- `[G]` = available to Guest (not logged in) — `[R]` = requires a Registered User — `[A]` = Admin/Super-Admin.
- `🔒` = gated action; clicking it as a Guest opens the login modal (return-to-action).
- `→` forward flow, `⇄` back-and-forth, `⟳` return to previous state.

---

## 1. Roles & Permissions Matrix

Three canonical roles (Section 3, `user_role`): `user` | `admin` | `super_admin`. At the user-experience level, we also consider **Guest** (a user who is not logged in and has no session) as a "mode", not a `user_role` in the DB. So in practice we have three experience columns: **Guest** / **Registered User (`user`)** / **Admin (`admin`/`super_admin`)**.

> Note: The difference between `admin` and `super_admin` is only in two actions (creating an admin + manually setting reputation). In the table below, wherever this difference matters, it is marked with a footnote.

| Action | Guest | Registered (`user`) | Admin |
|---|:---:|:---:|:---:|
| View Home feed / Discovery | ✅ | ✅ | ✅ |
| View Vendor page (active) + menu | ✅ | ✅ | ✅ |
| View `approved` reviews | ✅ | ✅ | ✅ |
| View Collections (viewing) | ✅ | ✅ | ✅ |
| View Events | ✅ | ✅ | ✅ |
| Search / filter / map | ✅ | ✅ | ✅ |
| View others' public profile (badge/score/approved reviews) | ✅ | ✅ | ✅ |
| Chatbot Coming Soon page (viewing) | ✅ | ✅ | ✅ |
| **Submit Review** | 🔒 | ✅ | ✅ |
| **Vote on Review** (`helpful`/`not_helpful`) | 🔒 | ✅¹ | ✅¹ |
| **Save Vendor** (`saved_vendors`) | 🔒 | ✅ | ✅ |
| **می‌خوام برم (Want to go)** (`want_to_go`) | 🔒 | ✅ | ✅ |
| **رفتم (Been there)** (`visited`) | 🔒 | ✅ | ✅ |
| **Save Collection** (`saved_collections`) | 🔒 | ✅ | ✅ |
| Event action (`interested`/`going`/`went`) | 🔒 | ✅ | ✅ |
| **Add Vendor** (`vendor_submissions`) | 🔒 | ✅ | ✅ |
| **Submit chatbot prompt** (`chatbot_prompts`) | 🔒² | ✅ | ✅ |
| **Submit Report** (`reports`) | 🔒 | ✅ | ✅ |
| View **own full profile** (phone number, drafts, saved, actions, ledger summary) | ❌ | ✅ (self) | ✅ (self) |
| Participate in **ranking / Leaderboard** (having `reputation_score`/`rank`) | ❌ | ✅ | ✅ |
| **Moderation** of review/submission (approve/reject/flag) | ❌ | ❌ | ✅ |
| Manage **Tag** (CRUD, `tag_category` classification) | ❌ | ❌ | ✅ |
| Manage **Event** (create/edit/cancel) | ❌ | ❌ | ✅ |
| Manage **Collection** (curate, `collection_vendors` ordering) | ❌ | ❌ | ✅ |
| Manage **Report** (change `report_status`) | ❌ | ❌ | ✅ |
| Manage **User** (suspend/ban → `user_status`) | ❌ | ❌ | ✅ |
| Manage **Score / Reputation** (manual adjust in `reputation_ledger`) | ❌ | ❌ | ✅³ |
| Manage **Home content** (featured collections/events/vendors, section ordering) | ❌ | ❌ | ✅ |
| Create new Admin | ❌ | ❌ | ✅³ |
| View full `AdminAuditLog` / `ReputationLedger` | ❌ | ❌ | ✅ |

¹ Subject to the rules in Section 4 canon: not on one's own review, only on `approved`, one active vote, changeable.
² Submitting a chatbot prompt is **gated** for Guests (login required so it is recorded in `chatbot_prompts.user_id` and the training data is valid). Typing the text is free; submitting opens the login modal.
³ Only `super_admin`: manual reputation adjust + creating an admin. A regular admin does not see these two.

---

## 2. Login-Gating Logic (login-gating logic + Return-to-Action)

### General principle
Jairo is "discover first, then log in": a Guest must be able to **see** everything frictionlessly and get a taste of the product; login is only required when they want to **participate/interact** (write/state-changing). This is consistent with the canon golden principle.

### What is visible to a Guest? (Read = free)
Home, Discovery, the Vendor page + menu + approved reviews, Collections, Events, search/filter/map, others' public profile, the Chatbot Coming Soon page.

### Which interactions open the login modal? (Write / identity-bearing interaction = gated)
Submit Review, vote, Save Vendor, می‌خوام برم (Want to go), رفتم (Been there), Save Collection, Event action, Add Vendor, submit Report, submit chatbot prompt, and opening "My Profile".

### Return-to-Action Flow (shared for all 🔒 actions)

```
[Guest clicks on a 🔒 action]
        │
        ▼
[Save "intent" in temporary memory]
  pendingAction = { type, entityId, payloadSnapshot, scrollPos }
  (client state: Zustand; survives even after a redirect via sessionStorage)
        │
        ▼
[AuthModal opens — not a page redirect; an overlay on the same page]
  context-aware message:
   • for a vote:          «برای رأی دادن باید وارد شی 🙂» (You need to log in to vote 🙂)
   • for submitting an experience: «تجربه‌ت ارزشمنده! اول یه لاگین سریع.» (Your experience is valuable! First a quick login.)
   • for saving:          «ذخیره‌ش کن که گمش نکنی — فقط یه لاگین لازمه.» (Save it so you don't lose it — just a login is needed.)
        │
        ▼
[Auth + OTP flow] (Section 3-a) ── cancel ──▶ ⟳ close modal, return exactly to the same scrollPos, no state is lost
        │ success
        ▼
[Resume: automatically execute pendingAction]
  • simple actions (vote/save/want_to_go/visited/event/save_collection):
        execute directly and a confirmation toast. («رأیت ثبت شد ✅» / Your vote was recorded ✅)
  • form-based actions (review/add vendor/report/chatbot prompt):
        return to the same form with payloadSnapshot pre-filled, focus on the next field.
  • clear pendingAction
```

**Important return-to-action rules:**
- AuthModal opens on the **same route**; if the page requires a redirect (deep link), the parameter `?returnTo=<path>&action=<type>` is kept in the URL so that it returns after OTP.
- If the user closes the page in the middle of the OTP flow, `pendingAction` remains in `sessionStorage`; the next time they log in, if less than 10 minutes have passed, a toast «اون کاری که می‌خواستی انجام بدیم؟» (Should we do that thing you wanted?) is displayed (optional, non-blocking).
- If between the click and the login the entity's status has changed (e.g. the review left `approved` or the vendor became `archived`), the resume is cancelled with a gentle error message (edge case; Section 3).

---

## 3. End-to-End User Flows

For each flow: **Trigger / Steps (text diagram) / States / Empty State / Error State / Edge Cases / Login Gating**.

---

### 3-a) Auth + OTP + Onboarding

**Trigger:** Clicking "Login/Sign up" in the navbar, or any 🔒 action (via return-to-action).

**Steps:**

```
START
  │
  ▼
[Step 1 — mobile number]
  input: phone (۰۹xxxxxxxxx)  → client-side regex validation + Zod
  button: «ادامه» (Continue)
  │  POST /auth/otp/request  (Kavenegar; Redis TTL=120s, rate-limit)
  ▼
[Step 2 — OTP code]
  input: 6 digits (auto-focus, paste-friendly, auto-submit on the last digit)
  120s countdown timer + «ارسال مجدد» (Resend) (disabled until the timer ends)
  │  POST /auth/otp/verify  → issue JWT access (short) + refresh
  ▼
[Detect new or existing user]
  ├─ existing user (is_new=false) ───────────────▶ END_LOGGED_IN (resume pendingAction or go to Home)
  └─ new user (is_new=true) → create users record (user_status=active, role=user)
                                  │
                                  ▼
                          [ONBOARDING — multi-step, low friction, each step Skippable except the name]
```

**Onboarding (staging of interests + profile completion per canon Section 4):**

```
[OB-1 — basic identity]  «اسمت رو چی صدا کنیم؟» (What should we call you?)
   • display_name (required to continue — weight 20%)
   • age range (chips: زیر۱۸/۱۸-۲۴/۲۵-۳۴/۳۵-۴۴/۴۵+ = under 18 / 18-24 / 25-34 / 35-44 / 45+) — optional, weight 10%
   • city = Tehran (default and locked in MVP) — weight 10%
   [ادامه (Continue)] / [فعلاً نه ➜ رد شو (Not now ➜ skip)]   ── progress bar at the top of the page: «۴۰٪ کامل» (40% complete)
        │
        ▼
[OB-2 — general interests]  «به چی علاقه داری؟ (حداقل ۳ تا)» (What are you interested in? (at least 3))
   • chips from interests with interest_category=general (موسیقی/فیلم/ورزش/کتاب/بازی/تکنولوژی/هنر = music/movies/sports/books/games/technology/art)
   • selecting ≥3 items → the full interests weight (30%) is unlocked via the combination of OB-2..OB-3
        │
        ▼
[OB-3 — food taste + vibe]  «بریم سراغ غذا — چی دوست داری؟» (Let's get to food — what do you like?)
   • food chips (interest_category=food: برگر/پیتزا/کافه/قهوه/غذای ایرانی/بستنی/صبحانه = burger/pizza/cafe/coffee/Iranian food/ice cream/breakfast)
   • vibe chips (interest_category=vibe: دنج/شلوغ/لوکس/اقتصادی/دیت/فوتبال/مافیا = cozy/busy/luxury/budget/date/football/mafia)
   • food interests + vibe → weight 20%
   save in user_interests (UserInterest)
        │
        ▼
[OB-4 — optional/deeper]  «(اختیاری) شغلت یا محله‌ت؟» ((Optional) your job or neighborhood?)  — weight 10%
   • neighborhood chips (interest_category=neighborhood)
   [تمام شد، بزن بریم! (Done, let's go!)] / [رد شو (Skip)]
        │
        ▼
[Compute profile_completion %]
   if = 100% → grant the «تازه‌وارد» (newcomer) badge (slug=newcomer, condition_type=profile_completed=1)
   toast: «🎉 پروفایلت کامل شد و نشانِ «تازه‌وارد» گرفتی!» (🎉 Your profile is complete and you earned the "newcomer" badge!)
   (profile completion is not added directly to reputation — canon 4, anti-gaming)
        │
        ▼
END_LOGGED_IN → resume pendingAction (if any) or Home with a personalized welcome
```

**States:** `otp_requesting` / `otp_sent` / `otp_verifying` / `verified` / `onboarding_step_n` / `completed`.

**Empty State:** None (the flow is linear). If the user selects no interests and skips, the profile remains incomplete but login is allowed.

**Error States:**
| Error | UI message | Behavior |
|---|---|---|
| Invalid number | «این شماره درست به‌نظر نمی‌رسه 🤔» (This number doesn't look right 🤔) | Continue button disabled |
| Wrong OTP | «کد درست نیست، دوباره چک کن» (The code isn't right, check again) | shake the input, allow a retry (attempt cap from Redis) |
| Expired OTP | «کد منقضی شد — یه کد جدید بگیر» (The code expired — get a new code) | enable «ارسال مجدد» (Resend) |
| rate-limit (Kavenegar/Redis) | «یه‌کم زیاد تلاش کردی؛ چند دقیقه دیگه امتحان کن» (You've tried a bit too much; try again in a few minutes) | temporary lock + display a timer |
| Network outage | «اینترنتت قطع شده انگار» (Looks like your internet is down) | retry button, state is preserved |
| user `banned`/`suspended` | «حساب شما موقتاً غیرفعاله. پشتیبانی...» (Your account is temporarily disabled. Support...) | prevent token issuance (canon `user_status`) |

**Edge Cases:**
- Same number on multiple devices: separate refresh token per-device (future); MVP allows concurrent.
- A `deleted` user who returns with the same number: per policy, new account or recovery — decision deferred to `12-open-questions`.
- Closing the browser mid-onboarding: next time, because the user record was created, they enter directly and see a gentle banner «پروفایلت رو کامل کن» (Complete your profile) in Home/Profile (not forced).

**Login Gating:** This is the gate flow itself.

---

### 3-b) Discovery / Home Feed

**Trigger:** Entering the `/` domain or the "Home" tab.

**Steps:**

```
[Enter Home]
   │  GET /home  (sectioned; featured content is managed by Admin — see matrix section)
   ▼
[Render sections — order from Home content management]
   ├─ Hero / quick search («دنبال چی می‌گردی؟» / What are you looking for?)
   ├─ occasion-driven sections:
   │     «برای دیت کجا برم؟» (Where should I go for a date?) · «جای دیدن فوتبال» (A place to watch football) · «دورهمی» (Hangout) · «مافیا» (Mafia) · «صبحانه» (Breakfast)
   │     (each = a Collection or a tag query with occasion)
   ├─ «کالکشن‌های منتخب» (Featured collections)
   ├─ «ایونت‌های این هفته» (Events this week) (current events: status=active && end_time>=now)
   ├─ «تازه‌ترین تجربه‌ها» (Latest experiences) (latest reviews with status=approved)
   └─ «جاهای داغ این هفته» (Hot places this week) (active vendors with the most recent interaction)
   │
   ▼
[Personalization for a logged-in user]  (if [R])
   section order based on user_interests (food/vibe/neighborhood)
   banner «پروفایلت X% کامله» (Your profile is X% complete) if <100%
```

**States:** `loading` (section skeletons) / `loaded` / `partial` (some sections errored) / `error`.

**Empty State:** If there is no featured content (early product stage): show fallback «جاهای محبوب تهران» (Popular places in Tehran) + CTA «اولین تجربه‌ت رو ثبت کن» (Submit your first experience) (for [R]) or «عضو شو و شروع کن» (Sign up and get started) (for Guest).

**Error State:** Whole-page error → «الان نمی‌تونیم محتوا رو بیاریم؛ دوباره تلاش کن» (We can't load content right now; try again) + retry. A single-section error → that section is hidden, the rest are shown (graceful degradation).

**Edge Cases:**
- New user without interests: a general feed (not personalized).
- Events that expire exactly at load time: backend filters based on `now()`, not a client cache.

**Login Gating:** The whole feed is `[G]`. Each card has an action (save/want_to_go) that is 🔒.

---

### 3-c) Viewing a Vendor + the save / want_to_go / visited actions

**Trigger:** Clicking a vendor card (Home/Discovery/Collection/search/map) → `/vendors/<slug>`.

**Steps:**

```
[Vendor page]  GET /vendors/:slug   (only vendor_status=active for public; deleted_at IS NULL)
   │
   ├─ Hero image + name + vendor_type (restaurant/cafe/fast_food/juice_ice_cream)
   ├─ tags (VendorTag → Tag with tag_category) · working hours · address · map (Neshan)
   ├─ sticky action bar:
   │     [ذخیره (Save) 🔖 🔒]   [می‌خوام برم (Want to go) 🔒]   [رفتم (Been there) ✅ 🔒]   [گزارش (Report) ⚑ 🔒]
   ├─ menu  GET /vendors/:id/menu  (MenuItem)
   ├─ reviews section (only review_status=approved):
   │     sorting: most helpful / newest ·  filter based on review_experience_type
   │     on each review: vote helpful/not_helpful 🔒
   └─ prominent CTA: [ثبت تجربه‌ی من (Submit my experience) 🔒]
```

**Actions (all `[R]`, canon rules Section 4-clause 3):**

```
SAVE (saved_vendors):           toggle. unique(user_id, vendor_id). filled/empty icon. toast «ذخیره شد» (Saved).
می‌خوام برم (want_to_go):        UserVendorAction, unique(user_id,vendor_id,'want_to_go').
رفتم (visited):                 UserVendorAction, unique(user_id,vendor_id,'visited').
   ↳ canon UX rule: upon recording «رفتم» (Been there), the UI suggests removing «می‌خوام برم» (Want to go)
     (light modal: «رفتی پس؟ از لیست «می‌خوام برم» برش دارم؟» (So you went? Should I remove it from your "Want to go" list?) [آره (Yes)] [نه (No)])
   ↳ after recording visited → encouraging CTA «حالا تجربه‌ت رو ثبت کن!» (Now submit your experience!) (hook into the Review flow)
```

**States (per action):** `idle` / `pending` (optimistic UI) / `done` / `error` (rollback optimistic).

**Empty State:**
- No reviews: «هنوز کسی اینجا تجربه ثبت نکرده — اولین نفر باش!» (No one has submitted an experience here yet — be the first!) + CTA to submit an experience.
- No menu: «منو هنوز ثبت نشده» (The menu hasn't been added yet) (+ for [R] a link «اطلاعات این‌جا رو کامل کن؟» (Complete this place's info?) → Report/edit suggestion, future).

**Error State:** Save/action error → toast «نشد ثبت بشه، دوباره بزن» (Couldn't be recorded, tap again) + rollback the icon.

**Edge Cases:**
- Vendor `closed` (permanently shut): banner «این مکان تعطیل شده» (This place has closed) at the top of the page; actions disabled except Report.
- Vendor `inactive`/`archived` or `deleted_at` set: 404/Gone page (removed from public — canon 6).
- Fast double-click on save: idempotent (unique constraint + optimistic lock).
- Recording `visited` without a prior `want_to_go`: allowed (they are not mutually-exclusive — canon).

**Login Gating:** Viewing is `[G]`; all four actions + vote + submitting an experience are 🔒 with return-to-action (after login, executed directly / return to the form).

---

### 3-d) Review Submit — exactly 5 steps

**Trigger:** The "Submit experience" CTA on the Vendor page, or the hook after `visited`, or from the profile ("New experience"). Always `[R]` (Guest → return-to-action; after login it returns to Step 1 of the same vendor).

**5 steps (canon: experience type → ratings → ready-made tags → free text → moderation pending):**

```
┌─ STEP 1/5 — experience type (review_experience_type) ───────┐
│ single-select chips:                                        │
│ dine_in · order · date · gathering · football · mafia ·     │
│ work_meeting · breakfast · birthday · other                 │
│ (required) → [بعدی (Next)]                                  │
└─────────────────────────────────────────────────────────────┘
        ▼
┌─ STEP 2/5 — ratings (1 to 5, stars) ────────────────────────┐
│ overall*  (required)                                        │
│ food*     value*     atmosphere*     service*               │
│ decision: overall required; the other four recommended (can be empty).│
│ → [قبلی (Back)] [بعدی (Next)]                               │
└─────────────────────────────────────────────────────────────┘
        ▼
┌─ STEP 3/5 — ready-made tags (review_sentiment) ─────────────┐
│ multi-select chips from Tag with tag_category=review_sentiment │
│ («خوشمزه بود» (It was delicious), «گرون بود» (It was expensive), «دوباره می‌رم» (I'll go again), ...) │
│ → save in review_tags (ReviewTag).  optional → [بعدی (Next)] │
└─────────────────────────────────────────────────────────────┘
        ▼
┌─ STEP 4/5 — free text (optional) ───────────────────────────┐
│ textarea «هرچی دوست داری درباره‌ی تجربه‌ت بنویس...» (Write whatever you like about your experience...) │
│ character counter, guide placeholder, optional → [ثبت تجربه (Submit experience)] │
└─────────────────────────────────────────────────────────────┘
        ▼
┌─ STEP 5/5 — Moderation Pending ─────────────────────────────┐
│ POST /reviews  → review_status = pending  (canon 4-clause 1) │
│ confirmation page: «تجربه‌ت ثبت شد! 🙌 بعد از یه بررسی کوتاه  │
│  منتشر می‌شه.» (Your experience was submitted! 🙌 It'll be   │
│  published after a short review.)                           │
│ display the review card with the label «در انتظار تأیید» (Pending approval) │
│ (seen in the user's profile; not public until approved)     │
└─────────────────────────────────────────────────────────────┘
```

**Save Draft / cancel:**
- At each step there is a «ذخیره پیش‌نویس» (Save draft) button → the review with a local draft state (or backend draft; decision: MVP can keep the draft lightly client/server-side, since the canon `review_status` does not include `draft` → suggestion: draft only client-side until before submit, and recorded in `12-open-questions` if we want a server-side draft).
- "Cancel" → confirmation modal: «از ثبت تجربه منصرف شدی؟ پیش‌نویس ذخیره شه؟» (Are you giving up on submitting the experience? Should the draft be saved?) [ذخیره (Save)] [دور بنداز (Discard)] [ادامه می‌دم (Keep going)].

**States:** `step_1..5` / `validating` / `submitting` / `pending` (after submit) / `draft_saved` / `cancelled`.

**Empty State:** None (wizard). If the user has no reviews, in the profile «هنوز تجربه‌ای ثبت نکردی» (You haven't submitted any experience yet) + CTA.

**Error / Validation State:**
| Item | Message | Behavior |
|---|---|---|
| Experience type not selected (Step1) | «اول بگو چه‌جور تجربه‌ای بود» (First tell us what kind of experience it was) | block [بعدی (Next)] |
| overall empty (Step2) | «حداقل امتیاز کلی رو بده» (At least give the overall rating) | block progression |
| Text longer than the limit | «یه‌کم کوتاه‌ترش کن» (Make it a bit shorter) | counter turns red |
| Duplicate review for the same vendor | «قبلاً برای این‌جا تجربه ثبت کردی — ویرایشش کن؟» (You've already submitted an experience for this place — edit it?) | redirect to the existing review (decision: one active review per (user,vendor) is suggested) |
| Server error during submit | «ثبت نشد؛ نگران نباش، نوشته‌هات هست — دوباره بزن» (Not submitted; don't worry, your writing is saved — tap again) | full state preservation, retry |

**Edge Cases:**
- Vendor became `archived`/`closed` mid-flow → warning «این مکان دیگه فعال نیست» (This place is no longer active) before submit.
- User became `suspended` → submit rejected with the account message.
- Closing the browser → the client-side draft is recovered (if enabled).

**Login Gating:** The whole flow is `[R]`. A Guest entering from the CTA → AuthModal → return to Step 1 with the vendor preserved.

---

### 3-e) Voting on a Review

**Trigger:** Clicking 👍 (`helpful`) or 👎 (`not_helpful`) under an `approved` review. `[R]`.

**Canon rules (Section 4-clause 2) — all enforced:**
1. Login only (🔒 for Guest).
2. `review.user_id != voter.user_id` (cannot vote on one's own review — the buttons are hidden/disabled for the review owner with a tooltip «به تجربه‌ی خودت نمی‌تونی رأی بدی» (You can't vote on your own experience)).
3. One active vote per (review_id, user_id) — unique constraint.
4. The vote is changeable (toggle/switch).
5. Only on `approved`.

**Steps (vote state machine):**

```
[no_vote]
   │ click 👍
   ▼
[helpful] ──(click 👍 again = cancel)──▶ [no_vote]
   │ click 👎 (switch)
   ▼
[not_helpful] ──(click 👎 again = cancel)──▶ [no_vote]
   ⇄ switching between helpful/not_helpful is free

each change → POST/DELETE /reviews/:id/votes
         → update the review owner's reputation_ledger (delta):
              +3 for a received helpful, -1 for not_helpful (canon formula)
              changing/cancelling a vote records the reverse delta (event-driven)
```

**States:** `idle` / `optimistic_applied` / `confirmed` / `error_rolledback`. The helpful counter is updated optimistically.

**Empty State:** A review with no votes → counter 0, neutral buttons.

**Error State:** Network error → rollback the counter + toast «رأیت ثبت نشد، دوباره بزن» (Your vote wasn't recorded, tap again).

**Edge Cases:**
- Review owner: buttons disabled (not just a server error; the UI also prevents it).
- A vote on a review that simultaneously left `approved` (flag/reject/delete) → server 409/410, UI message «این تجربه دیگه در دسترس نیست» (This experience is no longer available) + refresh the section.
- Vote flood (spam): rate-limit in the backend.

**Login Gating:** 🔒 for Guest with return-to-action (after login, the vote is applied directly).

---

### 3-f) Add Vendor (VendorSubmission)

**Trigger:** «جایی رو می‌شناسی که نیست؟ اضافه‌ش کن» (Know a place that's missing? Add it) (Home/empty search results/user menu). `[R]`.

**Steps:**

```
[Add vendor form]  (react-hook-form + Zod)
   ├─ place name* · vendor_type* (restaurant/cafe/fast_food/juice_ice_cream)
   ├─ address* + selecting a point on the Neshan map (lat/lng)
   ├─ suggested tags (cuisine/vibe/feature)
   ├─ working hours (optional) · short description (optional) · photo (optional, ArvanCloud)
   │
   ▼
[Pre-submit: duplicate detection on client/server side]
   proximity search + name similarity → if a suspicious candidate: «شاید منظورت این‌جاست؟» (Maybe you mean this place?)
   [همینه، ببین (That's it, view it)] / [نه، ادامه می‌دم (No, I'll continue)]
   │
   ▼
POST /vendor-submissions → vendor_submission_status = pending (canon 4-clause 1)
   │
   ▼
[Confirmation page] «ممنون! 🙏 پیشنهادت رو بررسی می‌کنیم. اگه تأیید شه، امتیاز می‌گیری.» (Thanks! 🙏 We'll review your suggestion. If it's approved, you'll get points.)
```

**State machine (vendor_submission_status):**

```
                ┌───────────────────────────────────────────────┐
                ▼                                               │
[pending] ──approve──▶ [approved] ──(create Vendor, vendor_status=active)
   │  │                    └─▶ Reputation: +25 to the submitter (canon formula, approved_submissions_count)
   │  │                         + evaluate badge «discoverer» (3 → newcomer/discoverer)
   │  ├──reject──▶ [rejected]   (reason message to the user; no points)
   │  ├──mark duplicate──▶ [duplicate] (link to the existing vendor; no points)
   │  └──need info──▶ [needs_more_info] ──user completes it──▶ [pending] (⟳ return to the queue)
```

**User UI states:** In the profile, "My suggestions" with a status label per submission.

**Empty State:** «هنوز جایی پیشنهاد ندادی — اولین کشفت رو ثبت کن!» (You haven't suggested any place yet — record your first discovery!)

**Error / Validation:**
| Item | Message |
|---|---|
| Name/type/address empty | red field + «این‌ها لازمه» (These are required) |
| Map point not selected | «روی نقشه محل رو مشخص کن» (Mark the location on the map) |
| Definite duplicate (server) | returns `duplicate` with a direct link |
| Photo upload error | «عکس آپلود نشد؛ بدون عکس هم می‌تونی ثبت کنی» (The photo didn't upload; you can submit without a photo too) |

**Edge Cases:**
- Multiple similar submissions by one user → admin merge/duplicate.
- `needs_more_info`: the user sees a notification (future) / a banner in the profile, completes the form, and resends it to `pending`.
- Points only on `approved` (not pending/needs_more_info) — canon 4-clause 7.

**Login Gating:** `[R]`; Guest → return-to-action, return to the form with payloadSnapshot.

---

### 3-g) Events (interested / going / went, sharing, directions)

**Trigger:** An event card in Home/"Events" → `/events/<slug>`.

**Steps:**

```
[Event page]  GET /events/:slug
   ├─ title · event_type (football/mafia/music/discount/occasion/special_menu/tasting/gathering)
   ├─ host vendor (link) · start_time/end_time (Jalali) · description
   ├─ computed status (canon 4-clause 4):
   │     «جاری» (Ongoing) if status=active && end_time>=now  ·  «تمام‌شده» (Ended) if status=ended || end_time<now
   ├─ action bar:
   │     [علاقه‌مندم (Interested) interested 🔒]  [میرم (Going) going 🔒]  [رفتم (Went) went 🔒]
   │     [اشتراک‌گذاری (Share) ↗]  [مسیریابی (Directions) 🧭 (Neshan routing to the vendor's location)]
   └─ counter «X نفر میرن» (X people are going)
```

**Actions (`event_user_actions`, `event_user_action_type`):**

```
[none] ⇄ [interested] ⇄ [going] ──(after the event ends)──▶ [went]
  • each user has one active action per event (single-state UI logic; switching is free).
  • going/went affect the «event_goer» badge count (5 → canon).
  • «went» is usually suggested after end_time (CTA «رفتی؟ ثبت کن» / Did you go? Record it).
sharing: Web Share API / copy link (public slug) — [G] can also share.
directions: open Neshan with the vendor's coordinates — [G] free.
```

**States:** `upcoming/active` (actions enabled) / `ended` (actions limited except went, CTA «رفتی؟» / Did you go?) / `cancelled` (banner «این ایونت لغو شد» / This event was cancelled, actions disabled) / `draft`,`inactive` (hidden from public).

**Empty State:** Empty events list → «الان ایونت فعالی نداریم؛ بعداً سر بزن» (We have no active events right now; check back later) + a suggestion of a related collection.

**Error State:** Action recording error → rollback + toast.

**Edge Cases:**
- Recording `going` on an event that simultaneously became `cancelled`/`ended` → message «این ایونت دیگه فعال نیست» (This event is no longer active).
- Time zone: computed in UTC on the server, displayed in Jalali/local.

**Login Gating:** Viewing/sharing/directions are `[G]`; the three actions interested/going/went are 🔒.

---

### 3-h) Collections (view / save / share)

**Trigger:** A collection card (Home/"Collections") → `/collections/<slug>`.

**Steps:**

```
[Collection page]  GET /collections/:slug   (curated by Admin)
   ├─ title + description + cover
   ├─ ordered list of vendors (collection_vendors.sort_order); each card links to a Vendor
   ├─ action bar: [ذخیره‌ی کالکشن (Save collection) 🔖 🔒]  [اشتراک‌گذاری (Share) ↗]
   └─ from within each vendor card: save/want_to_go directly (🔒)
```

**Actions:**
- Save Collection (`saved_collections`) → `[R]`, toggle, unique(user_id, collection_id), toast «ذخیره شد» (Saved).
- Share → `[G]` free (Web Share / copy public link).

**States:** `loading` / `loaded` / `error`.

**Empty State:**
- Collection with no vendors (under construction): «این کالکشن داره تکمیل می‌شه — بعداً سر بزن» (This collection is being completed — check back later).
- "My saved collections" empty: «هنوز کالکشنی ذخیره نکردی» (You haven't saved any collection yet).

**Error State:** Save error → rollback + toast.

**Edge Cases:**
- An `archived`/`deleted` vendor inside the collection → removed from public display, the order of the rest is preserved.
- Collection with `deleted_at` set → 404/Gone.

**Login Gating:** Viewing/share are `[G]`; save is 🔒.

---

### 3-i) Chatbot Coming Soon (submit prompt → intent → suggestion)

**Trigger:** The "دستیار جایی‌رو (به‌زودی)" (Jairo Assistant (coming soon)) tab/button.

**Steps:**

```
[Chatbot page — Coming Soon]
   text: «دستیار هوشمندِ ما داره آماده می‌شه! تا اون‌موقع بگو دنبال چی می‌گردی،
         ما یادداشت می‌کنیم و همین الان بهترین کالکشن رو نشونت می‌دیم.»
         (Our smart assistant is getting ready! Until then, tell us what you're
          looking for, we'll note it down and show you the best collection right now.)
   [free-text input]  → [بفرست (Send)]
   │  (free typing [G]; submit 🔒 — so that user_id is recorded, canon matrix footnote²)
   ▼
[submit]  POST /chatbot/prompts
   ▼
[Simple rule-based intent detection — keyword match → chatbot_intent]
   example mapping (rule/keyword, canon enum):
     «دیت/دونفره/رمانتیک» (date/for two/romantic)      → find_date_spot
     «فوتبال/بازی/تماشا» (football/match/watching)       → find_football_spot
     «مافیا» (mafia)                    → find_mafia_spot
     «ارزون/اقتصادی/دانشجویی» (cheap/budget/student)   → find_cheap_spot
     «کافه/قهوه» (cafe/coffee)                → find_cafe
     «برگر» (burger)                     → find_burger
     «صبحانه» (breakfast)                  → find_breakfast
     «دورهمی/جمع/پارتی» (hangout/gathering/party)         → find_gathering
     known general            → general
     unknown                     → unknown
   ▼
[Save in chatbot_prompts]
   { user_id, prompt_text, detected_intent, suggested_collection_ids[], created_at }
   (canon 5: structured + ready for future embedding)
   ▼
[Smart Coming-Soon response]
   ├─ known intent → show «فعلاً این کالکشن‌ها به کارت میاد:» (For now, these collections might help you:) + related Collection cards
   │     + CTA «این‌ها رو ببین» (Check these out) (link to collection)
   └─ unknown → friendly message «گرفتم! این‌و یادداشت کردم. فعلاً یه نگاه به محبوب‌ها بنداز 👇» (Got it! I noted this down. For now, take a look at the popular ones 👇) + featured collections
   + banner «وقتی دستیار بیاد، اول به تو خبر می‌دیم» (When the assistant arrives, we'll let you know first)
```

**States:** `idle` / `typing` / `submitting` / `result_with_suggestion` / `result_unknown` / `error`.

**Empty State:** Empty input → button disabled + a few ready-made suggestion chips («جای دیت می‌خوام» (I want a date spot), «کافه‌ی دنج» (A cozy cafe), ...) that fill the input when clicked.

**Error State:** Submission error → «نشد ثبت بشه؛ ولی این کالکشن‌ها رو ببین» (Couldn't be recorded; but check out these collections) (the general suggestion is still shown, the experience doesn't break).

**Edge Cases:**
- A very short/meaningless prompt → `unknown` + fallback featured.
- Several prompts in a row → all are saved (training data; soft rate-limit for spam).
- A Guest who taps submit → return-to-action; after login, the prompt is recorded with the same text and the result is shown.

**Login Gating:** Viewing the page + typing are `[G]`; submit (recording in DB) is 🔒.

---

### 3-j) Reports

**Trigger:** The «گزارش (Report) ⚑» icon on a Vendor/Review/Event/Collection/Tag. `[R]`.

**Steps:**

```
[Open Report Sheet/Modal]
   ├─ entity pre-filled as context (report_entity_type: vendor/review/event/collection/tag)
   ├─ Step 1 — select reason (report_reason, filtered based on entity):
   │     vendor:     wrong_info · closed_place · wrong_address · wrong_tag
   │     review:     inappropriate_review
   │     event:      wrong_event
   │     collection/tag: inappropriate_content / wrong_tag
   ├─ Step 2 — optional description (textarea «چی اشتباهه؟» / What's wrong?)
   │
   ▼
POST /reports → report_status = open   (enters the admin queue)
   ▼
[Confirmation] «ممنون که گزارش دادی 🙏 بررسی می‌کنیم.» (Thanks for reporting 🙏 We'll review it.)
```

**State machine (report_status):**

```
[open] ──admin picks──▶ [in_progress] ──┬──▶ [resolved]   (if valid → +5 reputation to the reporter, canon valid_reports_count)
                                        └──▶ [dismissed]  (no effect; no points)
   (open can also go directly → dismissed if it's irrelevant)
```

**User UI states:** After submitting, a thank-you; tracking the status is not required in MVP (future: notification).

**Empty State:** None.

**Error / Validation:** Reason not selected → «دلیلش رو انتخاب کن» (Select the reason). Server error → retry with the text preserved.

**Edge Cases:**
- A duplicate report on the same entity by one user → the server can dedupe or count it (backend decision).
- A report on a vanished entity → a gentle message.
- Whether a report is "valid" is determined only by the admin on resolve (not automatically).

**Login Gating:** `[R]`; Guest → return-to-action with the entity and reason preserved.

---

### 3-k) Reputation / Badge Feedback Loop

**Where the user earns points (event-driven, ledger):**

| Event | delta (canon formula) | source_type in `reputation_ledger` |
|---|---|---|
| A review became `approved` | +10 | `review_approved` |
| Received a `helpful` vote | +3 | `vote_received` |
| Received a `not_helpful` vote | −1 | `vote_received` |
| A submission became `approved` | +25 | `submission_approved` |
| A "valid" report (validly resolved) | +5 | `report_valid` |
| Manual adjustment by super_admin | ± | `manual_adjust` |

Score display: `max(0, reputation_score)` — never shown as negative (canon).

**Where they see feedback (UX loop):**

```
[A scoring event occurs] (e.g. a review was approved by an admin)
        │  background job (BullMQ): record ledger → recompute score → evaluate badge
        ▼
[Feedback to the user]
   • Toast/banner on the next visit: «تجربه‌ت تأیید شد و +۱۰ امتیاز گرفتی! 🎉» (Your experience was approved and you got +10 points! 🎉)
   • score bar in the profile (reputation_score + rank)
   • if a new badge was activated → modal/toast «نشانِ X رو گرفتی!» (You earned the X badge!)
   • weekly Leaderboard (sum of the deltas of the last 7 days — canon)
        │
        ▼
[Motivation to participate more]  → the cycle is closed (canon: "reward participation")
```

**Feedback display points:**
- **My profile:** `reputation_score`, `rank`, earned badges (UserBadge) + locked badges with their condition («۳ ریویو دیگه تا «شکمو فعال»» / 3 more reviews until "active foodie").
- **After submitting a review/submission:** the message «وقتی تأیید شه امتیاز می‌گیری» (You'll get points when it's approved) (anticipation, not an immediate promise).
- **Upon receiving a helpful vote:** a light notification (future) / counter update in the profile.
- **Leaderboard:** the weekly ranking page; tooltip for the «تازه‌وارد» (newcomer) badge for those who have a complete profile.

**Badges (canon — activation condition):** `newcomer`(profile_completed=1) · `active_foodie`(approved_reviews=10) · `trusted_critic`(helpful_votes=50) · `burger_expert`(approved_reviews_with_tag:burger=5) · `cafe_hopper`(approved_reviews_on_type:cafe=10) · `discoverer`(approved_submissions=3) · `event_goer`(events_attended=5) · `tehran_guide`(reputation_score=1000).

**Login Gating:** Having points/participating in ranking is `[R]` (a Guest has no points). Viewing others' public profile is `[G]`.

---

## 4. Key State Machines (text diagram)

### 4-a) Review (`review_status`)

```
                 (user submits)
                     │
                     ▼
                 ┌────────┐
        ┌────────│ pending│────────┐
        │        └────────┘        │
  admin approve              admin reject
        │                          │
        ▼                          ▼
   ┌─────────┐                ┌─────────┐
   │ approved│                │ rejected│
   └─────────┘                └─────────┘
     │     ▲                       │
 admin flag│ admin un-flag         │ (end; reason given to the user)
     ▼     │                       │
   ┌─────────┐                     │
   │ flagged │─── reject/delete ───┤
   └─────────┘                     │
        │                          │
        └──────── delete ──────────┤
                                   ▼
                              ┌─────────┐
                              │ deleted │ (soft delete, deleted_at)
                              └─────────┘
Public only: approved. (pending/flagged only for the owner/admin; rejected/deleted invisible to public)
Each transition approve↔(reject/flag/delete) → effect on the review owner's reputation_ledger (event-driven).
```

### 4-b) VendorSubmission (`vendor_submission_status`)

```
                 (user submits)
                     │
                     ▼
                ┌─────────┐
   ┌────────────│ pending │────────────┐──────────────┐
   │            └─────────┘            │              │
 approve       needs_more_info       reject       duplicate
   │              │   ▲                │              │
   ▼              ▼   │ (user completes) ▼              ▼
┌──────────┐  ┌──────────────┐   ┌─────────┐   ┌──────────┐
│ approved │  │needs_more_info│──▶│ rejected│   │duplicate │
└──────────┘  └──────────────┘   └─────────┘   └──────────┘
   │  (create active Vendor + +25 reputation + badge discoverer eval)
   ▼
[Vendor active in public]
Points only in approved. needs_more_info after completion ⟳ to pending.
```

### 4-c) Report (`report_status`)

```
            (user submits)
                │
                ▼
           ┌──────┐
           │ open │───────────────┐
           └──────┘               │
              │ admin pick        │ (irrelevant) dismiss
              ▼                   │
        ┌─────────────┐           │
        │ in_progress │           │
        └─────────────┘           │
          │          │            │
       valid       invalid        │
          ▼          ▼            ▼
    ┌──────────┐  ┌───────────┐
    │ resolved │  │ dismissed │◀──┘
    └──────────┘  └───────────┘
     │ (+5 reputation to the reporter if valid — canon)
     ▼
   end
```

### 4-d) Event (`event_status` + canon timing logic 4-clause 4)

```
            (admin creates)
                 │
                 ▼
            ┌───────┐
            │ draft │── publish ──▶ ┌────────┐
            └───────┘               │ active │
                 ▲                  └────────┘
            (back to draft)          │   │   │
                                cancel│   │   └── end_time < now() ──┐
                                      ▼   │ admin end                ▼
                               ┌──────────┐│                   [computed "ended"]
                               │cancelled ││                          │
                               └──────────┘▼                          │
                                       ┌───────┐                      │
                                       │ ended │◀─────────────────────┘
                                       └───────┘
            inactive: hidden from public (admin draft/suspended).
            «جاری» (Ongoing) = status=active && end_time>=now()  ·  «تمام‌شده» (Ended) = status=ended || end_time<now()
```

---

## 5. Cross-Cutting Rules Summary

- **Optimistic UI** for all toggles (save/vote/actions) with rollback on error.
- **soft delete** (canon 6): anything with `deleted_at` is removed from public; in flows as 404/Gone or removal from a list.
- **moderation-first** (canon 4-clause 1): Review and VendorSubmission are not public until approved.
- **return-to-action** is the single rule for all 🔒 (Section 2).
- **Points only from approved sources** (canon 4-clause 7): no points are given on pending.
- **Tone** of all messages per canon Section 7: casual, positive, no insults to vendor/user; Persian numerals and Jalali dates in the UI.

> Decisions requiring approval (such as a server-side Review draft, the return policy for a `deleted` user, one-review-per-vendor) are recorded in `12-open-questions-decisions.md`.
