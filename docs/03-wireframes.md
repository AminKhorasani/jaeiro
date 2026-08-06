# 03 — Jairo Text Wireframes (MVP)

> Purpose of this document: To provide a **complete and actionable text wireframe** for each of Jairo's 22 MVP pages, in a way that lets the design (UI) team turn it directly into a visual design, and lets the Frontend team implement the page structure, components, states, and responsive behavior without ambiguity. For every page: purpose, user actions, top-to-bottom structure (with a realistic ASCII layout), components, CTAs, logged-in/logged-out state, empty state, error state, and the mobile/desktop differences.

**Canonical and related references:**
- The definitive reference for all entities, enums, statuses, the reputation formula, badges, and tone: [`00-shared-conventions.md`](./00-shared-conventions.md). Every name/enum in this file comes exactly from there; any contradiction is a mistake in this file.
- The login gating logic, return-to-action, state machines, and the details of each flow: [`02-user-flows-ux.md`](./02-user-flows-ux.md).
- Visual tokens (color, typography, spacing), the exact names and variants of every component (Button, Card, Chip, Modal, Sheet, Toast, Skeleton, Rating, Avatar, Badge), and the RTL/responsive rules are defined in [`04-design-system.md`](./04-design-system.md); this document only refers to the logical names of the components.
- The route structure, shared layouts (AppShell/AdminShell), data fetching (SSR/CSR with TanStack Query), client state (Zustand), and the AuthModal/Optimistic-UI pattern are defined in [`07-frontend-architecture.md`](./07-frontend-architecture.md).

**Conventions used in this document:**
- `[G]` Guest (not logged in) · `[R]` Registered (`user`) · `[A]` Admin/Super-Admin (canon `user_role`).
- 🔒 = a gated action; a Guest clicking it opens the **AuthModal** with return-to-action (Flow 2 of doc 02).
- The ASCII boxes only illustrate layout (not the final design). Numbers and dates in the UI are **Persian/Jalali**; technical names are English.
- The tone of all copy: friendly, polite, and positive (canon section 7).

**Shared layouts (full detail in `07`):**
- **AppShell** (public/user pages): includes `TopNav` (desktop) and `BottomTabBar` (mobile) + a global `AuthModal` + the `ToastHost` area.
- **AdminShell** (admin pages): `AdminSidebar` + `AdminTopbar` + content area; no BottomTabBar.

**TopNav (desktop, all public/user pages):**
```
┌───────────────────────────────────────────────────────────────────────────┐
│ [Jairo logo]   Home  Map  Collections  Events  Leaderboard   [🔍 Search…]   │
│                                              [Assistant (coming soon)] [Login/Profile]│
└───────────────────────────────────────────────────────────────────────────┘
```
**BottomTabBar (mobile):** `[Home] [Map] [➕ Submit] [Events] [Profile/Login]` — the center tab (FAB) = shortcut to "Submit experience / add a place".

---

## 1) Home / Discovery Feed — `/`  ·  `[G]`/`[R]`

### Page purpose
The entry point and the "discovery" surface. In the first seconds it should convey the product's value (a community of experiences, not a directory), surface the primary paths (map / submit experience / add restaurant / assistant), and offer contextual discovery + trends + the leaderboard to create a loop of participation. SSR for SEO and fast TTFB.

### User actions on the page
- Quick search ("What are you looking for?").
- Jump to the map, start submitting an experience, add a restaurant, open the assistant (Coming Soon).
- Browse the sections: current events, featured collections, trends (4 tabs), leaderboard.
- save / «می‌خوام برم» (Want to go) directly from a vendor card (🔒), interested/going on an event card (🔒).
- (For `[R]`) See the "Your profile is X% complete" banner and a personalized feed.

### Top-to-bottom structure
```
┌─ TopNav / (mobile: compact header + BottomTabBar) ─────────────────────────┐
├─ HERO ─────────────────────────────────────────────────────────────────────┤
│  «بریم ببینیم کجا خوبه؟» (Let's see where's good?)  (large title + short, casual subtitle) │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ 🔍 [ What are you looking for? e.g. "a cozy cafe to work in"   ] Search │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│  CTAs (row):  [🗺 See map]  [✍️ Submit experience 🔒]  [➕ Add restaurant 🔒] │
│  ┌─ ChatbotTeaser (Coming Soon) ──────────────────────────────────────┐    │
│  │ 🤖 The Jairo assistant is coming — ask "where should I go?", we note it. │    │
│  │ [ Ask and see a related collection ➜ ] (link to page 14)          │    │
│  └────────────────────────────────────────────────────────────────────┘    │
├─ ProfileCompletionBanner ([R] and completion<100% only) ───────────────────┤
│  📊 «پروفایلت ۶۰٪ کامله — کاملش کن و نشانِ تازه‌وارد بگیر» (Your profile is 60% complete — finish it and earn the Newcomer badge) [Complete it] │
├─ SECTION: "Current events" (events: status=active && end_time>=now) ────────┤
│  Section title + [All ➜]   →  EventCard × n (horizontal scroll)             │
├─ SECTION: "Featured collections" (featured collections) ───────────────────┤
│  CollectionCard × n (horizontal scroll; cover+title+vendor count)           │
├─ SECTION: "Occasion sections" (occasion shortcuts) ────────────────────────┤
│  chip-cards: [Date] [Football] [Hangout] [Mafia] [Breakfast] [Budget] →map/filter │
├─ SECTION: "This week's trends" (TrendsTabs) ───────────────────────────────┤
│  Tabs: [ Most saved | Most new reviews | Most upvotes | Recently added ]    │
│  ─ Horizontal rail of VendorCard for the active tab (each card: hero/name/type/⭐avg/#review) │
├─ SECTION: "Latest experiences" (latest reviews with status=approved) ──────┤
│  Compact ReviewCard × n (vendor name + experience_type + ⭐ + text snippet)  │
├─ SECTION: "Active users" (Leaderboard mini) ───────────────────────────────┤
│  Top 5 rows: rank · Avatar · display_name · reputation_score · top badge    │
│  [See full leaderboard ➜] (link to page 12)                                 │
├─ Footer (About/Terms/Contact) ─────────────────────────────────────────────┤
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`HeroSearchBar`, `HeroCTAGroup`, `ChatbotTeaserCard`, `ProfileCompletionBanner`, `SectionHeader (title + "All" link)`, `HorizontalScroller/Carousel`, `VendorCard`, `CollectionCard`, `EventCard`, `ReviewCardCompact`, `TrendsTabs (Tabs + rail)`, `OccasionChipCard`, `LeaderboardMiniRow`, `Skeleton*` for each section, `Toast`.

### CTAs
Primary: "See map" (`[G]`), "Submit experience" (🔒), "Add restaurant" (🔒), "Ask the assistant" (`[G]` to view; submit is gated on page 14). Secondary: each section's "All", save / «می‌خوام برم» (Want to go) on a VendorCard (🔒), interested/going on an EventCard (🔒), "See full leaderboard".

### Logged-in / logged-out state
- **Guest:** A public (not personalized) feed; the profile-completion banner is not shown; instead, a soft "Sign up and get started" CTA can appear at the end of the hero. Every write action is 🔒 → AuthModal with return-to-action.
- **Registered:** Section order is personalized based on `user_interests` (food/vibe/neighborhood); the "Your profile is X% complete" banner appears if `<100%`; a personal welcome in the hero («سلام {display_name} 👋» — Hi {display_name} 👋).

### Empty state
If there is no featured content (the product's early days): the hero and search remain; instead of empty sections, a fallback of "Popular places in Tehran" (active vendors with the most engagement) + a bold CTA "Submit your first experience" (`[R]`) / "Sign up and get started" (`[G]`). Each section without data hides itself (no empty box).

### Error state
- Whole-page `/home` error: a central card "We can't load the content right now; try again" + [Retry].
- A single section's error (graceful degradation): that section shows a thin bar "This part isn't available right now [Retry]"; the rest of the page is intact.
- Card action error (save/event): rollback the icon + Toast "Couldn't save it, tap again".

### Mobile / desktop difference
- **Desktop:** Horizontal TopNav; sections in a multi-column grid (Trends up to 4–5 cards per row); the Leaderboard mini in a side column or a wide block; hover for a quick-action on a card.
- **Mobile:** Compact header + BottomTabBar; each section is a **horizontally scrollable rail** (one-and-a-half cards visible); the HeroCTAGroup breaks into two rows; TrendsTabs as horizontally scrollable tabs; the Leaderboard mini shows only 3 rows + a link.

---

## 2) Login / OTP — AuthModal (overlay) or `/auth`  ·  the gating flow

### Page purpose
Fast, low-friction sign-in/sign-up with phone + OTP (Kavenegar), fully preserving the prior context (return-to-action). Not a page redirect but an **overlay on the same route** (except a deep link with `?returnTo`).

### User actions on the page
- Enter the mobile number and receive the code.
- Enter the 6-digit OTP (paste-friendly, auto-submit on the last digit).
- Request "Resend" after the timer ends.
- Cancel and return exactly to the previous scrollPos (without losing state).

### Top-to-bottom structure (two-step Modal)
```
┌─ AuthModal (overlay, max width ~420px, centered; mobile: full-width BottomSheet) ─┐
│  [✕ Close]                                                                  │
│  ContextMessage (depends on pendingAction):                                 │
│   • vote:    «برای رأی دادن باید وارد شی 🙂» (To vote you need to log in 🙂)  │
│   • review:  «تجربه‌ت ارزشمنده! اول یه لاگین سریع.» (Your experience matters! First, a quick login.) │
│   • save:    «ذخیره‌ش کن که گمش نکنی — فقط یه لاگین لازمه.» (Save it so you don't lose it — just one login needed.) │
│   • default: «خوش اومدی به جایی‌رو 👋» (Welcome to Jairo 👋)                  │
│ ── STEP 1 (number) ──────────────────────────────────────────────────────── │
│  «شماره موبایلت رو وارد کن» (Enter your mobile number)                       │
│  ┌──────────────────────────────────────┐                                   │
│  │ ۰۹ [ _ _ _ _ _ _ _ _ _ ]            │  (regex 09xxxxxxxxx + Zod)         │
│  └──────────────────────────────────────┘                                   │
│  [Continue]  (disabled until valid)                                         │
│  Fine print: «با ورود، قوانین رو می‌پذیری.» (By logging in, you accept the terms.) (link) │
│ ── STEP 2 (code) — after POST /auth/otp/request ──────────────────────────── │
│  «کد ۶ رقمی برای ۰۹… فرستادیم» (We sent a 6-digit code to 09…)  [✎ Edit number] │
│  ┌─┐┌─┐┌─┐┌─┐┌─┐┌─┐   (OTPInput: 6 boxes, auto-focus, paste full code)      │
│  └─┘└─┘└─┘└─┘└─┘└─┘                                                          │
│  ⏱ ۰۲:۰۰ until resend   ·  [Resend] (disabled until the timer ends)         │
│  [Confirm and log in]  (auto-submit on the sixth digit)                      │
└─────────────────────────────────────────────────────────────────────────────┘
        │ success →  is_new=false → Resume pendingAction or go Home
        │            is_new=true  → go to Onboarding (page 3)
```

### Components
`AuthModal/BottomSheet`, `ContextMessage`, `PhoneInput`, `OTPInput`, `CountdownTimer`, `ResendButton`, `Button (primary)`, `InlineError`, `Spinner`.

### CTAs
"Continue" (request OTP), "Confirm and log in" (verify), "Resend", "Edit number", "Close/Cancel".

### Logged-in / logged-out state
This is the login flow itself. If the user is **already logged in**, this modal never opens; clicking the profile goes directly to page 4. Successful output: existing user → resume; new user → onboarding.

### Empty state
None (a linear flow). In Step 2, before typing, the OTP boxes are empty and the button is disabled.

### Error state (per the table of Flow 3-a in doc 02)
| Error | UI message | Behavior |
|---|---|---|
| Invalid number | «این شماره درست به‌نظر نمی‌رسه 🤔» (This number doesn't look right 🤔) | "Continue" disabled |
| Wrong OTP | «کد درست نیست، دوباره چک کن» (The code is incorrect, check it again) | shake the boxes, retry (cap from Redis) |
| Expired OTP | «کد منقضی شد — یه کد جدید بگیر» (The code expired — get a new one) | enable "Resend" |
| rate-limit | «یه‌کم زیاد تلاش کردی؛ چند دقیقه دیگه امتحان کن» (You've tried a bit too much; try again in a few minutes) | temporary lock + timer |
| Network down | «اینترنتت قطع شده انگار» (Looks like your internet is down) | [Retry], state preserved |
| `banned`/`suspended` | «حساب شما موقتاً غیرفعاله. پشتیبانی…» (Your account is temporarily disabled. Support…) | no token issued (canon `user_status`) |

### Mobile / desktop difference
- **Desktop:** A centered Modal with a backdrop; close with ✕, a click outside, or `Esc`.
- **Mobile:** A BottomSheet that slides up from the bottom, full-width; a numeric keypad for phone/OTP; swipe-down to close.

---

## 3) Onboarding Interests — `/onboarding`  ·  `[R]` (new user)

### Page purpose
Collect the minimal identity and interests with low friction to personalize the feed and bring the user to profile_completion=100% (the `newcomer` badge). Every step is skippable except display_name.

### User actions on the page
- Enter the display name, choose an age range (chips), confirm the city (Tehran, locked).
- Choose ≥3 general interests, food interests + vibe, and (optionally) neighborhood/occupation.
- Skip any step (except the name) and see the progress.

### Top-to-bottom structure (a 4-step wizard)
```
┌─ Onboarding (full-screen, no full TopNav; only logo + ProgressBar) ─────────┐
│  ▓▓▓▓▓░░░░░  «۴۰٪ کامل» (40% complete)            [Not now ➜ skip]          │
├─ STEP OB-1 «اسمت رو چی صدا کنیم؟» (What should we call you?) ────────────────┤
│  display_name* [ __________ ]  (weight 20%, required to continue)           │
│  Age range (chips): [<18][18-24][25-34][35-44][45+]  (weight 10%, optional) │
│  City: [ Tehran ▾ ]  (default and locked in MVP, weight 10%)                │
│  [Continue]                                                                 │
├─ STEP OB-2 «به چی علاقه داری؟ (حداقل ۳ تا)» (What are you into? (at least 3)) ┤
│  InterestChips (interest_category=general):                                 │
│  [Music][Film][Sports][Books][Games][Technology][Art]  (multi-select)       │
│  Counter: «۲ از ۳ انتخاب شد» (2 of 3 selected)     [Back] [Continue]        │
├─ STEP OB-3 «بریم سراغ غذا — چی دوست داری؟» (Let's talk food — what do you like?) ┤
│  food (interest_category=food): [Burger][Pizza][Cafe][Coffee][Persian food] │
│                                  [Ice cream][Breakfast]                     │
│  vibe (interest_category=vibe): [Cozy][Lively][Luxury][Budget][Date][Football][Mafia] │
│  (total weight 20%) → save to user_interests   [Back] [Continue]            │
├─ STEP OB-4 «(اختیاری) شغلت یا محله‌ت؟» ((Optional) your job or neighborhood?) ┤
│  neighborhood chips (interest_category=neighborhood) + job (optional)  weight 10% │
│  [Back] [Done, let's go!]                                                   │
├─ End ───────────────────────────────────────────────────────────────────────┤
│  Compute profile_completion. If =100% → award the «تازه‌وارد» (Newcomer) badge │
│  Toast: «🎉 پروفایلت کامل شد و نشانِ «تازه‌وارد» گرفتی!» (🎉 Your profile is complete and you earned the "Newcomer" badge!) │
│  → resume pendingAction or a personalized Home                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`OnboardingWizard`, `StepProgressBar`, `TextInput`, `ChipGroup (single/multi)`, `InterestChip`, `Select (city, locked)`, `SelectionCounter`, `Button (next/back/skip)`, `Toast`, `BadgeAwardToast`.

### CTAs
"Continue", "Back", "Skip" (every step except the required name), "Done, let's go!". If skipped all the way through, "I'll finish it later".

### Logged-in / logged-out state
Only `[R]` and only for a new user (is_new=true). A Guest never reaches here. If the user was already created but left onboarding unfinished, the next time they go straight in and see a gentle "Complete your profile" banner in Home/Profile (no forcing them back into the wizard).

### Empty state
None (linear). If the user selects no interest and skips, the profile remains incomplete but login is allowed; the progress shows the real percentage.

### Error state
- Empty name in OB-1: «یه اسم برای خودت بذار» (Pick a name for yourself) + block "Continue".
- Fewer than 3 interests in OB-2 (if trying to continue without skipping): a gentle hint «حداقل ۳ تا انتخاب کن یا رد شو» (Select at least 3 or skip).
- Save error: Toast «ذخیره نشد، دوباره بزن» (Didn't save, tap again) + preserve the selections.

### Mobile / desktop difference
- **Desktop:** The wizard in a wide central card; chips in a multi-column grid; navigation by click.
- **Mobile:** Full-screen; chips wrap across multiple lines; the next/back buttons stick to the bottom (sticky footer); progress sticks to the top.

---

## 4) User Profile — `/u/[username]` (public) and `/me` (self)  ·  `[G]` public / `[R]` self

### Page purpose
Display the user's community identity: reviews, badges, reputation and rank (the motivation engine), and personal lists (saved/want to go/visited/added). A clear distinction between **public** and **private** fields (the mobile number is never displayed/returned — canon 4-clause5, security section).

### User actions on the page
- See the stats, badges, and score (own and others').
- (Self) Edit the profile, see drafts and submissions, the saved/want-to-go/visited/added tabs, start a new experience.
- (Others) Vote on that user's approved reviews (🔒, not on one's own review).

### Public vs. private fields
| Field | public (everyone sees) | private (only the user themselves) |
|---|:---:|:---:|
| display_name, avatar | ✅ | ✅ |
| reputation_score (max(0,…)), rank | ✅ | ✅ |
| earned badges (UserBadge) | ✅ | ✅ |
| `approved` reviews + count | ✅ | ✅ |
| count of approved submissions, member-since | ✅ | ✅ |
| **mobile number** | ❌ (never in API) | ❌ not shown even to the user (only "Verified number ✓") |
| age range, city, neighborhood, job, interests | optional/summary | ✅ full |
| `pending`/`flagged`/`rejected` reviews / drafts | ❌ | ✅ (with a status label) |
| saved/want_to_go/visited/added | ❌ | ✅ |
| reputation_ledger summary | ❌ | ✅ summary |

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ ProfileHeader ────────────────────────────────────────────────────────────┤
│  [Avatar]  display_name                                  (self) [Edit profile] │
│           ⭐ reputation_score: ۱٬۲۴۰   ·   🏅 rank: #۳۲                       │
│           «شماره‌ی تأییدشده ✓» (Verified number ✓)  ·  member since Farvardin 1405 │
│  BadgeRow: [🆕 Newcomer][🍔 Burger expert][🔍 Discoverer] …  [All badges ➜]   │
│  (self) BadgeProgressHint: «۳ ریویو دیگه تا «شکمو فعال» 🎯» (3 more reviews until "Active foodie" 🎯) │
├─ StatsStrip ───────────────────────────────────────────────────────────────┤
│  [Reviews: 28] [Helpful votes: 91] [Places added: 5] [Events: 7]            │
├─ ProfileTabs ──────────────────────────────────────────────────────────────┤
│  public:  [ Reviews | Badges ]                                              │
│  self:    [ My reviews | Saved | Want to go | Visited | Added | Badges ]     │
├─ TabContent ───────────────────────────────────────────────────────────────┤
│  • "Reviews": ReviewCard (vendor + experience_type + ⭐ + text + votes)       │
│       (self) includes "Pending approval"/"Rejected"/"Draft" labels on draft/pending │
│  • "Saved": grid of VendorCard (saved_vendors) — closed cards with a "Closed" badge │
│  • "Want to go" / "Visited": grid of VendorCard (user_vendor_actions)       │
│  • "Added": list of submissions with status (pending/approved/needs_more_info…) │
│  • "Badges": grid of Badge (earned highlighted, locked with the condition)   │
├─ (self) FloatingCTA: [✍️ New experience] ──────────────────────────────────┤
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`ProfileHeader`, `Avatar`, `ReputationStat`, `RankStat`, `BadgeRow/BadgeGrid`, `BadgeProgressHint`, `StatsStrip`, `Tabs`, `ReviewCard`, `VendorCard`, `SubmissionStatusRow`, `Badge (earned/locked)`, `EditProfileSheet`, `EmptyState`, `Toast`.

### CTAs
- **Self:** "Edit profile", "New experience" (FloatingCTA → the 5-step flow), "Complete profile" (if <100%), on a `needs_more_info` submission: "Complete it".
- **Others:** Vote on reviews (🔒); report a review (🔒). The save/want-to-go buttons are not on another user's profile page (those live on the Vendor page).

### Logged-in / logged-out state
- **Guest on `/u/[username]`:** The public version (name, score, rank, badges, approved reviews). The personal tabs and drafts are not visible. Clicking "Vote" on a review → 🔒 AuthModal.
- **`/me`:** Only `[R]`; a Guest who opens `/me` → AuthModal, then return. The full version with the personal tabs.
- A review's owner cannot vote on their own review (the buttons are hidden/disabled with the canon tooltip).

### Empty state (per tab)
- Reviews empty: «هنوز تجربه‌ای ثبت نکردی» (You haven't submitted any experience yet) + [Submit your first experience] (self) / «این کاربر هنوز تجربه‌ای ثبت نکرده» (This user hasn't submitted an experience yet) (public).
- Saved empty: «هنوز جایی ذخیره نکردی — بریم کشف؟» (You haven't saved anywhere yet — shall we explore?) [See map].
- Want to go / Visited empty: a similar message + an explore CTA.
- Added empty: «هنوز جایی پیشنهاد ندادی — اولین کشفت رو ثبت کن!» (You haven't suggested a place yet — submit your first discovery!) [Add restaurant].
- Badges: a grid of locked badges with their conditions is always shown (it is never fully empty).

### Error state
- Profile load error: «نتونستیم پروفایل رو بیاریم» (We couldn't load the profile) + [Retry]. A `deleted`/`banned` user in public: 404/«این کاربر در دسترس نیست» (This user is not available).
- Edit save error: Toast + preserve the form values.

### Mobile / desktop difference
- **Desktop:** A two-column ProfileHeader (Avatar+stats on the right, badges on the left); horizontal Tabs; a 3–4 column card grid.
- **Mobile:** A vertically centered Header; a horizontally scrolling StatsStrip; scrollable Tabs; a single/two-column grid; the "New experience" FloatingCTA sticks to the bottom-right.

---

## 5) Vendor Page — `/vendors/[slug]`  ·  `[G]`/`[R]` (SSR for SEO)

### Page purpose
The most complete view of a place: all the info (hero, type, location, contact, hours, description, menu, tags, active events, collections, reviews, average rating) + identity-bearing actions (save/want to go/visited/directions/share/report) and the experience-submission hook. Only `vendor_status=active` and `deleted_at IS NULL` appear in public.

### User actions on the page
- Read the info, menu, and reviews (sort/filter by experience_type).
- Save / want to go / visited (🔒); directions and share (`[G]`); report an issue (🔒).
- Vote on reviews (🔒); start "Submit experience" (🔒).
- See this vendor's active events and the collections that include it.

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ HERO ─────────────────────────────────────────────────────────────────────┤
│  [ full-width hero_image ]                                                  │
│  Vendor name        VendorTypeBadge: «کافه» (Cafe)                          │
│  ⭐ 4.6 (average)  ·  128 experiences  ·  📍 Velenjak, Tehran               │
│  TagRow: [Coffee][Cozy][Good for work][Wi-Fi]  (VendorTag→Tag with tag_category) │
│  (if closed) ⚠️ banner «این مکان تعطیل شده» (This place has closed) (actions other than report disabled) │
├─ ActionBar (sticky; mobile: sticks to the bottom) ─────────────────────────┤
│  [🔖 Save 🔒]  [📌 Want to go 🔒]  [✅ Visited 🔒]  [🧭 Directions]  [↗ Share] [⚑ Report 🔒] │
├─ MAIN (desktop two-column) ────────────────────────────────────────────────┤
│ ┌─ Main column ─────────────────────────────┐ ┌─ Side column ────────────┐ │
│ │ AboutSection: vendor description           │ │ InfoCard:                │ │
│ │ MenuSection (MenuItem): name/price/desc    │ │  • full address          │ │
│ │   GET /vendors/:id/menu                    │ │  • contact (public-safe)*│ │
│ │ ActiveEventsSection (this vendor's events) │ │  • hours (daily)         │ │
│ │   EventCard × n  (status=active&&end>=now) │ │  • MiniMap (Neshan) with │ │
│ │ InCollectionsSection (collections incl. it)│ │    a pin on lat/lng      │ │
│ │   CollectionCard × n                       │ │    [Directions 🧭]       │ │
│ │ ReviewsSection:                            │ └──────────────────────────┘ │
│ │   Bar: sort [Most helpful|Newest]          │                              │
│ │        filter by experience_type (chips)   │                              │
│ │   ReviewCard × n (approved only):          │                              │
│ │     Avatar+name · ⭐ ratings · experience  │                              │
│ │     · text · sentiment tags · [👍 helpful 🔒][👎 not_helpful 🔒][⚑ 🔒]│ │
│ │   [Load more]                              │                              │
│ └────────────────────────────────────────────┘                              │
├─ StickyCTA: [ ✍️ Submit my experience 🔒 ] ────────────────────────────────┤
└─────────────────────────────────────────────────────────────────────────────┘
```
\* Contact shows only public-safe info (FR-12); no private/internal number is exposed.

### Components
`VendorHero`, `VendorTypeBadge`, `RatingSummary (avg + count)`, `TagRow`, `ClosedBanner`, `VendorActionBar (sticky)`, `AboutSection`, `MenuSection/MenuItemRow`, `ActiveEventsSection + EventCard`, `InCollectionsSection + CollectionCard`, `ReviewsSection`, `ReviewSortFilterBar`, `ExperienceTypeChips`, `ReviewCard + VoteButtons`, `InfoCard`, `HoursList`, `MiniMap (Neshan)`, `ReportSheet`, `Toast`, `LoadMore`.

### CTAs
Primary: "Submit my experience" (🔒, sticky). Action bar: save/want to go/visited (🔒), directions + share (`[G]`), report (🔒). On a review: helpful/not_helpful + report (🔒). Inline: "See this place on the map" (directions).

### Logged-in / logged-out state
- **Guest:** The whole page + menu + approved reviews are visible; directions/share are free. Every write action (save/want to go/visited/report/vote/submit experience) is 🔒 → AuthModal, and after login it resumes (a simple action runs directly; submit experience → return to Step 1 of the same vendor).
- **Registered:** The save/want-to-go/visited icons show the current state (toggle, optimistic). On marking "Visited", a lightweight canon modal: «رفتی پس؟ از لیست «می‌خوام برم» برش دارم؟ [آره][نه]» (So you went? Should I remove it from your "Want to go" list? [Yes][No]) and then the CTA «حالا تجربه‌ت رو ثبت کن!» (Now submit your experience!). A review's owner cannot vote on their own review.

### Empty state
- No reviews: «هنوز کسی اینجا تجربه ثبت نکرده — اولین نفر باش!» (Nobody has submitted an experience here yet — be the first!) + [Submit experience 🔒].
- No menu: «منو هنوز ثبت نشده» (The menu hasn't been added yet) (+ for `[R]` a link «اطلاعات این‌جا رو کامل کن؟» (Complete this place's info?) → report/suggest an edit).
- No active event / no collection: that section is hidden.

### Error state
- Vendor `inactive`/`archived`, `deleted_at` set, or invalid slug: a 404/Gone page.
- Vendor `closed`: a "Closed" banner, actions other than report disabled.
- Save/action error: Toast «نشد ثبت بشه، دوباره بزن» (Couldn't save it, tap again) + rollback the icon. A vote on a review that simultaneously left approved: 409/410 + «این تجربه دیگه در دسترس نیست» (This experience is no longer available) + refresh the section.
- Menu/review load error (partial): that section shows «در دسترس نیست [تلاش مجدد]» (Not available [Retry]), the rest intact.

### Mobile / desktop difference
- **Desktop:** A two-column layout (content + sticky side InfoCard); ActionBar under the hero (sticky while scrolling); MiniMap in the InfoCard.
- **Mobile:** Single-column; the InfoCard as stacked blocks; the **ActionBar sticks to the bottom of the screen** (bottom action bar) with the 3 main actions + a "…" menu for directions/share/report; the MiniMap can be opened full-screen; the StickyCTA "Submit experience" is at the bottom next to or inside the action bar.

---

## 6) Map Page — `/map`  ·  `[G]`/`[R]`

### Page purpose
Geographic discovery: a Neshan map with pins for active vendors in the viewport (PostGIS bbox + clustering at low zooms), combined (AND) filters, and a vendor card on the map with quick actions.

### User actions on the page
- Pan/zoom the map; click a pin/cluster; see the vendor card.
- Apply filters: vendor_type, neighborhood, tag (cuisine/vibe/feature), active event; and occasion shortcuts (burger/pizza/football/mafia/date/budget).
- Directions / save / visited / want to go from the card (🔒 for write actions).
- Switch map ↔ list view.

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ FilterBar (horizontal, sticky under nav) ─────────────────────────────────┤
│  [Type ▾ restaurant/cafe/fast_food/juice_ice_cream] [Neighborhood ▾] [Tag ▾]│
│  [☑ Active events only]   |  Quick chips: [Burger][Pizza][Football][Mafia][Date][Budget] │
│  «۲۴ نتیجه» (24 results)   [Clear filters]      (desktop) [Map|List] toggle  │
├─ BODY (desktop: map + side list panel) ────────────────────────────────────┤
│ ┌─ MAP (Neshan/Leaflet) ───────────────────────┐ ┌─ ResultsList (side) ───┐ │
│ │                                               │ │ VendorListItem × n     │ │
│ │   ◉(cluster 12)      ◉                        │ │  (sync with pin: hover/│ │
│ │        📍 ──┐                                  │ │   click → highlight pin)│ │
│ │            │ VendorMapCard (popup):           │ │ ...                    │ │
│ │            │  [thumb] name · type · ⭐avg·#rev │ │                        │ │
│ │            │  [🧭 Route][🔖 Save 🔒]          │ │                        │ │
│ │            │  [✅ Visited 🔒][📌 Want to go 🔒]│ │                        │ │
│ │            │  [See page ➜]                    │ │                        │ │
│ │  [＋][－] zoom    [⊙ My location]              │ │                        │ │
│ └───────────────────────────────────────────────┘ └────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`MapCanvas (Neshan+Leaflet)`, `VendorPin`, `ClusterMarker`, `VendorMapCard (popup)`, `MapFilterBar`, `FilterDropdown (type/neighborhood/tag)`, `ActiveEventToggle`, `OccasionQuickChips`, `ResultCount`, `ResultsList + VendorListItem`, `MapListToggle`, `ZoomControls`, `MyLocationButton`, `Skeleton (list)`, `Toast`.

### CTAs
On the map card: directions (`[G]`), save/visited/want to go (🔒), "See page". On the filter bar: apply/clear filter, map/list toggle, "Active events only", quick chips. "My location".

### Logged-in / logged-out state
- **Guest:** Browsing, filtering, the map, the card, and directions are free; save/visited/want to go on the card is 🔒 → AuthModal, and after login the action runs directly on that same vendor and returns to the same map position (scrollPos/viewport preserved).
- **Registered:** The save/want-to-go/visited state icon on the card is filled/empty (optimistic).

### Empty state
- No vendor in the viewport: on the map «این اطراف چیزی پیدا نکردیم — یه‌کم بزرگ‌تر کن یا فیلترو کم کن» (We found nothing around here — zoom out a bit or reduce the filters) + [Clear filters].
- A filter with no result: «با این فیلترها چیزی نبود» (Nothing matched these filters) + [Clear filters] + the CTA «جایی می‌شناسی که نیست؟ اضافه‌ش کن 🔒» (Know a place that's missing? Add it 🔒) (a hook to add a vendor).

### Error state
- Map load error (Neshan unavailable): fall back to the **list view** + a banner «نقشه الان لود نشد؛ فعلاً لیست رو ببین [تلاش مجدد]» (The map didn't load right now; see the list for now [Retry]) (graceful degradation, canon R-4).
- Marker query error: «نتونستیم جاها رو بیاریم» (We couldn't load the places) + [Retry].
- User location permission denied: «دسترسی به موقعیت نداریم؛ خودت روی نقشه بگرد» (We don't have location access; browse the map yourself) (non-blocking).

### Mobile / desktop difference
- **Desktop:** The map + a simultaneous side list (split view); hover on a pin = a card preview; hover on a listItem = highlight the pin.
- **Mobile:** Full-width map; the list as a **draggable BottomSheet** (drag-up to see the list, drag-down for the full map); clicking a pin → VendorMapCard as a card at the bottom of the screen; FilterBar → a "Filters" button that opens the filter Sheet (with an active-filter counter); the map/list toggle as a floating button.

---

## 7) Review Submit Flow — `/vendors/[slug]/review` (a 5-step wizard)  ·  `[R]`

### Page purpose
Submit a structured contextual experience in exactly 5 steps (canon/flows 3-d): experience type → ratings → ready-made tags → free text → moderation pending. Low friction, maximizing optional fields except the required ones.

### User actions on the page
- Choose the experience type (single-select, required).
- Give an overall rating (required) + food/value/atmosphere/service (recommended).
- Choose ready-made tags (review_sentiment, multi-select, optional).
- Write free text (optional), submit, and see the pending screen.
- Save a draft / cancel at any step.

### Top-to-bottom structure (the wizard)
```
┌─ Mini-header: [✕ Cancel]  Vendor name  ▓▓░░░ «مرحله ۲ از ۵» (Step 2 of 5)  [Save draft] ──┐
├─ STEP 1/5 — experience type (review_experience_type) ───────────────────────┤
│  «چه‌جور تجربه‌ای بود؟» (What kind of experience was it?) (single-select, required) │
│  [dine_in][order][date][gathering][football][mafia]                         │
│  [work_meeting][breakfast][birthday][other]                                 │
│  [Next]                                                                     │
├─ STEP 2/5 — ratings (1 to 5 stars) ────────────────────────────────────────┤
│  overall* ★★★★☆  (required)                                                 │
│  food ★★★★★   value ★★★☆☆   atmosphere ★★★★☆   service ★★★★☆ (recommended)  │
│  [Back] [Next]                                                              │
├─ STEP 3/5 — ready-made tags (review_sentiment, multi-select, optional) ─────┤
│  [خوشمزه بود][گرون بود][دوباره می‌رم][شلوغ بود][سرویس خوب]… ([Tasty][Pricey][I'll go again][Crowded][Good service]…) → review_tags │
│  [Back] [Next]                                                              │
├─ STEP 4/5 — free text (optional) ──────────────────────────────────────────┤
│  ┌────────────────────────────────────────────┐                            │
│  │ Write whatever you like about your experience… │  Character counter      │
│  └────────────────────────────────────────────┘                            │
│  [Back] [Submit experience]                                                 │
├─ STEP 5/5 — Moderation Pending (after POST /reviews → status=pending) ──────┤
│  ✅ «تجربه‌ت ثبت شد! 🙌 بعد از یه بررسی کوتاه منتشر می‌شه.» (Your experience is submitted! 🙌 It'll be published after a quick review.) │
│  Preview ReviewCard with a "Pending approval" label                         │
│  «وقتی تأیید شه +۱۰ امتیاز می‌گیری.» (When it's approved you'll get +10 points.) │
│  [Back to the vendor page]   [Experience another place]                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`ReviewWizard`, `StepProgressBar`, `ExperienceTypeChips (single)`, `StarRating (per criterion)`, `SentimentTagChips (multi)`, `Textarea + CharCounter`, `Button (next/back/submit)`, `SaveDraftButton`, `CancelConfirmModal`, `PendingConfirmation`, `ReviewCardPreview`, `Toast`.

### CTAs
"Next"/"Back", "Submit experience" (submit on Step 4), "Save draft", "Cancel", and on Step 5: "Back to the vendor" / "Experience another place".

### Logged-in / logged-out state
The entire flow is `[R]`. A Guest who enters from the "Submit experience" CTA → AuthModal, and after login returns directly to **Step 1 of the same vendor** (return-to-action with the preserved vendorId).

### Empty state
None (a linear wizard). If the user just moves forward without selecting anything, only the required fields block them.

### Error / Validation state (per table 3-d of doc 02)
| Case | Message | Behavior |
|---|---|---|
| Experience type not selected (S1) | «اول بگو چه‌جور تجربه‌ای بود» (First, tell us what kind of experience it was) | block "Next" |
| overall empty (S2) | «حداقل امتیاز کلی رو بده» (At least give the overall rating) | block advancing |
| Text longer than the limit (S4) | «یه‌کم کوتاه‌ترش کن» (Shorten it a bit) | counter turns red |
| Duplicate review for the same vendor | «قبلاً برای این‌جا تجربه ثبت کردی — ویرایشش کن؟» (You already submitted an experience for here — edit it?) | redirect to the existing review |
| Server error during submit | «ثبت نشد؛ نگران نباش، نوشته‌هات هست — دوباره بزن» (Didn't submit; don't worry, your text is kept — tap again) | preserve the full state + retry |
| Vendor archived/closed mid-flow | «این مکان دیگه فعال نیست» (This place is no longer active) | warning before submit |
| Suspended user | account message | submit rejected |

**Save Draft / Cancel:** A client-side draft until submit (canon: `review_status` does not include `draft`; a server-side draft is in `12-open-questions`). "Cancel" → a modal «از ثبت منصرف شدی؟ پیش‌نویس ذخیره شه؟ [ذخیره][دور بنداز][ادامه می‌دم]» (Giving up on submitting? Should the draft be saved? [Save][Discard][Keep going]).

### Mobile / desktop difference
- **Desktop:** The wizard in a centered central card; chip/star in one row; navigation by button.
- **Mobile:** Full-screen; chips wrap; a large StarRating for touch; the next/back buttons stick to the bottom; progress sticks to the top; for Step 4, the keyboard keeps the counter visible.

---

## 8) Event List — `/events`  ·  `[G]`/`[R]`

### Page purpose
Browse all events, separated into current/ended and filtered by event_type, to discover contextual programs (football/mafia/music/discount/…).

### User actions on the page
- Browse and filter events (event_type, current/ended).
- Open event details; interested/going directly from the card (🔒); share (`[G]`).

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ Header: «ایونت‌های جایی‌رو» (Jairo events) ─────────────────────────────────┤
├─ FilterRow ────────────────────────────────────────────────────────────────┤
│  [All|Current|Ended]  ·  type chips: [football][mafia][music][discount]     │
│                                       [occasion][special_menu][tasting][gathering] │
├─ SECTION "Current" (status=active && end_time>=now) ───────────────────────┤
│  EventCard grid:                                                            │
│   [cover] title · type badge · host vendor · 📅 Jalali date/time           │
│           «X نفر میرن» (X people going)   [Interested 🔒][Going 🔒][↗]      │
├─ SECTION "Ended" (status=ended || end_time<now) ───────────────────────────┤
│  EventCard (grayed/dimmed, "Ended" label)                                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`EventFilterRow`, `EventTypeChips`, `EventStatusTabs (all/current/ended)`, `EventCard`, `EventStatusBadge`, `AttendCountBadge`, `EventActionButtons (interested/going + share)`, `EmptyState`, `Skeleton`, `Toast`.

### CTAs
On the card: "Interested" (interested 🔒), "Going" (going 🔒), share (`[G]`), "See details". On the filter: select type/status.

### Logged-in / logged-out state
- **Guest:** Browsing and sharing are free; interested/going on the card is 🔒 → AuthModal, and after login the action applies directly.
- **Registered:** The interested/going state shows on the card (one active action per event, free to switch).

### Empty state
- No current event: «الان ایونت فعالی نداریم؛ بعداً سر بزن» (We don't have an active event right now; check back later) + a related collection suggestion (CollectionCard).
- A filter with no result: «با این فیلتر چیزی نبود» (Nothing matched this filter) + [Clear filter].

### Error state
List load error: «نتونستیم ایونت‌ها رو بیاریم» (We couldn't load the events) + [Retry]. Card action error: rollback + Toast.

### Mobile / desktop difference
- **Desktop:** A 2–3 column grid; filters in one row.
- **Mobile:** Single-column cards; a horizontally scrolling FilterRow; the "Ended" section is collapsible to focus on the current ones.

---

## 9) Event Detail — `/events/[slug]`  ·  `[G]`/`[R]`

### Page purpose
The full details of an event, the computed time status (canon 4-clause4), the interested/going/went actions, share and directions, and a clear connection to the host vendor.

### User actions on the page
- Read the details and see the status (current/ended/cancelled).
- Set interested/going/went (🔒); share and directions (`[G]`); go to the host vendor's page.

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ HERO ─────────────────────────────────────────────────────────────────────┤
│  [ cover ]  Event title     EventTypeBadge: «فوتبال» (Football)            │
│  StatusBadge: «جاری» (Current) / «تمام‌شده» (Ended) / (cancelled→ banner «این ایونت لغو شد» (This event was cancelled)) │
│  📅 Start: … Jalali   to   End: … Jalali     ·   «۴۲ نفر میرن» (42 people going) │
├─ ActionBar (sticky) ───────────────────────────────────────────────────────┤
│  [Interested 🔒]  [Going 🔒]  [Went 🔒]   [↗ Share]   [🧭 Directions]       │
├─ MAIN ─────────────────────────────────────────────────────────────────────┤
│  DescriptionSection: the full event description text                        │
│  HostVendorCard: [thumb] vendor name · type · ⭐avg · 📍neighborhood  [See page ➜] │
│  MiniMap (Neshan) with a pin on the vendor location  [Directions 🧭]        │
├─ (ended) CTA «رفتی؟ ثبت کن» (Did you go? Mark it) → set went ───────────────┤
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`EventHero`, `EventTypeBadge`, `EventStatusBadge/CancelBanner`, `DateTimeRange (Jalali)`, `AttendCount`, `EventActionBar (interested/going/went)`, `ShareButton`, `RouteButton (Neshan)`, `DescriptionSection`, `HostVendorCard`, `MiniMap`, `Toast`.

### CTAs
interested/going/went (🔒); share + directions (`[G]`); "See the vendor's page". For an ended event: the hook «رفتی؟ ثبت کن» (Did you go? Mark it) (went).

### Logged-in / logged-out state
- **Guest:** Viewing/sharing/directions are free; the three actions are 🔒 → AuthModal, resume after login.
- **Registered:** The current action state shows (none⇄interested⇄going→went); going/went affect the `event_goer` badge counter.

### Empty state
None (a single page). The HostVendor always exists (a required FK).

### Error state
- Invalid slug / `draft`/`inactive`/`deleted`: 404/Gone.
- `cancelled`: a banner «این ایونت لغو شد» (This event was cancelled), actions disabled.
- Setting going on an event that simultaneously became cancelled/ended: «این ایونت دیگه فعال نیست» (This event is no longer active) + refresh the state.
- Action error: rollback + Toast.

### Mobile / desktop difference
- **Desktop:** A wide hero; HostVendorCard + MiniMap in a side column; ActionBar under the hero.
- **Mobile:** Single-column; the ActionBar sticks to the bottom; the MiniMap can be opened full-screen; HostVendorCard as a full block.

---

## 10) Collection List — `/collections`  ·  `[G]`/`[R]`

### Page purpose
Browse curated collections (created by an admin) as a theme-driven discovery path ("Cozy places to work in", "The best burgers in Tehran").

### User actions on the page
- Browse collections; open details; save a collection from the card (🔒); share (`[G]`).

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ Header: «کالکشن‌های جایی‌رو» (Jairo collections) ───────────────────────────┤
├─ Grid ─────────────────────────────────────────────────────────────────────┤
│  CollectionCard:                                                            │
│   [ cover ]                                                                 │
│   Collection title                                                          │
│   Short description · «۱۲ جا» (12 places)        [🔖 Save 🔒]  [↗]          │
│  …                                                                          │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`CollectionCard`, `SaveCollectionButton`, `ShareButton`, `Grid`, `EmptyState`, `Skeleton`, `Toast`.

### CTAs
"Save" (saved_collections 🔒), share (`[G]`), "See collection".

### Logged-in / logged-out state
- **Guest:** Browsing/sharing are free; saving is 🔒.
- **Registered:** The save icon shows the toggle state.

### Empty state
No published collection: «هنوز کالکشنی نداریم — به‌زودی!» (We don't have a collection yet — coming soon!) + a CTA to explore from the map.

### Error state
Load error: «نتونستیم کالکشن‌ها رو بیاریم» (We couldn't load the collections) + [Retry]. Save error: rollback + Toast.

### Mobile / desktop difference
- **Desktop:** A 3-column grid.
- **Mobile:** Single/two-column; larger cards with a prominent cover.

---

## 11) Collection Detail — `/collections/[slug]`  ·  `[G]`/`[R]`

### Page purpose
Display the **ordered** list of a collection's vendors (collection_vendors.sort_order), with the ability to save the whole collection and share, plus direct actions on each vendor.

### User actions on the page
- Browse the vendors in their curated order; open each vendor's page.
- Save the collection (🔒); share (`[G]`); save / «می‌خوام برم» (Want to go) directly on each vendor card (🔒).

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ HERO ─────────────────────────────────────────────────────────────────────┤
│  [ cover ]  Collection title                                                │
│  Description · «۱۲ جا» (12 places)        [🔖 Save collection 🔒]   [↗ Share] │
├─ VendorList (in sort_order) ───────────────────────────────────────────────┤
│  ① VendorListItem: [thumb] name · type · ⭐avg·#rev · 📍neighborhood        │
│       [🔖 Save 🔒][📌 Want to go 🔒][See ➜]                                 │
│  ② …                                                                        │
│  ③ …                                                                        │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`CollectionHero`, `SaveCollectionButton`, `ShareButton`, `VendorListItem (with order number)`, `VendorQuickActions (save/want_to_go)`, `EmptyState`, `Skeleton`, `Toast`.

### CTAs
"Save collection" (🔒), share (`[G]`), on each vendor: save/want to go (🔒) + "See".

### Logged-in / logged-out state
- **Guest:** Browsing/sharing are free; saving the collection and the vendor actions are 🔒.
- **Registered:** The toggle state icons.

### Empty state
- A collection without vendors (under construction): «این کالکشن داره تکمیل می‌شه — بعداً سر بزن» (This collection is being completed — check back later).

### Error state
- Invalid slug/`deleted`: 404/Gone.
- An `archived`/`deleted` vendor inside the collection is removed from display, the order of the rest preserved.
- Save error: rollback + Toast.

### Mobile / desktop difference
- **Desktop:** A wide hero + a two-column or wide single-column list; the order number next to each item.
- **Mobile:** A compact hero + a single-column list; the "Save collection" button sticks (when scrolling long).

---

## 12) Leaderboard — `/leaderboard`  ·  `[G]`/`[R]`

### Page purpose
Display the ranking of active users (the participation-motivation engine): a **weekly** leaderboard (the sum of ledger deltas over the last 7 days) and an overall ranking by `reputation_score`/`rank`. The user's own position is highlighted.

### User actions on the page
- See the weekly/overall top users; see one's own position; open others' profiles; (for encouragement) the "How do I earn points?" link.

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ Header: «کاربران فعال جایی‌رو» (Jairo's active users) ───────────────────────┤
│  Tabs: [ This week | All time ]                                            │
├─ TopThree (Podium) ────────────────────────────────────────────────────────┤
│        🥈#۲              🥇#۱              🥉#۳                              │
│      Avatar/name       Avatar/name       Avatar/name                       │
│      score             score             score                            │
├─ LeaderboardList ──────────────────────────────────────────────────────────┤
│  #۴  [Avatar] display_name   top badge   score/Δweek                       │
│  #۵  …                                                                      │
│  …                                                                          │
├─ MyRankRow (sticky bottom, [R] only) ──────────────────────────────────────┤
│  «جایگاه تو: #۳۲ · امتیاز ۱٬۲۴۰» (Your rank: #32 · score 1,240)   [How do I climb? ➜] │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`LeaderboardTabs (weekly/all-time)`, `PodiumTopThree`, `LeaderboardRow (rank, Avatar, name, badge, score/delta)`, `MyRankSticky`, `Avatar`, `Badge`, `EmptyState`, `Skeleton`, `HowToEarnLink`.

### CTAs
Switch the weekly/all-time tab; click a row → the user's profile; "How do I climb?" (a guide to earning points / a hook to submitting an experience); (Guest) "Sign up and join the ranking".

### Logged-in / logged-out state
- **Guest:** The whole leaderboard is visible; the "Your rank" row is not shown; instead, a bar «عضو شو تا وارد رتبه‌بندی شی» (Sign up to join the ranking) (canon: scoring/participating in the ranking is `[R]`).
- **Registered:** The own-rank row (MyRankSticky) is highlighted; if the user is in the top 100, their row is also highlighted in the list.

### Empty state
- The first days without enough data: «هنوز رتبه‌بندی شکل نگرفته — اولین تجربه‌ها رو ثبت کنید!» (The ranking hasn't formed yet — submit the first experiences!) + a submit-experience CTA.

### Error state
Load error: «نتونستیم رتبه‌بندی رو بیاریم» (We couldn't load the ranking) + [Retry].

### Mobile / desktop difference
- **Desktop:** A big three-person podium + a wide list; ordered columns (rank/user/badge/score).
- **Mobile:** A compact podium; a single-column list; the MyRankRow sticks to the bottom of the screen; scrollable Tabs.

---

## 13) Add Vendor — `/add-vendor` (VendorSubmission)  ·  `[R]`

### Page purpose
Receive a vendor suggestion from the user with minimal friction, detect duplicates, and record it with a pending status for moderation (+25 points after approval).

### User actions on the page
- Fill out the form (name, type, address, picking a point on the map, suggested tags, optional hours/description/photo).
- Confirm/reject the duplicate candidate; submit and see the confirmation screen.

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ Header: «جایی رو می‌شناسی که اینجا نیست؟ اضافه‌ش کن 🙌» (Know a place that's not here? Add it 🙌) ┤
├─ Form (react-hook-form + Zod) ─────────────────────────────────────────────┤
│  Place name* [ ____________ ]                                              │
│  Type* (vendor_type): [restaurant][cafe][fast_food][juice_ice_cream] (chips) │
│  Address* [ ____________ ]                                                 │
│  ┌─ MapPicker (Neshan) — location point (lat/lng)* ──────────────────────┐ │
│  │   📍 (drag the pin or search the address)                              │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│  Suggested tags (cuisine/vibe/feature) [chips multi, optional]            │
│  Hours (optional) · short description (optional)                           │
│  Photo (optional, ArvanCloud): [⬆️ Upload]                                  │
│ ── DuplicateCheck (pre-submit) ─────────────────────────────────────────── │
│  ⚠️ «شاید منظورت این‌جاست؟» (Maybe you mean this place?) → [DuplicateCandidateCard] [That's it, view][No, continue] │
│  [Submit suggestion]                                                       │
├─ ConfirmationScreen (after POST → status=pending) ─────────────────────────┤
│  🙏 «ممنون! پیشنهادت رو بررسی می‌کنیم. اگه تأیید شه، +۲۵ امتیاز می‌گیری.» (Thanks! We'll review your suggestion. If it's approved, you'll get +25 points.) │
│  [Suggest another place]   [Back to home]                                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`VendorSubmissionForm`, `TextInput`, `VendorTypeChips (single)`, `AddressInput`, `MapPicker (Neshan)`, `TagChips (multi)`, `HoursInput`, `Textarea`, `ImageUploader (ArvanCloud)`, `DuplicateCandidateCard`, `Button`, `SubmissionConfirmation`, `InlineError`, `Toast`.

### CTAs
"Submit suggestion", "That's it, view" / "No, I'll continue" (duplicate), "Upload photo", in the confirmation: "Suggest another place".

### Logged-in / logged-out state
`[R]`. A Guest from the CTA → AuthModal, and after login returns to the form with the payloadSnapshot filled in (return-to-action). The final submission is only for a logged-in user (so it is recorded in `vendor_submissions.user_id`).

### Empty state
None (a form). If "Added" is empty on the profile, there is a CTA to this page there.

### Error / Validation state (per table 3-f of doc 02)
| Case | Message |
|---|---|
| Name/type/address empty | red field + «این‌ها لازمه» (These are required) |
| Map point not selected | «روی نقشه محل رو مشخص کن» (Mark the location on the map) |
| Definite duplicate (server) | returns `duplicate` with a direct link to the existing vendor |
| Photo upload error | «عکس آپلود نشد؛ بدون عکس هم می‌تونی ثبت کنی» (The photo didn't upload; you can submit without a photo too) |
| Server submit error | «ثبت نشد، دوباره بزن» (Didn't submit, tap again) + preserve the form |
| `needs_more_info` (later) | banner on the profile: «اطلاعات بیشتری لازمه» (More info is needed) → return to the form, complete it, ⟳ pending |

### Mobile / desktop difference
- **Desktop:** A two-column form (fields on the right, a large MapPicker on the left); the duplicate as a banner above the button.
- **Mobile:** A single-column form; a full-width MapPicker with a full-screen mode for precise pin selection; the submit button sticks to the bottom.

---

## 14) Chatbot Coming Soon — `/assistant`  ·  view+type `[G]` / submit `[R]`

### Page purpose
Keep the user warm until the assistant arrives, **record the prompt** (future training data with detected_intent + suggested_collection_ids), and offer a **related collection suggestion** immediately after submission — the experience must not break.

### User actions on the page
- Type a free-form question ("Where should I go?"); or pick a suggested chip; submit.
- See the collections related to the detected intent; open them.

### Top-to-bottom structure
```
┌─ TopNav ───────────────────────────────────────────────────────────────────┐
├─ HERO/Intro ───────────────────────────────────────────────────────────────┤
│  🤖 «دستیار هوشمندِ ما داره آماده می‌شه! (Our smart assistant is getting ready! │
│      تا اون‌موقع بگو دنبال چی می‌گردی، یادداشت می‌کنیم و همین الان            │
│      Until then, tell us what you're looking for, we'll note it, and right now │
│      بهترین کالکشن رو نشونت می‌دیم.» (we'll show you the best collection.)    │
├─ PromptComposer ───────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────┐                │
│  │ e.g. «یه کافه‌ی دنج برای کار می‌خوام» (I want a cozy cafe to work in) │  [Send 🔒] │
│  └────────────────────────────────────────────────────────┘                │
│  SuggestionChips: [I want a date spot][A cozy cafe][A football spot][A good burger][Breakfast] │
├─ Result (after submit → POST /chatbot/prompts → detect intent) ────────────┤
│  • recognized intent:                                                       │
│      «فعلاً این کالکشن‌ها به کارت میاد:» (For now, these collections might help you:) → CollectionCard × n  [See these] │
│  • unknown:                                                                 │
│      «گرفتم! این‌و یادداشت کردم. فعلاً یه نگاه به محبوب‌ها بنداز 👇» (Got it! I noted this. For now, take a look at the popular ones 👇) │
│      → featured collections                                                 │
├─ NotifyBanner: «وقتی دستیار بیاد، اول به تو خبر می‌دیم 🔔» (When the assistant arrives, we'll let you know first 🔔) ┤
└─────────────────────────────────────────────────────────────────────────────┘
```
Intent mapping (rule/keyword, canon `chatbot_intent`): date→`find_date_spot` · football→`find_football_spot` · mafia→`find_mafia_spot` · cheap→`find_cheap_spot` · cafe→`find_cafe` · burger→`find_burger` · breakfast→`find_breakfast` · hangout→`find_gathering` · recognized→`general` · unclear→`unknown`.

### Components
`AssistantIntro`, `PromptComposer (Textarea + Send)`, `SuggestionChips`, `IntentResult`, `CollectionCard`, `NotifyBanner`, `EmptyResultFallback`, `Toast`, `Spinner`.

### CTAs
"Send" (submit prompt 🔒), suggested chips (fill the input), "See these" (link to a collection), "Notify me" (NotifyBanner, optional / display-only in the MVP).

### Logged-in / logged-out state
- **Guest:** Viewing the page + free typing; clicking "Send" → 🔒 AuthModal (canon footnote²), and after login the prompt is recorded with the same text and the result is shown (return-to-action with the preserved text).
- **Registered:** Direct submit; the prompt is recorded with `user_id`.

### Empty state
Empty input → the "Send" button disabled + show the ready SuggestionChips (clicking one fills the input).

### Error state
Prompt-record error: the experience does not break — «نشد ثبت بشه؛ ولی این کالکشن‌ها رو ببین» (Couldn't record it; but check out these collections) + show the featured collections (graceful). A very short/meaningless prompt → intent=`unknown` + a featured fallback.

### Mobile / desktop difference
- **Desktop:** A wide central composer; results as a collection grid.
- **Mobile:** A full-width composer with the keyboard; horizontally scrolling SuggestionChips; single-column results; the NotifyBanner sticks to the bottom.

---

# Admin Panel — `admin.jairo.app`  ·  all `[A]`

> Pages 15 through 22 sit on the **AdminShell**: `AdminSidebar` (module navigation) + `AdminTopbar` (global search, role, sign-out) + a content area. RBAC: `admin` has all moderation/CRUD; `super_admin`, on top of that, sees "create admin" and "manually set reputation" (canon 3, footnote). Every change is recorded in the `AdminAuditLog`. The admin UI language is Persian, but the status/enum labels show the canonical English value + a translation alongside it. The full details of admin behavior are in `08-admin-panel.md`.

**AdminSidebar (shared):**
```
┌──────────────┐
│ Jairo Admin  │
│ 📊 Dashboard │
│ 🏪 Vendors   │
│ 📝 Reviews*  │  (* pending-count badge)
│ ➕ Submissions* │
│ 📅 Events    │
│ 📚 Collections │
│ 🏷 Tags      │
│ ⚑ Reports*   │
│ 👤 Users     │
│ 🛡 (super) Admins / reputation │
│ 📜 Audit Log │
└──────────────┘
```

---

## 15) Admin Dashboard — `/admin`  ·  `[A]`

### Page purpose
An overview of system health and the queues needing action: KPIs, the moderation queue (review/submission/report), recent activity, and shortcuts.

### User actions on the page
- See the KPIs (active users, active vendors, pending reviews, pending submissions, open reports).
- Quick-jump to the moderation queues; see the latest audit events.

### Top-to-bottom structure
```
┌─ AdminTopbar [🔍 Search]              Role: admin   [Sign out] ─────────────┐
├─ KPICards (grid) ──────────────────────────────────────────────────────────┤
│  [Active users] [Active vendors] [Pending reviews] [Pending submissions] [Open reports] │
├─ ActionQueues (prioritized blocks) ────────────────────────────────────────┤
│  • "Pending reviews"   12 items   [Go to queue ➜]                          │
│  • "Vendor suggestions" 5 items   [Go to queue ➜]                          │
│  • "Open reports"       8 items   [Go to queue ➜]                          │
├─ Charts (simple): reviews submitted/day · new users/day · vendor growth ───┤
├─ RecentActivity (the latest AdminAuditLog) ────────────────────────────────┤
│  admin · action · entity · time                                            │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`KPICard`, `QueueSummaryCard`, `MiniChart`, `AuditActivityList`, `AdminSidebar`, `AdminTopbar`.

### CTAs
"Go to queue" (review/submission/report), clicking a KPI → a filtered list, "See full audit log".

### Logged-in / logged-out state
Only `[A]`; a non-admin/Guest → redirect to the admin login or 403. Role difference: the `super_admin` blocks/shortcuts (reputation/create admin) are only for them.

### Empty state
Empty queues: «هیچ موردی در انتظار نیست ✅ — دستت درد نکنه!» (Nothing is pending ✅ — nice work!).

### Error state
KPI/queue load error: a card «داده در دسترس نیست [تلاش مجدد]» (Data unavailable [Retry]) (each block independent).

### Mobile / desktop difference
- **Desktop:** A fixed sidebar + a multi-column grid of KPIs and queues.
- **Mobile:** The sidebar as a drawer (hamburger icon); KPIs single/two-column; queues stacked. (The admin panel is desktop-first.)

---

## 16) Admin Vendor Management — `/admin/vendors`  ·  `[A]`

### Page purpose
Full vendor management: search/filter, create/edit, change vendor_status (active/inactive/closed/archived), manage tags, menu, and coordinates, soft delete.

### User actions on the page
- Search/filter by type/status/neighborhood; create a new vendor; edit fields; change status; manage VendorTag and MenuItem; archive (soft delete).

### Top-to-bottom structure
```
┌─ AdminTopbar ──────────────────────────────────────────────────────────────┐
├─ Toolbar ──────────────────────────────────────────────────────────────────┤
│  [🔍 Search]  [Type ▾][status ▾][Neighborhood ▾]            [+ New vendor]  │
├─ DataTable ────────────────────────────────────────────────────────────────┤
│  name | type | neighborhood | status | ⭐avg | #review | updated | [Actions ▾] │
│  …                                                                          │
│  pagination                                                                 │
├─ (on a row or +new) VendorEditDrawer/Page ─────────────────────────────────┤
│  name · slug · vendor_type · vendor_status · address · MapPicker(lat/lng)   │
│  hero_image · description · hours · contact                                 │
│  TagEditor (VendorTag←tags with tag_category)                               │
│  MenuEditor (MenuItem CRUD)                                                 │
│  [Save] [Archive (soft delete)]                                            │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`AdminToolbar`, `FilterDropdowns`, `DataTable + Pagination`, `StatusBadge`, `RowActionsMenu`, `VendorEditForm/Drawer`, `MapPicker`, `TagEditor`, `MenuEditor`, `ImageUploader`, `ConfirmDialog (archive)`, `Toast`.

### CTAs
"New vendor", "Save", "Archive", change status (dropdown), "Edit menu/tags", export (optional).

### Logged-in / logged-out state
Only `[A]`. All actions are recorded in the `AdminAuditLog` with before/after.

### Empty state
No filter result: «وندوری با این فیلتر نیست» (No vendor matches this filter) + [Clear filter] / [+ New vendor]. No vendor at all: «هنوز وندوری ثبت نشده — اولین رو بساز» (No vendor has been added yet — create the first one).

### Error state
Table-load/save error: an error banner + [Retry]; form validation (duplicate slug, invalid coordinates) inline.

### Mobile / desktop difference
- **Desktop:** A full table with all columns; editing in a side Drawer.
- **Mobile:** Table → compact cards (name/status/actions); editing on a full page. (desktop-first.)

---

## 17) Admin Review Moderation — `/admin/reviews`  ·  `[A]`

### Page purpose
The review moderation queue: approve/reject/flag/delete with an event-driven effect on the review owner's reputation (canon state machine 4-a). Prioritize pending.

### User actions on the page
- See the queue by status (pending/flagged/…); read the text, rating, tags, and related vendor; approve/reject (with a reason)/flag/delete; bulk action.

### Top-to-bottom structure
```
┌─ AdminTopbar ──────────────────────────────────────────────────────────────┐
├─ StatusTabs: [pending(12)|flagged|approved|rejected|deleted] ───────────────┤
│  [🔍 Search] [filter experience_type ▾][filter vendor ▾]   [Bulk action ▾]  │
├─ ReviewModerationList ─────────────────────────────────────────────────────┤
│  ┌─ ReviewModerationCard ───────────────────────────────────────────────┐  │
│  │ user (display_name, reputation) · vendor (link) · experience_type     │  │
│  │ ⭐ overall/food/value/atmosphere/service · sentiment tags             │  │
│  │ "review text…"                                                        │  │
│  │ [✅ approve (+10)] [❌ reject ▾reason] [⚑ flag] [🗑 delete]            │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│  …  pagination                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`StatusTabs (with counter)`, `ReviewModerationCard`, `RatingsInline`, `SentimentTagList`, `ModerationActionBar`, `RejectReasonSelect`, `BulkActionMenu`, `ConfirmDialog`, `Pagination`, `Toast`.

### CTAs
approve / reject (+select a reason) / flag / un-flag / delete; bulk action; "See vendor/user".

### Logged-in / logged-out state
Only `[A]`. approve → the review owner's ledger +10 and a badge evaluation (background job); reject/flag/delete → the reverse, event-driven effect. All in the AuditLog.

### Empty state
The pending queue empty: «هیچ ریویویی در انتظار نیست ✅» (No review is pending ✅).

### Error state
Action error: «نشد اعمال بشه، دوباره» (Couldn't apply it, try again) + the card returns to the queue; a concurrency conflict between two admins on one review: «این مورد توسط ادمین دیگه‌ای پردازش شد» (This item was processed by another admin) + refresh.

### Mobile / desktop difference
- **Desktop:** Wide cards with a horizontal action bar; keyboard shortcuts (a/r/f).
- **Mobile:** Single-column cards; actions in a button row; tabs scroll horizontally.

---

## 18) Admin Vendor Submission Moderation — `/admin/submissions`  ·  `[A]`

### Page purpose
Review users' vendor suggestions (state machine 4-b): approve (create an active Vendor + 25+ reputation + evaluate the discoverer badge), reject, mark duplicate (link to the existing one), needs_more_info.

### User actions on the page
- See the queue by status; review the details and the map point; detect duplicates (show nearby/similar vendors); approve/reject/duplicate/needs_more_info.

### Top-to-bottom structure
```
┌─ AdminTopbar ──────────────────────────────────────────────────────────────┐
├─ StatusTabs: [pending(5)|needs_more_info|approved|rejected|duplicate] ──────┤
├─ SubmissionList + DetailPanel (desktop two-column) ────────────────────────┤
│ ┌─ list ────────────────┐ ┌─ Detail ──────────────────────────────────────┐ │
│ │ SubmissionRow:        │ │ name · vendor_type · address · suggested tags │ │
│ │  name · type · user   │ │ MiniMap with a pin (lat/lng) · photo (if any) │ │
│ │  · time · status      │ │ DuplicateMatches: nearby/similar vendors      │ │
│ │ …                     │ │ [✅ approve (+25)] [❌ reject ▾reason]         │ │
│ │                       │ │ [🔗 mark duplicate→pick vendor] [ℹ️ need info] │ │
│ └───────────────────────┘ └────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`StatusTabs`, `SubmissionRow/List`, `SubmissionDetailPanel`, `MiniMap`, `DuplicateMatchList + LinkPicker`, `ModerationActionBar`, `RejectReasonSelect`, `NeedInfoNoteInput`, `ConfirmDialog`, `Toast`.

### CTAs
approve (→ create a Vendor) / reject (+reason) / mark duplicate (+pick the target vendor) / needs_more_info (+a note); "See user".

### Logged-in / logged-out state
Only `[A]`. approve is the only +25-point source (canon 4-clause7); needs_more_info, after the user completes it, ⟳ returns to pending. All in the AuditLog.

### Empty state
The pending queue empty: «پیشنهاد جدیدی نیست ✅» (No new suggestion ✅).

### Error state
approve error (e.g. a duplicate slug while creating the Vendor): a message «ساخت وندور خطا داد — بررسی کن» (Creating the vendor errored — check it) with details; duplicate without picking the target vendor: «اول وندور مشابه رو انتخاب کن» (First select the similar vendor).

### Mobile / desktop difference
- **Desktop:** A two-column master-detail.
- **Mobile:** List → click → a full detail page; a full-width MiniMap. (desktop-first.)

---

## 19) Admin Event Management — `/admin/events`  ·  `[A]`

### Page purpose
CRUD events and manage the lifecycle (state machine 4-d): draft→active→ended/cancelled, link to the host vendor, schedule start/end_time.

### User actions on the page
- Create/edit an event; pick the host vendor and event_type; set the time; publish/cancel/end; filter by status/type.

### Top-to-bottom structure
```
┌─ AdminTopbar ──────────────────────────────────────────────────────────────┐
├─ Toolbar: [🔍][status ▾][type ▾]                       [+ New event] ───────┤
├─ DataTable: title | type | host vendor | start/end | status | [Actions] ───┤
├─ EventEditDrawer/Page ─────────────────────────────────────────────────────┤
│  title · slug · event_type · host vendor (search/select)                    │
│  cover · description · start_time/end_time (Jalali→UTC date-time picker)     │
│  event_status: [draft][active][ended][cancelled][inactive]                  │
│  [Save] [publish→active] [cancel] [end now]                                │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`AdminToolbar`, `DataTable + Pagination`, `StatusBadge`, `EventEditForm`, `VendorPicker`, `EventTypeSelect`, `DateTimePicker (Jalali↔UTC)`, `ImageUploader`, `LifecycleButtons (publish/cancel/end)`, `ConfirmDialog`, `Toast`.

### CTAs
"New event", "Save", "publish", "cancel", "end now", change status.

### Logged-in / logged-out state
Only `[A]`. Creating an event is admin-only (canon matrix). draft/inactive are hidden from public. All in the AuditLog.

### Empty state
No event: «هنوز ایونتی نساختی — اولین رو بساز» (You haven't created an event yet — create the first one).

### Error state
end_time before start_time: inline validation «زمان پایان باید بعد از شروع باشه» (The end time must be after the start); host vendor not selected: required.

### Mobile / desktop difference
- **Desktop:** A table + an edit Drawer.
- **Mobile:** Cards + a full edit page. (desktop-first.)

---

## 20) Admin Collection Management — `/admin/collections`  ·  `[A]`

### Page purpose
Curate collections: create/edit, add/remove vendors and **reorder (collection_vendors.sort_order with drag-and-drop)**, mark featured for Home, publish/unpublish, soft delete.

### User actions on the page
- Create/edit a collection (title/slug/description/cover); search and add a vendor; reorder; mark featured; soft delete.

### Top-to-bottom structure
```
┌─ AdminTopbar ──────────────────────────────────────────────────────────────┐
├─ Toolbar: [🔍][featured ▾]                            [+ New collection] ───┤
├─ DataTable: title | #vendors | featured | updated | [Actions] ─────────────┤
├─ CollectionEditPage ───────────────────────────────────────────────────────┤
│  title · slug · description · cover · ☑ featured (show on Home)             │
│ ── VendorOrderEditor (drag-and-drop, sort_order) ───────────────────────── │
│  ⠿ ① Vendor A   [✕]                                                        │
│  ⠿ ② Vendor B   [✕]                                                        │
│  ⠿ ③ Vendor C   [✕]                                                        │
│  [🔍 Search and add a vendor…]                                             │
│  [Save] [publish/unpublish] [Delete]                                       │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`AdminToolbar`, `DataTable`, `CollectionEditForm`, `ImageUploader`, `FeaturedToggle`, `VendorOrderEditor (DnD list)`, `VendorSearchAdd`, `ConfirmDialog`, `Toast`.

### CTAs
"New collection", "Save", add/remove a vendor, drag to reorder, featured toggle, publish/unpublish, delete.

### Logged-in / logged-out state
Only `[A]` (creating a collection is admin-only — PRD). All in the AuditLog. An archived/deleted vendor inside a collection is removed in public (a warning is shown on this page).

### Empty state
A collection without vendors: the list area is empty with «هنوز وندوری اضافه نشده — جستجو کن و اضافه کن» (No vendor has been added yet — search and add).

### Error state
Duplicate slug: inline validation. An order-save error: rollback the order + Toast.

### Mobile / desktop difference
- **Desktop:** Easy DnD with the mouse; a table + an edit page.
- **Mobile:** Touch DnD (the ⠿ handle); full-screen editing. (desktop-first.)

---

## 21) Admin Tag Management — `/admin/tags`  ·  `[A]`

### Page purpose
CRUD tags with the `tag_category` classification (cuisine/vibe/occasion/feature/review_sentiment), manage the ready-made review tags, and merge duplicate tags.

### User actions on the page
- Browse/search tags by category; create/edit/delete; merge duplicate tags; see the usage count (use in vendors/reviews).

### Top-to-bottom structure
```
┌─ AdminTopbar ──────────────────────────────────────────────────────────────┐
├─ Toolbar: [🔍][category ▾ cuisine/vibe/occasion/feature/review_sentiment]    │
│                                                       [+ New tag] ─────────┤
├─ TagTable (grouped by category) ───────────────────────────────────────────┤
│  name (fa) | category | #usage (vendors/reviews) | [Edit][merge][Delete]    │
│  …                                                                          │
├─ TagEditModal ─────────────────────────────────────────────────────────────┤
│  name (fa) · tag_category (select) · (review_sentiment: ready-made button text) │
│  [Save]                                                                     │
├─ MergeModal: «این تگ → ادغام در:» (This tag → merge into:) [pick the target tag] ┤
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`AdminToolbar`, `CategoryFilter`, `TagTable (grouped)`, `UsageCountBadge`, `TagEditModal`, `CategorySelect`, `MergeModal + TagPicker`, `ConfirmDialog`, `Toast`.

### CTAs
"New tag", "Save", "merge" (pick the target), "Delete" (with a warning if it is in use).

### Logged-in / logged-out state
Only `[A]`. merge/delete affect VendorTag/ReviewTag; all in the AuditLog with before/after.

### Empty state
A category with no tag: «در این دسته تگی نیست — یکی بساز» (No tag in this category — create one). No tag at all: a guide to creating the base tags.

### Error state
Deleting a tag in use: a warning «این تگ روی N مورد استفاده شده — مطمئنی؟ (یا merge کن)» (This tag is used on N items — are you sure? (or merge it)); a duplicate name in the same category: validation.

### Mobile / desktop difference
- **Desktop:** A grouped table + modals.
- **Mobile:** A grouped chip-style list + a full-screen modal. (desktop-first.)

---

## 22) Admin Reports — `/admin/reports`  ·  `[A]`

### Page purpose
Manage user reports (state machine 4-c): open→in_progress→resolved/dismissed, with a +5 reputation effect for the reporter if valid (resolved valid). Separated by entity and reason.

### User actions on the page
- See the queue by status/entity_type/reason; open the reported entity; pick (→in_progress); resolve (valid/invalid) or dismiss; act on the related entity (e.g. flag a review, close a vendor).

### Top-to-bottom structure
```
┌─ AdminTopbar ──────────────────────────────────────────────────────────────┐
├─ StatusTabs: [open(8)|in_progress|resolved|dismissed] ─────────────────────┤
│  [filter entity_type ▾ vendor/review/event/collection/tag][reason ▾]        │
├─ ReportList + DetailPanel ─────────────────────────────────────────────────┤
│ ┌─ list ───────────────────┐ ┌─ Detail ────────────────────────────────────┐ │
│ │ ReportRow:               │ │ reporter · entity (link to it) · reason     │ │
│ │  entity · reason · time  │ │ user's description · time                   │ │
│ │  · status                │ │ EntityPreview (view of the reported entity) │ │
│ │ …                        │ │ [▶ pick→in_progress]                        │ │
│ │                          │ │ [✅ resolve ▾(valid +5 / invalid)] [✖ dismiss]│ │
│ │                          │ │ Related action: [flag review][close vendor]…│ │
│ └──────────────────────────┘ └──────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Components
`StatusTabs (counter)`, `EntityTypeFilter`, `ReasonFilter`, `ReportRow/List`, `ReportDetailPanel`, `EntityPreview`, `ReportActionBar (pick/resolve/dismiss)`, `ValidInvalidToggle`, `RelatedActionMenu`, `ConfirmDialog`, `Toast`.

### CTAs
"pick" (open→in_progress), "resolve" (select valid → +5 to the reporter / invalid), "dismiss", a related action on the entity (flag/close/archive), "See entity".

### Logged-in / logged-out state
Only `[A]`. Only the admin decides "validity" on resolve (not automatically); valid → +5 to the reporter's ledger (canon `report_valid`). All in the AuditLog.

### Empty state
The open queue empty: «هیچ گزارش بازی نیست ✅» (No open report ✅).

### Error state
A report on a no-longer-existing entity: the entity view shows «این مورد دیگه موجود نیست» (This item no longer exists) + the ability to dismiss; action error: «نشد اعمال بشه» (Couldn't apply it) + return.

### Mobile / desktop difference
- **Desktop:** A two-column master-detail.
- **Mobile:** List → full detail page; a collapsible EntityPreview. (desktop-first.)

---

## Appendix — Cross-Cutting UI Wireframe Rules

- **Optimistic UI** for all toggles (save/vote/want_to_go/visited/event/save_collection) with rollback on error + Toast (consistent with doc 02 and `07`).
- **A single AuthModal** for all 🔒s with a ContextMessage and return-to-action; no write action completes without a full login.
- **Skeleton** for each section/list while loading; a dedicated **EmptyState** and an **ErrorState** with [Retry] for each block (graceful degradation, especially the map and the Home sections).
- **soft delete / status** (canon 6): anything with `deleted_at` set or outside the public state → 404/Gone or removed from the list; a `closed` vendor with a banner and limited actions.
- **Full RTL**, Persian numerals, and Jalali dates in the UI; technical names/enums in English (canon 7).
- **mobile = AppShell + BottomTabBar**; the action bars of key pages (Vendor/Event) stick to the bottom. **admin = AdminShell, desktop-first** with a drawer on mobile.
- The exact visual details (size, color, variant, icons, breakpoints) are in [`04-design-system.md`](./04-design-system.md), and the route/layout/fetching/state structure in [`07-frontend-architecture.md`](./07-frontend-architecture.md).
