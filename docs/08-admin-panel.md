# 08 — Jairo Admin Panel

> Purpose of this document: a precise, actionable definition of the "Jairo MVP Admin Panel" — every page, every action, every list column, every filter, every state transition and side-effect, and every access level (admin vs super_admin) — so the backend/frontend team can build the panel without ambiguity and the operations/content-moderation team can work with it.

Version: `v1.0 (MVP)` — Date: 1405/04 (June 2026) — Scope: Tehran only.

> ### ⚠️ Implementation status (2026-08)
>
> This document assumes a **separate admin application** on `admin.jairo.app`. The MVP implements the admin panel as an **`/admin` route group inside the main Next.js app**, and that deviation is **ratified** (see [`00-shared-conventions.md`](./00-shared-conventions.md)).
>
> - Access control is enforced **server-side** on every admin page (layout-level redirect) and every admin API route (401/403 by role) — the security boundary is RBAC, not the domain.
> - One app means one deploy and shared types/validation with the public site.
> - Revisit only if admin ever needs a genuinely different network boundary (e.g. IP allowlisting or VPN-only access).
>
> Everything else here — the module list, moderation queues, RBAC matrix, audit-log requirements, and reputation management — is authoritative and implemented as written.

> Canonical reference: all entity names, enums, statuses, the reputation formula, business rules, and the new entities (AdminAuditLog / ReputationLedger) come from [`00-shared-conventions.md`](./00-shared-conventions.md). If you find any conflict, that file takes precedence.
>
> Primary references for this document:
> - schema and table relationships: [`05-database-schema-erd.md`](./05-database-schema-erd.md)
> - module architecture, backend RBAC, BullMQ jobs, and admin endpoints: [`06-backend-architecture.md`](./06-backend-architecture.md)
> - security, privacy, moderation policy, and checklists: [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md)

---

## 0. Cross-cutting Principles

These principles apply to **all** sections of this document and are not repeated in each section:

1. **Separate app:** the admin panel is a standalone Next.js app on `admin.jairo.app` that runs on the same public API + RBAC (canon decision, section 5). Domain separation = security separation, a stricter CSP, and the ability to block public access (section 12 and reference to [`10`](./10-security-privacy-moderation.md)).
2. **Everything in Persian, technical names in English:** the UI is fully RTL and in Persian; enum/status/field names in the prose of this document remain in English so they match the DB and the API.
3. **Every write action → one row in `admin_audit_logs`:** this is an absolute requirement (canon section 6). No change is made by an admin without a log. Details in section 1.3.
4. **Every reputation change → one row in `reputation_ledger`:** no manual increase/decrease/adjustment of reputation is allowed without a ledger row (canon sections 4 and 6). Details in section 11.
5. **Soft delete, not hard delete:** admins logically delete `users/vendors/reviews/events/collections` records with `deleted_at` (or an equivalent status such as `archived`/`deleted`); physical deletion is only a separate data-retention process (reference to [`10`](./10-security-privacy-moderation.md)).
6. **Phone number and sensitive data:** the phone number is displayed masked in lists (`0912***4567`) and is only displayed in full on the user details page by clicking «نمایش شماره» (Show number) — which is itself an auditable event. The number is never in a public API response (canon section 4, reference to [`10`](./10-security-privacy-moderation.md)).
7. **Numbers/dates:** the UI displays Persian numerals and the Jalali (Shamsi) date; the stored value and the value sent to the API are always ISO/UTC.

---

## 1. Information Architecture (IA), Navigation, and RBAC inside the Admin

### 1.1 Purpose

Define the overall map of the panel, the menu layout, and what each role (`admin` / `super_admin`) has access to. (The `user` role has no access to the panel and, if it attempts to log in, gets a `403` and the event is recorded in the audit log.)

### 1.2 Navigation structure (text wireframe)

```
┌──────────────────────────────────────────────────────────────────────┐
│  جایی‌رو ادمین            🔍 جستجوی سراسری        👤 Amin (super_admin) ▾ │  ← Topbar
├───────────────┬──────────────────────────────────────────────────────┤
│  Sidebar      │                                                        │
│               │                  محتوای صفحه                           │
│  📊 داشبورد    │                                                        │
│               │   (Breadcrumb: داشبورد / مدیریت کاربران / پروفایل)     │
│  ── محتوا ──   │                                                        │
│  👥 کاربران    │                                                        │
│  🏪 وندورها    │                                                        │
│  📝 ریویوها    │   ← هر آیتم منو با badge عددی (تعداد pending) کنارش     │
│  🏷️ تگ‌ها       │      مثال:  📝 ریویوها  (۲۳)                          │
│  📅 ایونت‌ها    │                                                        │
│  📚 کالکشن‌ها   │                                                        │
│               │                                                        │
│  ── صف‌ها ──    │                                                        │
│  📥 پیشنهاد وندور (۱۲)                                                  │
│  🚩 گزارش‌ها (۸)                                                        │
│               │                                                        │
│  ── سیستم ──   │   ← فقط بخش‌هایی که نقش فعلی اجازه دارد نمایش داده می‌شود │
│  ⭐ Reputation │                                                        │
│  🛡️ ادمین‌ها*   │   * فقط super_admin                                   │
│  📜 Audit Log* │   * فقط super_admin                                   │
└───────────────┴──────────────────────────────────────────────────────┘
```

(The wireframe above, in English: Topbar shows "Jairo Admin", a global search, the user menu with the current role and logout. The Sidebar holds the "Dashboard" item; a "Content" group with Users / Vendors / Reviews / Tags / Events / Collections — each menu item with a numeric badge (pending count) beside it, e.g. "Reviews (23)"; a "Queues" group with Vendor submissions (12) and Reports (8); and a "System" group — only the sections the current role is allowed to see are displayed — with Reputation, Admins* and Audit Log*, where * means super_admin only. The main area shows the page content with a Breadcrumb such as "Dashboard / User Management / Profile".)

- **Topbar:** global search (user/vendor/review by id or text), the user menu (current role, logout), and an environment indicator (Production/Staging in a distinct color to prevent human error).
- **Sidebar:** grouped as "Content / Queues / System". Beside each queue, a live numeric badge from the pending-count endpoint.
- **Breadcrumb:** on every page, the back-navigation path.

### 1.3 Audit-log requirement for every write action (mandatory)

Every action that changes database state (create/update/delete/approve/reject/ban/merge/adjust/...) **must** write a row to `admin_audit_logs`. This is done at the backend layer (interceptor/decorator), not merely the frontend — so that it cannot be bypassed (reference to [`06`](./06-backend-architecture.md) and [`10`](./10-security-privacy-moderation.md)).

Recorded columns (per canon section 6):

| Column | Value |
|---|---|
| `admin_id` | id of the acting admin (from the JWT) |
| `action` | action code, such as `review.approve`, `user.ban`, `vendor.update`, `reputation.manual_adjust` |
| `entity_type` | type of the target entity, such as `review`, `user`, `vendor` |
| `entity_id` | id of the target record |
| `before` (jsonb) | snapshot before the change (for updates; usually null for create) |
| `after` (jsonb) | snapshot after the change |
| `note` | the admin's optional/mandatory note (mandatory in some actions, such as reject) |
| `created_at` | timestamp |

**Rule:** read-only actions (viewing a list/profile) are not logged, **except** sensitive data-disclosure cases (such as "showing the full phone number"), which are logged as sensitive events (policy in [`10`](./10-security-privacy-moderation.md)).

### 1.4 RBAC inside the panel (admin vs super_admin)

The definitive MVP access matrix (canon: only three roles; `super_admin` can create admins and manually adjust reputation):

| Capability | admin | super_admin |
|---|:---:|:---:|
| View the dashboard and all lists | ✅ | ✅ |
| Review moderation (approve/reject/edit/flag) | ✅ | ✅ |
| Vendor submission moderation (approve/reject/...) | ✅ | ✅ |
| Create/edit/activate vendor, tag, event, collection | ✅ | ✅ |
| Manage reports (report status) | ✅ | ✅ |
| Suspend a user | ✅ | ✅ |
| **Ban a user** | ❌ (request/escalate only) | ✅ |
| **Delete (archive) a vendor / soft-delete a user** | ❌ | ✅ |
| **Recalculate a user's reputation** | ✅ | ✅ |
| **Manual adjustment of reputation** | ❌ | ✅ |
| **Create/edit/change the role of admins** | ❌ | ✅ |
| **View the full system Audit Log** | ❌ (only the log of one's own actions) | ✅ |
| **View a user's full phone number** | ✅ (with event logging) | ✅ (with event logging) |

> Implementation note: enforcement of this matrix is done in the backend with a guard based on `user_role`; the frontend merely hides/disables the UI (defense-in-depth). Guard details in [`06`](./06-backend-architecture.md) and [`10`](./10-security-privacy-moderation.md).

---

## 2. Dashboard

### 2.1 Purpose

An at-a-glance view of the "product pulse" + a quick shortcut to pending work (the queue). The landing page after login.

### 2.2 Text wireframe

```
┌─ داشبورد ─────────────────────────────────────────────────────────────┐
│                                                                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐                   │
│  │ کاربران   │ │ ریویوهای  │ │ پیشنهاد   │ │ ایونت‌های │   ← کارت آماری   │
│  │  ۱۲٬۴۳۰   │ │ pending  │ │ وندور     │ │ فعال     │      (KPI cards) │
│  │  +۸۲ امروز│ │   ۲۳ 🔴   │ │ pending  │ │   ۱۴     │                  │
│  └──────────┘ └──────────┘ │   ۱۲ 🔴   │ └──────────┘                   │
│  ┌──────────┐ ┌──────────┐ └──────────┘ ┌──────────┐                   │
│  │ گزارش‌های  │ │ کاربران   │              │ ریویوهای  │                   │
│  │ باز      │ │ فعال      │              │ جدید     │                   │
│  │   ۸ 🔴    │ │ (۷ روز)   │              │ (۲۴ ساعت)│                   │
│  │          │ │  ۳٬۲۱۰    │              │   ۵۶     │                   │
│  └──────────┘ └──────────┘              └──────────┘                   │
│                                                                        │
│  ┌─ اقدام سریع: ریویوهای در انتظار ──────────────────┐ [مشاهده‌ی همه ›] │
│  │ کاربر         وندور          experience   زمان    اکشن              │
│  │ سارا م.       کافه لمیز       date        ۲ ساعت  [✓ تأیید][✗ رد]   │
│  │ علی ر.        برگرلند         dine_in     ۳ ساعت  [✓ تأیید][✗ رد]   │
│  │ ...                                                                 │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│  ┌─ اقدام سریع: پیشنهاد وندورهای جدید ──────────────┐ [مشاهده‌ی همه ›]  │
│  │ نام پیشنهادی    کاربر      محله      زمان    اکشن                   │
│  │ کافه نقطه       مریم ک.    ولنجک     ۱ روز  [بررسی ›]               │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│  ┌─ اقدام سریع: گزارش‌های باز ───────────────────────┐ [مشاهده‌ی همه ›] │
│  │ entity        reason         گزارش‌دهنده  زمان   اکشن                │
│  │ vendor #۸۸    closed_place   حسین ن.    ۵ ساعت [بررسی ›]           │
│  └─────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: a row of statistical KPI cards — "Users" (12,430, +82 today); "Pending reviews" (23 🔴); "Pending vendor submissions" (12 🔴); "Active events" (14); "Open reports" (8 🔴); "Active users (7 days)" (3,210); "New reviews (24 hours)" (56). Below them, three quick-action boxes: "Quick action: Pending reviews" with columns user / vendor / experience / time / action and inline [✓ Approve][✗ Reject] buttons plus a "[View all ›]" link; "Quick action: New vendor submissions" with columns proposed name / user / neighborhood / time / action and a "[Review ›]" button; and "Quick action: Open reports" with columns entity / reason / reporter / time / action and a "[Review ›]" button.)

### 2.3 Statistical cards (KPI cards)

| Card | Precise definition | Data source | Click goes to |
|---|---|---|---|
| User count | `count(users where deleted_at is null)` + today's delta | `users` | User Management |
| Pending reviews | `count(reviews where review_status = 'pending')` | `reviews` | Review queue |
| Pending vendor submissions | `count(vendor_submissions where vendor_submission_status = 'pending')` | `vendor_submissions` | Vendor submission queue |
| Active events | `count(events where event_status = 'active' and end_time >= now())` (the "current" rule, canon section 4) | `events` | Event Management |
| Open reports | `count(reports where report_status in ('open','in_progress'))` | `reports` | Report Management |
| Active users (7 days) | users with at least one event (login/review/vote/action) in the last 7 days — source: PostHog or last_active_at | analytics / `users` | — |
| New reviews (24 hours) | `count(reviews where created_at >= now()-24h)` | `reviews` | Review queue (today filter) |

> Cards that have an actionable number (pending/open) are shown with a 🔴 indicator and an alert color so that "a non-empty queue" is visible.

### 2.4 Quick-action lists

Three short lists (each showing the 5 oldest items in the queue) with inline actions:

- **Pending reviews:** direct approve/reject (with the side-effects of section 6).
- **New vendor submissions:** the «بررسی» (Review) button → the submission moderation page (section 5).
- **Open reports:** the «بررسی» (Review) button → the report page (section 10).

Default order: oldest first (FIFO) so nothing goes stale in the queue (the SLA policy is in [`10`](./10-security-privacy-moderation.md)).

### 2.5 Actions and access

| Action | side-effect | Access |
|---|---|---|
| inline approve/reject of a review | per section 6 (change `review_status` + reputation) | admin, super_admin |
| jump to queues | navigation only (no logging) | admin, super_admin |

---

## 3. User Management

### 3.1 Purpose

Search and view users, see activity, reputation, and the reason for the reputation (from `reputation_ledger`), and manage account status (suspend/ban) with full understanding of its effects.

### 3.2 User list page (wireframe)

```
┌─ مدیریت کاربران ──────────────────────────────────────────────────────┐
│ 🔍 [جستجو: نام / موبایل / id ...]   وضعیت:[همه ▾] نقش:[همه ▾] مرتب:[امتیاز ▾]│
│ ─────────────────────────────────────────────────────────────────────│
│ □ | کاربر          | موبایل      | نقش   | وضعیت     | امتیاز | ریویو | عضویت│
│ □ | سارا محمدی 🏅۳  | ۰۹۱۲***۴۵۶۷ | user  | active    | ۴۲۰   | ۱۸   | ۱۴۰۵/۲│
│ □ | علی رضایی      | ۰۹۳۵***۱۱۲۲ | user  | suspended | ۱۲۰   | ۵    | ۱۴۰۵/۱│
│ □ | (ادمین) مریم ک. | ۰۹۱۰***۹۹۸۸ | admin | active    | —     | —    | ۱۴۰۴/۹│
│ ─────────────────────────────────────────────────────────────────────│
│ [bulk: suspend ▾] انتخاب‌شده: ۰        ‹ قبلی  صفحه ۱ از ۲۴۸  بعدی ›    │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: a search box "Search: name / mobile / id ...", filters for status [All ▾], role [All ▾], and sort [Reputation ▾]. The table columns are a checkbox, User, Mobile, Role, Status, Reputation, Reviews, and Membership. Sample rows: "Sara Mohammadi 🏅3 | 0912***4567 | user | active | 420 | 18 | 1405/2"; "Ali Rezaei | 0935***1122 | user | suspended | 120 | 5 | 1405/1"; "(admin) Maryam K. | 0910***9988 | admin | active | — | — | 1404/9". Footer: a "[bulk: suspend ▾]" dropdown, "Selected: 0", and pager "‹ Prev  Page 1 of 248  Next ›".)

#### List table columns

| Column | Description |
|---|---|
| checkbox | for bulk actions |
| User | display_name + avatar + badge count (🏅) |
| Mobile | masked (`0912***4567`) — full only on the details page |
| Role | `user_role` |
| Status | `user_status` with color (active=green, suspended=orange, banned=red, deleted=gray) |
| Reputation | `reputation_score` (for admins, `—`) |
| Reviews | count of approved reviews |
| Membership | `created_at` (Shamsi) |

#### Filters and search

- **Search:** free text over `display_name`, phone number (exact/suffix match), `id`/`uuid`, email (if present).
- **Filters:** `user_status` (active/suspended/banned/deleted), `user_role` (user/admin/super_admin), membership range, "has a pending review".
- **Sorting:** reputation, membership date, review count, last_active_at.

### 3.3 User details/profile page (wireframe)

```
┌─ کاربران / سارا محمدی (#u_8f2a...) ───────────────────────────────────┐
│ 👤 سارا محمدی    user · active    عضو از ۱۴۰۵/۰۲    [نمایش شماره 👁]   │
│ تکمیل پروفایل: ۹۰٪   🏅 تازه‌وارد، شکمو فعال، کافه‌گرد                  │
│ ─────────────────────────────────────────────────────────────────── │
│ [وضعیت حساب ▾]  ← suspend / (ban*) / reactivate / (soft-delete*)       │
│ ─────────────────────────────────────────────────────────────────── │
│ Tabs: [نمای کلی] [ریویوها (۱۸)] [پیشنهاد وندور (۳)] [امتیاز/Ledger] [Reports]│
│                                                                       │
│ ── نمای کلی ──                                                         │
│  امتیاز: ۴۲۰    رتبه: #۱۲۴    رأی مفید دریافتی: ۶۰   ریویو approved: ۱۸ │
│  آخرین فعالیت: ۲ ساعت پیش                                              │
│  علاقه‌مندی‌ها: قهوه، برگر، دنج، ولنجک ...                              │
│                                                                       │
│ ── ریویوها ── (لیست ریویوهای کاربر با status هرکدام، لینک به moderation)│
│ ── امتیاز/Ledger ── (جدول reputation_ledger؛ بخش ۳.۵)                  │
└───────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Users / Sara Mohammadi (#u_8f2a...)" with "Sara Mohammadi  user · active  member since 1405/02" and a "[Show number 👁]" button; "Profile completion: 90%  🏅 Newcomer, Active foodie, Cafe-hopper". An "[Account status ▾]" dropdown offering suspend / (ban*) / reactivate / (soft-delete*). Tabs: "Overview", "Reviews (18)", "Vendor submissions (3)", "Reputation/Ledger", "Reports". The "Overview" section shows: Reputation: 420, Rank: #124, Helpful votes received: 60, Approved reviews: 18, Last activity: 2 hours ago, Interests: coffee, burger, cozy, Velenjak .... The "Reviews" section is the user's review list with each one's status and a link to moderation. The "Reputation/Ledger" section is the reputation_ledger table; section 3.5.)

### 3.4 Tabs in the profile

| Tab | Content | Source |
|---|---|---|
| Overview | the user's KPIs, interests, badges, profile completion | `users`, `user_interests`, `user_badges` |
| Reviews | all of the user's reviews (every status) with a link to moderation | `reviews` |
| Vendor submissions | all submissions with their status | `vendor_submissions` |
| Reputation/Ledger | the full reputation breakdown (section 3.5) | `reputation_ledger` |
| Reports | reports this user filed + reports filed against this user's content | `reports` |

### 3.5 Reputation and its reason (from `reputation_ledger`)

This tab shows the admin **why** the user's reputation is this number — transparency that is only possible with the ledger (canon section 6):

```
┌─ امتیاز/Ledger — سارا محمدی ──────────────────────────────────────────┐
│ امتیاز فعلی: ۴۲۰   (نمایش = max(0, score))                            │
│ ┌─ Breakdown (طبق فرمول canon بخش ۴) ──────────────────────────┐      │
│ │ ریویوی approved: ۱۸ × ۱۰        = +۱۸۰                         │      │
│ │ رأی مفید دریافتی: ۶۰ × ۳        = +۱۸۰                         │      │
│ │ رأی غیرمفید: ۱۰ × (−۱)          = −۱۰                          │      │
│ │ submission approved: ۲ × ۲۵     = +۵۰                          │      │
│ │ report معتبر: ۴ × ۵             = +۲۰                          │      │
│ │ تنظیم دستی (super_admin)        = ۰                            │      │
│ │ ─────────────────────────────────────────────                │      │
│ │ جمع                            = ۴۲۰                          │      │
│ └──────────────────────────────────────────────────────────────┘      │
│ [↻ Recalculate]   [⚙ Manual Adjust* (فقط super_admin)]               │
│ ─────────────────────────────────────────────────────────────────── │
│ تاریخچه‌ی Ledger:                                                      │
│ زمان        | source_type          | delta | reason            | by   │
│ ۱۴۰۵/۰۴/۱۲ | review_approved      | +۱۰   | review #۹۲ approved| sys  │
│ ۱۴۰۵/۰۴/۱۲ | vote_received        | +۳    | helpful on rev #۹۲ | sys  │
│ ۱۴۰۵/۰۴/۱۰ | submission_approved  | +۲۵   | vendor #۸۸ approved| sys  │
│ ۱۴۰۵/۰۳/۲۸ | manual_adjust        | −۵    | spam cleanup       | Amin │
│ ...                                                                   │
└───────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: "Reputation/Ledger — Sara Mohammadi"; "Current reputation: 420 (display = max(0, score))". A "Breakdown (per the canon formula, section 4)" box: "Approved reviews: 18 × 10 = +180"; "Helpful votes received: 60 × 3 = +180"; "Not-helpful votes: 10 × (−1) = −10"; "Approved submissions: 2 × 25 = +50"; "Valid reports: 4 × 5 = +20"; "Manual adjustment (super_admin) = 0"; "Total = 420". Buttons: "[↻ Recalculate]" and "[⚙ Manual Adjust* (super_admin only)]". Then "Ledger history:" with columns time / source_type / delta / reason / by, and example rows showing entries such as review_approved +10, vote_received +3, submission_approved +25, and manual_adjust −5 by Amin.)

Ledger table columns: `created_at`, `source_type` (review_approved / vote_received / submission_approved / report_valid / manual_adjust — canon section 6), `delta`, `reason`, `source_id` (link to the entity), `created_by` (sys or the admin's name).

> The Recalculate and Manual Adjust actions are fully defined in section 11.

### 3.6 Account-status actions and their effects (state transitions)

`user_status`: `active` | `suspended` | `banned` | `deleted` (canon section 3).

| Action | transition | side-effect | Access |
|---|---|---|---|
| **Suspend** | `active → suspended` | the user cannot login/post; the refresh token is invalidated; their existing content (approved reviews) remains public unless separately moderated; note is mandatory; recorded in audit. | admin, super_admin |
| **Reactivate** | `suspended → active` | access is restored; recorded in audit. | admin, super_admin |
| **Ban** | `active/suspended → banned` | in addition to cutting off access, **all of the user's approved reviews are batch-moved to a review/hidden state** (policy: either `flagged` or removed from public — decision in [`10`](./10-security-privacy-moderation.md)); the user's pending submissions are set to `rejected`; note is mandatory; recorded in audit. **The user's reputation remains untouched** (for auditing) but the profile is removed from public. | **super_admin only** (admin can only escalate) |
| **Soft-delete** | `* → deleted` + `deleted_at` | the account is removed from all public views; data is retained/anonymized per the retention policy (reference [`10`](./10-security-privacy-moderation.md)). | **super_admin only** |

> Note: ban does **not** directly zero out reputation; if the reputation needs to be corrected, it is done with a separate manual adjustment (section 11) and recorded in the ledger so that the audit trail stays clear.

#### The reputation side-effect rule for ban
When the user's reviews are removed from public following a ban, the votes received on those reviews are no longer a "verified source"; therefore a recommended job recalculates reputation (section 11) so it reflects the new state. This job is triggered by the super_admin.

---

## 4. Vendor Management

### 4.1 Purpose

Full creation and editing of a vendor (place), managing photos, address and map location, tags, menu, changing the display status, and viewing related reviews and events.

### 4.2 Vendor list page (wireframe)

```
┌─ مدیریت وندورها ──────────────────────────────────────────[+ وندور جدید]┐
│ 🔍 [جستجو: نام / آدرس / id]  نوع:[همه ▾] وضعیت:[active ▾] تگ:[+ افزودن] محله:[▾]│
│ ─────────────────────────────────────────────────────────────────────│
│ □ |  عکس | نام         | نوع        | محله   | وضعیت  | ریویو | امتیاز میانگین│
│ □ | [🖼] | کافه لمیز    | cafe       | ولنجک  | active | ۳۴    | ۴.۶ ⭐      │
│ □ | [🖼] | برگرلند      | fast_food  | ونک    | active | ۸۹    | ۴.۲ ⭐      │
│ □ | [🖼] | رستوران دیار  | restaurant | جردن   | closed | ۱۲    | ۳.۹ ⭐      │
│ ─────────────────────────────────────────────────────────────────────│
│ [bulk: تغییر وضعیت ▾ / افزودن تگ ▾]    ‹ قبلی  صفحه ۱ از ۸۸  بعدی ›    │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Vendor Management" with a "[+ New vendor]" button; a search box "Search: name / address / id"; filters for type [All ▾], status [active ▾], tag [+ Add], neighborhood [▾]. Table columns: checkbox, Photo, Name, Type, Neighborhood, Status, Reviews, Average rating. Sample rows: "[🖼] | Cafe Lameez | cafe | Velenjak | active | 34 | 4.6 ⭐"; "[🖼] | Burgerland | fast_food | Vanak | active | 89 | 4.2 ⭐"; "[🖼] | Diar Restaurant | restaurant | Jordan | closed | 12 | 3.9 ⭐". Footer: a "[bulk: Change status ▾ / Add tag ▾]" control and pager "‹ Prev  Page 1 of 88  Next ›".)

#### List table columns

| Column | Description |
|---|---|
| checkbox | bulk |
| Photo | thumbnail from `hero_image` / media_assets |
| Name | + `slug` |
| Type | `vendor_type` (restaurant/cafe/fast_food/juice_ice_cream) |
| Neighborhood | from the address/neighborhood tag |
| Status | `vendor_status` (active/inactive/closed/archived) with color |
| Reviews | count of approved reviews |
| Average rating | average rating of approved reviews (if we have a rating) |

#### Filters and search
- Search: `name`, `slug`, address, `id`.
- Filters: `vendor_type`, `vendor_status`, tag (multi-select), neighborhood, "has an active event", "has a pending review".
- Sorting: review count, average rating, creation date, last update.

### 4.3 Vendor create/edit form (wireframe)

```
┌─ وندورها / ویرایش: کافه لمیز ─────────────────────[ذخیره] [ذخیره و فعال]┐
│ Tabs: [اطلاعات پایه] [عکس‌ها] [موقعیت/نقشه] [تگ‌ها] [منو] [ریویوها] [ایونت‌ها]│
│                                                                       │
│ ── اطلاعات پایه ──                                                     │
│  نام*: [کافه لمیز            ]   slug: [cafe-lameez] (auto/قابل‌ویرایش) │
│  نوع*: [cafe ▾]    وضعیت: [active ▾]                                   │
│  توضیح: [────────────────────────────────────────]                    │
│  تلفن: [ ]   ساعت کاری: [ ]   رنج قیمت: [$$ ▾]                         │
│                                                                       │
│ ── عکس‌ها ──                                                           │
│  Hero: [🖼 آپلود / تغییر]   alt: [ ]                                   │
│  گالری (media_assets, sort_order drag): [🖼][🖼][🖼][+ افزودن]         │
│                                                                       │
│ ── موقعیت/نقشه ── (Neshan Map)                                        │
│  آدرس*: [ولنجک، خیابان ...]                                           │
│  ┌─────────── 🗺 نقشه نشان ───────────┐  lat: [35.80123]              │
│  │        📍 (drag marker)            │  lng: [51.41234]              │
│  └────────────────────────────────────┘  [جستجوی آدرس روی نقشه]       │
│                                                                       │
│ ── تگ‌ها ── (multi-select از tags فعال، گروه‌بندی بر اساس tag_category)│
│  cuisine: [قهوه ×][صبحانه ×]   vibe: [دنج ×]   feature: [وای‌فای ×]    │
│                                                                       │
│ ── منو ── (menu_items؛ بخش ۴.۵)                                       │
└───────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Vendors / Edit: Cafe Lameez" with "[Save]" and "[Save and activate]" buttons. Tabs: "Basic info", "Photos", "Location/Map", "Tags", "Menu", "Reviews", "Events". The "Basic info" section: Name* [Cafe Lameez], slug [cafe-lameez] (auto/editable), Type* [cafe ▾], Status [active ▾], Description, Phone, Working hours, Price range [$$ ▾]. The "Photos" section: Hero [🖼 Upload / Change] with alt; Gallery (media_assets, drag for sort_order) [🖼][🖼][🖼][+ Add]. The "Location/Map" section (Neshan Map): Address* [Velenjak, ... street], a Neshan map with a draggable 📍 marker, lat [35.80123], lng [51.41234], and a "[Search address on map]" button. The "Tags" section: multi-select from active tags, grouped by tag_category — cuisine: [coffee ×][breakfast ×]; vibe: [cozy ×]; feature: [wifi ×]. The "Menu" section (menu_items; section 4.5).)

### 4.4 Photo management (hero / media_assets)

- **Hero image:** the main photo (in the MVP it can be a direct `hero_image` field — canon section 6 permits data simplification).
- **Gallery:** multiple photos via `media_assets` with `owner_type='vendor'`, `owner_id`, `url`, `alt`, `sort_order` (canon section 6). Upload to ArvanCloud Object Storage (S3-compatible; canon section 5); only the URL is in the DB.
- Actions: upload, delete, set alt, drag-sort (change `sort_order`). Every change → audit.

### 4.5 Menu (menu_items)

An inline table inside the Menu tab:

| Column | Description |
|---|---|
| Item name | `name` |
| Category | such as drink/food |
| Price | number |
| Description | optional |
| Active | show/hide |

Actions: add/edit/delete a menu item (`/vendors/:id/menu` — canon section 2). Every change → audit.

### 4.6 Viewing a vendor's reviews and events
- **Reviews tab:** the vendor's review list with each one's status, with a link to moderation (section 6).
- **Events tab:** events attached to this vendor with the ability to create a new event (pre-filled with this vendor; section 8).

### 4.7 Actions, state transitions, and access

`vendor_status`: `active` | `inactive` | `closed` | `archived` (canon section 3).

| Action | transition | side-effect | Access |
|---|---|---|---|
| Create vendor | — → `active`/`inactive` | create the record + unique slug; audit (`vendor.create`) | admin, super_admin |
| Edit | no status change | update fields; audit with before/after | admin, super_admin |
| Activate | `inactive → active` | the vendor appears in public results; audit | admin, super_admin |
| Deactivate | `active → inactive` | hidden from public (temporarily); its reviews remain; audit | admin, super_admin |
| Permanently close | `* → closed` | a "Closed" label in the UI; removed from recommendations; audit | admin, super_admin |
| **Archive (soft delete)** | `* → archived` + `deleted_at` | full logical removal from all public views; audit | **super_admin only** |

> When closing/archiving, open reports of type `closed_place`/`wrong_info` related to this vendor are suggested to the admin so they can be `resolved` (linkage with section 10).

---

## 5. Vendor Submission Moderation

### 5.1 Purpose

Reviewing vendors proposed by users (`vendor_submissions`) and deciding: approve (whose side-effect is creating the vendor and granting 25 reputation points to the user), reject, mark as duplicate, request more information, or merge with an existing vendor.

### 5.2 Pending queue (list wireframe)

```
┌─ پیشنهاد وندور ───────────────────────────────────────────────────────┐
│ وضعیت:[pending ▾] نوع:[همه ▾] محله:[▾]  مرتب:[قدیمی‌ترین ▾] 🔍[جستجو]   │
│ ─────────────────────────────────────────────────────────────────────│
│ | نام پیشنهادی | نوع   | محله   | کاربر(امتیاز) | زمان    | وضعیت  | اکشن│
│ | کافه نقطه    | cafe  | ولنجک  | مریم ک (۳۲۰) | ۱ روز   | pending| [بررسی]│
│ | فلافل حسن    | fast_food| نارمک| علی (۱۲۰)   | ۲ روز   | pending| [بررسی]│
│ ─────────────────────────────────────────────────────────────────────│
│ احتمال duplicate کنار رکوردهایی که نام/مختصات نزدیک دارند 🔁           │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Vendor submissions"; filters for status [pending ▾], type [All ▾], neighborhood [▾], sort [Oldest ▾], and a search box. Table columns: Proposed name, Type, Neighborhood, User (reputation), Time, Status, Action. Sample rows: "Cafe Noghte | cafe | Velenjak | Maryam K (320) | 1 day | pending | [Review]"; "Hasan Falafel | fast_food | Narmak | Ali (120) | 2 days | pending | [Review]". A note: a 🔁 duplicate-probability indicator appears beside records that have a similar name/nearby coordinates.)

#### List columns: proposed name, `vendor_type`, neighborhood, the submitting user (+ current reputation), `created_at`, `vendor_submission_status`, action.
#### Filters: status (pending/approved/rejected/duplicate/needs_more_info), type, neighborhood, time range. Default sort: oldest (FIFO).

### 5.3 Single-submission review page (wireframe)

```
┌─ پیشنهاد وندور / کافه نقطه (#vs_421) ─────────────────────────────────┐
│ پیشنهاددهنده: مریم ک (امتیاز ۳۲۰)   ثبت: ۱۴۰۵/۰۴/۲۵                    │
│ ─────────────────────────────────────────────────────────────────── │
│  نام: کافه نقطه       نوع: cafe                                       │
│  آدرس: ولنجک، خ ...   lat/lng: 35.80, 51.41   [نمایش روی نقشه]        │
│  توضیح کاربر: «کافه دنج تازه باز شده، قهوه‌ش عالیه»                    │
│  عکس‌های ارسالی: [🖼][🖼]                                              │
│ ─────────────────────────────────────────────────────────────────── │
│  ⚠️ وندورهای مشابه (تشخیص خودکار بر اساس نام/فاصله):                  │
│    • «کافه نقطه ولنجک» (#۲۰۱) — فاصله ۸۰m  [merge با این]            │
│ ─────────────────────────────────────────────────────────────────── │
│  admin_note: [ ─────────────────────────── ]                         │
│  [✓ تأیید و ساخت وندور (+۲۵ به کاربر)]  [↪ merge با موجود]            │
│  [🔁 duplicate]  [ℹ نیاز به اطلاعات بیشتر]  [✗ رد]                    │
└───────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Vendor submissions / Cafe Noghte (#vs_421)"; "Submitter: Maryam K (reputation 320), Submitted: 1405/04/25". Details: Name: Cafe Noghte, Type: cafe; Address: Velenjak, ... st., lat/lng: 35.80, 51.41, "[Show on map]"; User description: «کافه دنج تازه باز شده، قهوه‌ش عالیه» ("A newly opened cozy cafe, its coffee is excellent"); Submitted photos: [🖼][🖼]. A "⚠️ Similar vendors (auto-detected by name/distance)" block listing: «کافه نقطه ولنجک» (Cafe Noghte Velenjak) (#201) — distance 80m  [Merge with this]. Then an admin_note field and the action buttons: "[✓ Approve and create vendor (+25 to user)]", "[↪ Merge with existing]", "[🔁 duplicate]", "[ℹ Needs more info]", "[✗ Reject]".)

### 5.4 Actions, state transitions, and side-effects (definitive)

`vendor_submission_status`: `pending` | `approved` | `rejected` | `duplicate` | `needs_more_info` (canon section 3).

| Action | transition | side-effect | Access |
|---|---|---|---|
| **Approve** | `pending → approved` | 1) create a new `vendors` record (pre-filled from the submission, initial status `active` or `inactive` at the admin's choice). 2) **grant 25 reputation points to the user** → a `reputation_ledger` row with `source_type='submission_approved'`, `delta=+25` (per the canon formula, section 4: `approved_submissions_count × 25`). 3) trigger evaluation of the `discoverer` badge (3 submissions). 4) audit (`vendor_submission.approve`). | admin, super_admin |
| **Reject** | `pending → rejected` | `admin_note` is **mandatory** (the reason for rejection); no points are granted; audit. | admin, super_admin |
| **Duplicate** | `pending → duplicate` | mark as duplicate (no vendor is created, no points granted); optional reference to the original submission/vendor in the note; audit. | admin, super_admin |
| **Needs more info** | `pending → needs_more_info` | the user is signaled that information is missing (message/note); the submission stays in the queue for completion/a later decision; audit. | admin, super_admin |
| **Merge with existing** | `pending → duplicate` (or approved with a link) | useful data (photo/tag/description) is added to the existing vendor; the submission is linked to the existing vendor; decision on granting points: **by default no merge points are granted unless the admin checks "this user was the discoverer"** (to prevent gaming); audit with before/after of the target vendor. | admin, super_admin |

> Definitive note: the 25-point grant only happens on an `approve` that results in a **new** vendor. duplicate/reject/needs_more_info grant no points. This is exactly consistent with the reputation formula (canon section 4) and the rule that "reputation only comes from verified sources" (canon section 4, clause 7).

---

## 6. Review Moderation

### 6.1 Purpose

Reviewing users' reviews before public display (canon section 4, clause 1: moderation first). Approve/reject/edit/flag, viewing votes, and understanding the effect of approve on the author's reputation.

### 6.2 Pending queue (list wireframe)

```
┌─ ریویوها ─────────────────────────────────────────────────────────────┐
│ وضعیت:[pending ▾] experience:[همه ▾] وندور:[▾] مرتب:[قدیمی‌ترین ▾] 🔍[ ]│
│ ─────────────────────────────────────────────────────────────────────│
│ □ | کاربر       | وندور      | experience | متن (خلاصه)        | زمان  | اکشن│
│ □ | سارا م.(۴۲۰)| کافه لمیز  | date       | «برای دیت عالی ...» | ۲س   | [✓][✗]│
│ □ | علی ر.(۱۲۰) | برگرلند    | dine_in    | «گرون بود ولی ...»  | ۳س   | [✓][✗]│
│ ─────────────────────────────────────────────────────────────────────│
│ [bulk: approve ▾ / reject ▾]            ‹ قبلی  صفحه ۱ از ۳  بعدی ›    │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Reviews"; filters for status [pending ▾], experience [All ▾], vendor [▾], sort [Oldest ▾], and a search box. Table columns: checkbox, User, Vendor, experience, Text (summary), Time, Action. Sample rows: "Sara M. (420) | Cafe Lameez | date | «برای دیت عالی ...» ("Great for a date ...") | 2h | [✓][✗]"; "Ali R. (120) | Burgerland | dine_in | «گرون بود ولی ...» ("Pricey but ...") | 3h | [✓][✗]". Footer: a "[bulk: approve ▾ / reject ▾]" control and pager "‹ Prev  Page 1 of 3  Next ›".)

#### List columns: user (+reputation), vendor, `review_experience_type`, text summary, rating (if present), tag count, `created_at`, `review_status`, action.
#### Filters: `review_status` (pending/approved/rejected/flagged/deleted), `review_experience_type`, vendor, user, time range, "reported". Default sort FIFO.

### 6.3 Single-review review page (wireframe)

```
┌─ ریویوها / بررسی #r_902 ──────────────────────────────────────────────┐
│ نویسنده: سارا م. (امتیاز ۴۲۰)   وندور: کافه لمیز   experience: date    │
│ ثبت: ۱۴۰۵/۰۴/۲۵   وضعیت فعلی: pending                                 │
│ ─────────────────────────────────────────────────────────────────── │
│  متن: «برای دیت جمعه‌شب اومدیم، فضاش خیلی دنج بود، قهوه‌ش عالی،        │
│        یه‌کم شلوغ بود ولی می‌ارزید.»                                   │
│  تگ‌های ریویو (review_tags): [دنج][خوشمزه بود][دوباره می‌رم]           │
│  rating: ۴.۵ ⭐   عکس‌ها: [🖼]                                         │
│ ─────────────────────────────────────────────────────────────────── │
│  رأی‌های این ریویو (review_votes): 👍 helpful ۱۲   👎 not_helpful ۱   │
│  (نمایش جزئیات رأی‌دهندگان برای بررسی gaming)                          │
│ ─────────────────────────────────────────────────────────────────── │
│  [✓ تأیید]  [✗ رد]  [✏ ویرایش متن/تگ]  [🚩 flag]                      │
│  note: [ ──────────────────────────────── ]                          │
└───────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Reviews / Review #r_902"; "Author: Sara M. (reputation 420), Vendor: Cafe Lameez, experience: date, Submitted: 1405/04/25, Current status: pending". Text: «برای دیت جمعه‌شب اومدیم، فضاش خیلی دنج بود، قهوه‌ش عالی، یه‌کم شلوغ بود ولی می‌ارزید.» ("We came for a Friday-night date, the atmosphere was very cozy, the coffee was excellent, it was a bit crowded but worth it."). Review tags (review_tags): [دنج] (Cozy), [خوشمزه بود] (It was tasty), [دوباره می‌رم] (I'll go again). rating: 4.5 ⭐, Photos: [🖼]. Votes on this review (review_votes): 👍 helpful 12, 👎 not_helpful 1 (display voter details for gaming review). Action buttons: "[✓ Approve]", "[✗ Reject]", "[✏ Edit text/tags]", "[🚩 flag]", and a note field.)

### 6.4 Viewing the review's votes (review_votes)
- display the count of `helpful` and `not_helpful` (canon `review_vote_type`).
- a list of voters (to detect suspicious patterns / gaming) — this view may be considered sensitive data; policy in [`10`](./10-security-privacy-moderation.md).
- reminder of the canon rules (section 4, clause 2): a vote is only allowed on an `approved` review, a user does not vote on their own review, one active vote per (review, user), votes toggle/switch.

### 6.5 Actions, state transitions, and the effect on reputation (definitive)

`review_status`: `pending` | `approved` | `rejected` | `flagged` | `deleted` (canon section 3).

| Action | transition | side-effect on reputation and the system | Access |
|---|---|---|---|
| **Approve** | `pending/flagged → approved` | 1) the review becomes public. 2) **+10 reputation points to the author** → a `reputation_ledger` row with `source_type='review_approved'`, `delta=+10` (canon formula: `approved_reviews_count × 10`). 3) from this moment voting on the review becomes active; each later helpful vote records `+3` and each not_helpful records `-1` in the ledger (canon section 4). 4) trigger badge evaluation (`active_foodie`, `burger_expert`, `cafe_hopper`, etc.). 5) audit (`review.approve`). | admin, super_admin |
| **Reject** | `pending/flagged → rejected` | `note` is **mandatory**; the review does not become public; **no points are granted** (and if it was previously approved and is now rejected — a rare case — reputation must be recalculated so the +10 and the related votes are reverted); audit. | admin, super_admin |
| **Edit** | no status change (or together with approve) | the admin edits the text/tags (e.g. remove an insult, fix spelling) — **full before/after in audit** (transparency of changes to user content, required by [`10`](./10-security-privacy-moderation.md)); no direct effect on reputation. | admin, super_admin |
| **Flag** | `pending/approved → flagged` | the review is removed from public/marked for further review; if it was previously approved and earned points, the points remain untouched for now until the final decision (re-approve or reject); audit. It is usually the result of a `report` with `report_reason='inappropriate_review'` (linkage to section 10). | admin, super_admin |
| **Delete (soft)** | `* → deleted` + `deleted_at` | logical removal from public; recalculating reputation is recommended; audit. | admin, super_admin |

> Definitive rule: the author's reputation increases **only** when the review reaches `approved` (not at the initial submission). A reversal from approved (reject/delete) must be reconciled via recalculation so that the canon formula always stays correct. The calculation is event-driven, but a full recalculation guarantees correctness (section 11).

---

## 7. Tag Management

### 7.1 Purpose

Create and edit categorized tags, activate/deactivate them, and connect tags to review options and entities (vendor/event/collection).

### 7.2 List + form wireframe

```
┌─ مدیریت تگ‌ها ────────────────────────────────────────────[+ تگ جدید]┐
│ دسته:[همه ▾] وضعیت:[active ▾] 🔍[جستجو]                               │
│ ─────────────────────────────────────────────────────────────────────│
│ | نام (fa)     | slug        | tag_category      | فعال | تعداد استفاده│
│ | برگر         | burger      | cuisine           | ✅   | ۴۲           │
│ | دنج          | cozy        | vibe              | ✅   | ۱۱۸          │
│ | خوشمزه بود   | tasty       | review_sentiment  | ✅   | ۹۰۲          │
│ | فوتبال       | football    | occasion          | ✅   | ۳۳           │
│ | وای‌فای       | wifi        | feature           | ✅   | ۲۰۱          │
│ ─────────────────────────────────────────────────────────────────────│
│ ┌─ فرم تگ ─────────────────────────────────────────────┐             │
│ │ نام*: [برگر]   slug: [burger]   دسته*: [cuisine ▾]    │             │
│ │ فعال: [✅]   آیکن/رنگ (اختیاری): [ ]                   │             │
│ │ [استفاده به‌عنوان review option ✅]  ← این تگ در فرم ثبت ریویو نشان داده شود│
│ └──────────────────────────────────────────────────────┘             │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Tag Management" with a "[+ New tag]" button; filters for category [All ▾], status [active ▾], and a search box. Table columns: Name (fa), slug, tag_category, Active, Usage count. Sample rows: "برگر (Burger) | burger | cuisine | ✅ | 42"; "دنج (Cozy) | cozy | vibe | ✅ | 118"; "خوشمزه بود (It was tasty) | tasty | review_sentiment | ✅ | 902"; "فوتبال (Football) | football | occasion | ✅ | 33"; "وای‌فای (Wi-Fi) | wifi | feature | ✅ | 201". The "Tag form" box: Name* [برگر], slug [burger], Category* [cuisine ▾], Active [✅], Icon/color (optional); a checkbox "[Use as review option ✅] ← show this tag in the review submission form".)

### 7.3 Columns, filters, actions

#### List columns: Name (fa), `slug`, `tag_category` (cuisine/vibe/occasion/feature/review_sentiment — canon section 3), active/inactive, usage count (in vendor_tags + review_tags).
#### Filter/search: `tag_category`, active/inactive, search by name/slug.

| Action | side-effect | Access |
|---|---|---|
| Create tag | a new `tags` record with `tag_category`; audit | admin, super_admin |
| Edit | update name/slug/category/icon; audit | admin, super_admin |
| Activate/deactivate | an inactive tag does not appear in the selection forms (vendor/review) but existing relationships are preserved; audit | admin, super_admin |
| Connect to review options | the flag "show this tag in the review form" (especially `review_sentiment`); audit | admin, super_admin |

> Connections are made via the relational tables `vendor_tags`, `review_tags` and event/collection tagging (structure in [`05`](./05-database-schema-erd.md)). Deleting a heavily used tag is not recommended; deactivate it instead.

---

## 8. Event Management

### 8.1 Purpose

Create and edit an event attached to a vendor, set its type and time, activate/deactivate it, and set its image and description.

### 8.2 List + form wireframe

```
┌─ مدیریت ایونت‌ها ─────────────────────────────────────────[+ ایونت جدید]┐
│ نوع:[همه ▾] وضعیت:[active ▾] وندور:[▾] بازه:[آینده ▾] 🔍[جستجو]        │
│ ─────────────────────────────────────────────────────────────────────│
│ | عنوان         | نوع       | وندور     | شروع       | پایان      | وضعیت │
│ | شب فوتبال     | football  | کافه لمیز | ۱۴۰۵/۰۴/۲۸ ۲۱:۰۰ | ۲۳:۳۰ | active│
│ | مافیا جمعه    | mafia     | برگرلند   | ۱۴۰۵/۰۴/۲۹ ۲۰:۰۰ | ۲۴:۰۰ | active│
│ | منوی ویژه     | special_menu| دیار    | گذشته            | —     | ended │
│ ─────────────────────────────────────────────────────────────────────│
│ ┌─ فرم ایونت ──────────────────────────────────────────┐             │
│ │ عنوان*: [شب فوتبال]                                    │             │
│ │ وندور*: [🔍 کافه لمیز ▾]   نوع*: [football ▾]          │             │
│ │ شروع*: [📅 ۱۴۰۵/۰۴/۲۸ ۲۱:۰۰]  پایان: [۲۳:۳۰]          │             │
│ │ وضعیت: [active ▾]                                      │             │
│ │ تصویر: [🖼 آپلود]   توضیح: [────────────────]          │             │
│ └──────────────────────────────────────────────────────┘             │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Event Management" with a "[+ New event]" button; filters for type [All ▾], status [active ▾], vendor [▾], range [Upcoming ▾], and a search box. Table columns: Title, Type, Vendor, Start, End, Status. Sample rows: "Football Night | football | Cafe Lameez | 1405/04/28 21:00 | 23:30 | active"; "Friday Mafia | mafia | Burgerland | 1405/04/29 20:00 | 24:00 | active"; "Special Menu | special_menu | Diar | Past | — | ended". The "Event form" box: Title* [Football Night], Vendor* [🔍 Cafe Lameez ▾], Type* [football ▾], Start* [📅 1405/04/28 21:00], End [23:30], Status [active ▾], Image [🖼 Upload], Description.)

### 8.3 Columns, filters, actions

#### List columns: title, `event_type` (football/mafia/music/discount/occasion/special_menu/tasting/gathering — canon section 3), the attached vendor, `start_time`, `end_time`, `event_status`, count of user actions (interested/going/went).
#### Filter/search: type, status, vendor, time range ("current/upcoming/ended"), title search.

`event_status`: `draft` | `active` | `ended` | `cancelled` | `inactive` (canon section 3). The "current" display rule: `status='active' AND end_time >= now()` (canon section 4, clause 4).

| Action | transition | side-effect | Access |
|---|---|---|---|
| Create | — → `draft`/`active` | attaching to a vendor is mandatory; audit | admin, super_admin |
| Edit | no status change | update; audit | admin, super_admin |
| Publish/activate | `draft → active` | appears in public results and on the vendor page; audit | admin, super_admin |
| Deactivate | `active → inactive` | hidden from public; audit | admin, super_admin |
| Cancel | `active → cancelled` | a "Cancelled" label; notification to interested/going users (future); audit | admin, super_admin |
| End (manual) | `active → ended` | (usually automatic when `end_time` passes; manual is also possible); audit | admin, super_admin |

> Evaluation of the `event_goer` badge (5 events with a going/went action) is done by a background job; the admin only manages the event — the going/went action is on the user side.

---

## 9. Collection Management

### 9.1 Purpose

Create and edit curated collections, add/remove vendors, order them, activate/deactivate, and feature them on the homepage.

### 9.2 List + editor wireframe

```
┌─ مدیریت کالکشن‌ها ────────────────────────────────────[+ کالکشن جدید]┐
│ وضعیت:[active ▾]  featured:[همه ▾]  🔍[جستجو]                         │
│ ─────────────────────────────────────────────────────────────────────│
│ | عنوان              | slug          | تعداد وندور | فعال | featured  │
│ | بهترین کافه‌های دنج | cozy-cafes    | ۱۲          | ✅   | ⭐ بله    │
│ | جای دیت ولنجک      | velenjak-date | ۸           | ✅   | خیر       │
│ ─────────────────────────────────────────────────────────────────────│
│ ┌─ ویرایش: بهترین کافه‌های دنج ────────────────────────┐              │
│ │ عنوان*: [بهترین کافه‌های دنج]  slug: [cozy-cafes]      │              │
│ │ توضیح: [...]   کاور: [🖼]   فعال:[✅]  featured:[⭐✅]  │              │
│ │ ── وندورهای کالکشن (drag برای ترتیب، collection_vendors)──│           │
│ │  ☰ ۱. کافه لمیز        [حذف ×]                          │              │
│ │  ☰ ۲. کافه نقطه        [حذف ×]                          │              │
│ │  ☰ ۳. کافه مینیمال     [حذف ×]                          │              │
│ │  [+ افزودن وندور 🔍]                                    │              │
│ └────────────────────────────────────────────────────────┘            │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Collection Management" with a "[+ New collection]" button; filters for status [active ▾], featured [All ▾], and a search box. Table columns: Title, slug, Vendor count, Active, featured. Sample rows: "Best cozy cafes | cozy-cafes | 12 | ✅ | ⭐ Yes"; "Velenjak date spots | velenjak-date | 8 | ✅ | No". The "Edit: Best cozy cafes" box: Title* [Best cozy cafes], slug [cozy-cafes], Description [...], Cover [🖼], Active [✅], featured [⭐✅]; a "Collection vendors (drag to order, collection_vendors)" list: "☰ 1. Cafe Lameez [Remove ×]", "☰ 2. Cafe Noghte [Remove ×]", "☰ 3. Cafe Minimal [Remove ×]", and "[+ Add vendor 🔍]".)

### 9.3 Columns, filters, actions

#### List columns: title, `slug`, vendor count, active/inactive, featured (on the homepage), last update.
#### Filter/search: active/inactive, featured/not, title search.

| Action | side-effect | Access |
|---|---|---|
| Create collection | a `collections` record + slug; audit | admin, super_admin |
| Add vendor | a `collection_vendors` record with `sort_order` at the end; audit | admin, super_admin |
| Remove vendor | remove the relationship; audit | admin, super_admin |
| Order (drag) | update `sort_order` of all members (canon: `CollectionVendor` relationship + order); audit | admin, super_admin |
| Activate/deactivate | inactive hides it from public; audit | admin, super_admin |
| **Feature on homepage** | the `featured` flag; the collection is displayed on the homepage; audit | admin, super_admin |

> Recommendation: limit the number of simultaneously featured collections (e.g. at most 6) so the homepage does not get crowded — final decision in [`01`/PRD]. The display order of featured ones is also configurable via `sort_order`.

---

## 10. Report Management

### 10.1 Purpose

Handling user reports about content/places (`reports`), changing the handling status, jumping to the related entity, and applying corrections.

### 10.2 List + review wireframe

```
┌─ مدیریت گزارش‌ها ─────────────────────────────────────────────────────┐
│ entity:[همه ▾] reason:[همه ▾] وضعیت:[open ▾] مرتب:[قدیمی‌ترین ▾] 🔍[ ] │
│ ─────────────────────────────────────────────────────────────────────│
│ | entity_type | هدف         | reason         | گزارش‌دهنده | زمان | وضعیت │
│ | vendor      | کافه دیار #۸۸| closed_place   | حسین ن.    | ۵س   | open  │
│ | review      | #r_902       | inappropriate_review| سارا   | ۱ر   | in_progress│
│ | event       | شب فوتبال #۱۲ | wrong_event   | علی        | ۲ر   | open  │
│ ─────────────────────────────────────────────────────────────────────│
│ ┌─ بررسی گزارش #rep_77 ────────────────────────────────┐              │
│ │ entity: vendor «کافه دیار» (#۸۸)   reason: closed_place│             │
│ │ توضیح گزارش‌دهنده: «چند هفته‌ست تعطیله»                 │             │
│ │ [↗ باز کردن وندور #۸۸]  ← پرش و اعمال اصلاح            │              │
│ │ وضعیت: [open ▾ → in_progress / resolved / dismissed]  │              │
│ │ note: [ ─────────────────── ]   [ذخیره]               │              │
│ └────────────────────────────────────────────────────────┘            │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Report Management"; filters for entity [All ▾], reason [All ▾], status [open ▾], sort [Oldest ▾], and a search box. Table columns: entity_type, Target, reason, Reporter, Time, Status. Sample rows: "vendor | Cafe Diar #88 | closed_place | Hossein N. | 5h | open"; "review | #r_902 | inappropriate_review | Sara | 1d | in_progress"; "event | Football Night #12 | wrong_event | Ali | 2d | open". The "Review report #rep_77" box: entity: vendor «کافه دیار» (Cafe Diar) (#88), reason: closed_place; Reporter description: «چند هفته‌ست تعطیله» ("It's been closed for several weeks"); "[↗ Open vendor #88] ← jump and apply correction"; Status [open ▾ → in_progress / resolved / dismissed]; a note field and a "[Save]" button.)

### 10.3 Columns, filter/search

#### List columns: `report_entity_type` (vendor/review/event/collection/tag — canon), Target (link), `report_reason` (wrong_info/closed_place/wrong_address/wrong_tag/inappropriate_review/wrong_event/inappropriate_content), Reporter, `created_at`, `report_status`.
#### Filters: **entity_type**, **reason**, status (open/in_progress/resolved/dismissed), time range, "how many times this target has been reported" (count). Default sort FIFO; an option to sort by "the highest number of reports on a single target".

### 10.4 Actions, state transitions, side-effects

`report_status`: `open` | `in_progress` | `resolved` | `dismissed` (canon).

| Action | transition | side-effect | Access |
|---|---|---|---|
| Take / start handling | `open → in_progress` | (optional) assign to the current admin; audit | admin, super_admin |
| **Jump to entity** | no change | navigation to the vendor/review/event/... page to apply a correction; no logging | admin, super_admin |
| Resolve | `* → resolved` | usually accompanied by a corrective action on the entity (e.g. vendor `closed`, review `flagged`/`rejected`, address/tag correction); note recommended; **if the report was valid, +5 reputation points to the reporter** → a `reputation_ledger` row with `source_type='report_valid'`, `delta=+5` (canon formula: `valid_reports_count × 5`); audit. | admin, super_admin |
| Dismiss | `* → dismissed` | the report is invalid/duplicate; **no points are granted to the reporter**; note recommended; audit. | admin, super_admin |

> Definitive rule (canon section 4, clause 7): only a `report` that becomes valid (i.e. leads to a correction/a valid `resolved`) grants the reporter 5 points. `dismissed` grants no points. This prevents gaming with bogus reports. Points are granted only once per valid report (not per repeated resolve).

---

## 11. Reputation Management

### 11.1 Purpose

View each user's reputation and breakdown from `reputation_ledger`, run a full recalculation, and if needed apply a manual adjustment (super_admin only) with mandatory recording in the ledger and the audit log.

### 11.2 Reputation page (wireframe)

```
┌─ Reputation ──────────────────────────────────────────────────────────┐
│ 🔍 [جستجوی کاربر]   مرتب:[امتیاز ▾]                                    │
│ ─────────────────────────────────────────────────────────────────────│
│ | کاربر       | امتیاز | رتبه | منبع غالب          | آخرین تغییر        │
│ | سارا م.     | ۴۲۰   | #۱۲۴ | review_approved    | ۲ ساعت پیش         │
│ | علی ر.      | ۱۲۰   | #۸۹۰ | submission_approved| ۱ روز پیش          │
│ ─────────────────────────────────────────────────────────────────────│
│ (کلیک روی کاربر → همان tab «امتیاز/Ledger» بخش ۳.۵ با breakdown کامل)  │
└────────────────────────────────────────────────────────────────────────┘
```

(The wireframe above, in English: header "Reputation"; a "Search user" box and sort [Reputation ▾]. Table columns: User, Reputation, Rank, Dominant source, Last change. Sample rows: "Sara M. | 420 | #124 | review_approved | 2 hours ago"; "Ali R. | 120 | #890 | submission_approved | 1 day ago". Note: clicking a user → the same "Reputation/Ledger" tab from section 3.5 with the full breakdown.)

### 11.3 Breakdown from the Ledger
Displayed exactly as in section 3.5: the sum of the ledger's `delta`s grouped by `source_type` (review_approved / vote_received / submission_approved / report_valid / manual_adjust) and reconciled with the canon formula (section 4). The displayed reputation = `max(0, score)`.

### 11.4 Actions, side-effects, and access

| Action | What it does | side-effect | Access |
|---|---|---|---|
| **Recalculate (a single user)** | recounts the reputation from scratch based on real data (count of approved reviews, votes received, approved submissions, valid reports) and reconciles it with the ledger sum | if there is a discrepancy, a corrective `manual_adjust`/`recalc` row is recorded in the ledger so the sum equals the correct value; re-evaluation of badges; updating `rank` in the periodic job; audit (`reputation.recalculate`). Usually run as a BullMQ job (reference [`06`](./06-backend-architecture.md)). | admin, super_admin |
| **Recalculate (global/batch)** | recompute all users (costly) | only in a low-load window; background job; audit | **super_admin only** |
| **Manual Adjustment** | manually add/subtract reputation with an amount and a reason | 1) a `reputation_ledger` row with `source_type='manual_adjust'`, `delta` (positive or negative), `reason` **mandatory**, `created_by`=admin_id (canon section 6). 2) audit (`reputation.manual_adjust`) with before/after. 3) re-evaluation of badges. | **super_admin only** (canon section 3: "super_admin can manually adjust reputation") |

```
┌─ Manual Adjustment (super_admin) ─────────────┐
│ کاربر: سارا محمدی   امتیاز فعلی: ۴۲۰          │
│ مقدار تغییر (delta): [ -۵۰  ]  (+ یا −)        │
│ دلیل* (reason): [ پاک‌سازی رأی‌های اسپم ]      │
│ امتیاز پس از تغییر: ۳۷۰                        │
│ [ثبت تغییر] — ثبت در ledger + audit log        │
└────────────────────────────────────────────────┘
```

(The wireframe above, in English: title "Manual Adjustment (super_admin)"; User: Sara Mohammadi, Current reputation: 420; Change amount (delta): [ -50 ] (+ or −); Reason* (reason): [ پاک‌سازی رأی‌های اسپم ] ("Spam vote cleanup"); Reputation after change: 370; a "[Submit change]" button — recorded in the ledger + audit log.)

> Definitive rule: there is no other path to manually change reputation. Every manipulation goes through this path so that it is recorded in both `reputation_ledger` (transparency of the reputation reason) and `admin_audit_logs` (accountability). This is exactly why these two entities exist (canon section 6).

---

## 12. Shared Admin Patterns and Security Checklist

### 12.1 Purpose
Standardize recurring behavior across all pages: bulk actions, the moderation queue UX, pagination, and a reminder of the panel security checklist.

### 12.2 Bulk actions

- In lists that have bulk (users, vendors, reviews): a header checkbox "select all on the page" + a selected-count indicator + an action dropdown.
- Permitted bulk actions:
  - Reviews: group approve/reject (each triggers its own reputation side-effect; a group reject takes one shared note).
  - Vendors: change status / add tag in bulk.
  - Users: group suspend (group ban/soft-delete is **forbidden** — too sensitive, must be done one by one).
- **Each bulk item gets its own separate audit row** (not one row for the whole batch) so the audit trail is complete.
- Two-step confirmation (a confirm modal with a count) for destructive bulk actions.

### 12.3 Moderation queue UX (shared pattern)

- Default order FIFO (oldest first) so the SLA is respected.
- A "review-focus" view: a "Next ›" button after each decision opens the next item in the queue directly (moderation speed).
- Display enough context to decide without jumping (full text, tags, the user's reputation, the author's history).
- Collision prevention: when an admin opens an item, an "under review by X" indicator (optional soft-lock) so that two admins do not decide simultaneously.
- Keyboard shortcuts for approve/reject (to increase speed).

### 12.4 Pagination and performance
- Server-side pagination (cursor-based or offset) with a default size of 25/page, configurable up to 100.
- A total counter + page number; preserve the filter/search in the URL (bookmarkable/shareable between admins).
- Large lists (audit log, ledger) are cursor-based only.

### 12.5 Role summary (reminder)
- `user`: no access to the panel.
- `admin`: all moderation and content management + suspend + recalculate (a single user).
- `super_admin`: all of admin's permissions + ban/soft-delete + manual reputation adjustment + creating/managing admins + viewing the full audit log + global recalculate.

### 12.6 Panel security checklist (summary — full reference [`10`](./10-security-privacy-moderation.md))

- [ ] **RBAC in the backend** (not just the UI): every admin endpoint behind a guard based on `user_role`; enforcement of the `admin` vs `super_admin` level (section 1.4) on the server side.
- [ ] **Mandatory audit log** for every write via a backend interceptor (non-bypassable) — section 1.3.
- [ ] **Separate domain** `admin.jairo.app` with a strict CSP and headers; the option of IP allowlist/VPN-gating (decision in [`10`](./10-security-privacy-moderation.md)).
- [ ] **Short-lived session and re-auth** for sensitive actions (ban, manual adjustment, role change) — step-up auth.
- [ ] **Masking of sensitive data** (phone number) by default; full disclosure = an auditable event.
- [ ] **Rate-limit and throttle** on write actions (to prevent abuse/mass error).
- [ ] **Soft delete only** for canon entities (section 4, clause 6); hard delete is only the retention process.
- [ ] **Environment separation** (Production/Staging) with a visual indicator to prevent a mistaken action on production.
- [ ] **Principle of least privilege**: a new admin is `admin` by default (not super_admin); promotion only by a super_admin and with audit.
- [ ] **Periodic review** of the admin list and the audit log (policy in [`10`](./10-security-privacy-moderation.md)).

---

> End of document 08. Every open decision (such as the exact ban-on-reviews policy, the featured-collection cap, or panel IP-gating) is listed in [`12-open-questions-decisions.md`](./12-open-questions-decisions.md), and the security/moderation details are finalized in [`10-security-privacy-moderation.md`](./10-security-privacy-moderation.md).
