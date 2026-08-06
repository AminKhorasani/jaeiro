# 04 — Jairo Design System (MVP)

> Purpose of this document: to define an **initial, implementable Design System** for the Jairo web app — with real tokens (hex, sizes, spacing), ready for direct implementation with **Tailwind CSS (RTL)** and **Next.js 14 App Router** (technical decisions: section 5 canon). Every visual decision here must be consistent with `00-shared-conventions.md` (especially section 7 tone and the enums of section 3). Technical names, tokens, and classes are in English; the UI and microcopy are in Persian and RTL. Components and their states come from the wireframes (`03-wireframes.md`), and the architecture/folder structure and token implementation are followed up in (`07-frontend-architecture.md`).

Version: `v1.0 (MVP)` — scope: Tehran only — mode: Light (with Dark mode readiness) — tone: polite, friendly, casual (section 7 canon).

**Frequently referenced canonical sources:** enums (section 3 canon) · business rules (section 4) · tone (section 7) · stack: Tailwind RTL plugin + Next.js + Neshan Maps (section 5).

---

## Table of Contents

1. [Product Personality and Tone of Voice](#1-product-personality-and-tone-of-voice)
2. [Typography](#2-typography)
3. [Color System](#3-color-system)
4. [Spacing / Grid / Radius / Shadow / Breakpoints](#4-spacing--grid--radius--shadow--breakpoints)
5. [Component Library](#5-component-library)
6. [State Patterns (Empty / Error / Loading)](#6-state-patterns)
7. [RTL Design Considerations](#7-rtl-design-considerations)
8. [Accessibility](#8-accessibility)
9. [Mobile UX](#9-mobile-ux)
10. [Appendix: Tailwind token map](#10-appendix--tailwind-config-token-map)

---

## 1. Product Personality and Tone of Voice

### 1.1 Brand Personality

Per section 7 canon, Jairo talks like **a foodie friend who knows Tehran well**. Four pillars of personality:

| Pillar | What it means in the UI | What it does NOT mean |
|---|---|---|
| **Warm (صمیمی)** | polite, casual Persian; second-person singular; emojis used sparingly and appropriately | a dry, bureaucratic tone; cold, formal "you" (plural) |
| **Practical (کاربردی)** | short, action-oriented buttons; announcing the result instead of explaining the process | long texts, technical jargon |
| **Trustworthy (قابل‌اعتماد)** | transparency about moderation/scoring; realistic promises ("once it's approved") | exaggeration, instant promises, fake urgency |
| **Candid (کمی بی‌تعارف)** | frank but kind: «این شماره درست به‌نظر نمی‌رسه 🤔» (This number doesn't look right 🤔) | insults, belittling, negativity toward the vendor/user |

**Absolute red line (canon 7):** never insulting, demeaning, or negative toward a vendor or user. Even in empty/error states, the tone stays positive and solution-oriented.

### 1.2 Writing Rules

- **Person:** casual second-person singular («تجربه‌ت رو ثبت کن» — Log your experience), not formal "you" («شما»).
- **Button verbs:** imperative, short, no period. («ذخیره» — Save, «ثبت تجربه» — Log experience, «بریم» — Let's go).
- **Emoji:** at most one per message, only for warmth/confirmation (🎉 🙌 🔖 🧭 🤔). No emoji on primary buttons (except an icon next to the text).
- **Numbers and dates:** **Persian** digits in the UI (`۱۲۳`), **Jalali (Persian)** dates. In the DB/API, everything is ISO/Gregorian/UTC (canon 7). Details in [section 2.5](#25-persian-digits-and-the-number-rule-in-the-ui) and [7.4](#74-numbers-dates-and-digit-direction).
- **No italics** in Persian ([2.4](#24-persian-typography-notes)).

### 1.3 Microcopy Library (the real reference)

These tables are the canonical source for UI text; every component references them. The texts are consistent with the flows in `02-user-flows-ux.md`.

#### Buttons / CTAs

| context | button text |
|---|---|
| Log experience (Review CTA) | `ثبت تجربه‌ی من` (Log my experience) |
| Save a vendor | `ذخیره` (Save) / (after saving) `ذخیره شد` (Saved) |
| Want to go | `می‌خوام برم` (I want to go) |
| Went | `رفتم` (I went) |
| Helpful vote | `مفید بود` (Helpful) / not helpful: `مفید نبود` (Not helpful) |
| Add a vendor | `جایی رو می‌شناسی که نیست؟ اضافه‌ش کن` (Know a place that's missing? Add it) |
| Event | `علاقه‌مندم` (Interested) · `میرم` (Going) · `رفتم` (Went) |
| Save a collection | `ذخیره‌ی کالکشن` (Save collection) |
| Form continue | `ادامه` (Continue) / `بعدی` (Next) / `قبلی` (Previous) |
| Send OTP | `ادامه` (Continue) / on the code screen: `تأیید` (Confirm) · `ارسال مجدد` (Resend) |
| onboarding skip | `فعلاً نه` (Not now) / `رد شو` (Skip) |
| onboarding end | `تمام شد، بزن بریم!` (All done, let's go!) |
| chatbot | `بفرست` (Send) |

#### Errors

| situation | text |
|---|---|
| Invalid phone number | `این شماره درست به‌نظر نمی‌رسه 🤔` (This number doesn't look right 🤔) |
| Wrong OTP | `کد درست نیست، دوباره چک کن` (The code is wrong, check it again) |
| Expired OTP | `کد منقضی شد — یه کد جدید بگیر` (The code expired — get a new one) |
| rate-limit | `یه‌کم زیاد تلاش کردی؛ چند دقیقه دیگه امتحان کن` (You've tried a bit too many times; try again in a few minutes) |
| Network down | `اینترنتت قطع شده انگار` (Looks like your internet is down) |
| Action submission error (save/vote) | `نشد ثبت بشه، دوباره بزن` (It couldn't be saved, tap again) |
| Review submission error | `ثبت نشد؛ نگران نباش، نوشته‌هات هست — دوباره بزن` (It wasn't submitted; don't worry, your writing is safe — tap again) |
| Account blocked | `حساب شما موقتاً غیرفعاله. با پشتیبانی در ارتباط باش.` (Your account is temporarily deactivated. Get in touch with support.) |
| Voting on your own review (tooltip) | `به تجربه‌ی خودت نمی‌تونی رأی بدی` (You can't vote on your own experience) |
| Entity gone | `این تجربه دیگه در دسترس نیست` (This experience is no longer available) |

#### Empty States

| page | text | CTA |
|---|---|---|
| Vendor with no reviews | `هنوز کسی اینجا تجربه ثبت نکرده — اولین نفر باش!` (No one has logged an experience here yet — be the first!) | `ثبت تجربه‌ی من` (Log my experience) |
| Vendor with no menu | `منو هنوز ثبت نشده` (The menu hasn't been added yet) | (for [R]) link to suggest a correction |
| Profile with no reviews | `هنوز تجربه‌ای ثبت نکردی` (You haven't logged any experiences yet) | `ثبت اولین تجربه` (Log your first experience) |
| My suggestions empty | `هنوز جایی پیشنهاد ندادی — اولین کشفت رو ثبت کن!` (You haven't suggested any place yet — log your first discovery!) | `افزودن وندور` (Add a vendor) |
| Empty event list | `الان ایونت فعالی نداریم؛ بعداً سر بزن` (We have no active events right now; check back later) | suggestion of a related collection |
| Collection under construction | `این کالکشن داره تکمیل می‌شه — بعداً سر بزن` (This collection is being completed — check back later) | — |
| Saved collections empty | `هنوز کالکشنی ذخیره نکردی` (You haven't saved any collection yet) | discover collections |
| Empty search result | `چیزی پیدا نشد — شاید جای موردنظرت هنوز ثبت نشده؟` (Nothing found — maybe the place you're after hasn't been added yet?) | `افزودن وندور` (Add a vendor) |
| Home with no featured | `جاهای محبوب تهران` (Tehran's popular places) (fallback) | `اولین تجربه‌ت رو ثبت کن` (Log your first experience) / `عضو شو و شروع کن` (Sign up and get started) |
| Empty chatbot input | (suggested chips) `جای دیت می‌خوام` (I want a date spot) · `کافه‌ی دنج` (A cozy café) · ... | — |

#### Toasts (success / info)

| event | text |
|---|---|
| Saved | `ذخیره شد که گمش نکنی` (Saved so you don't lose it) |
| Vote recorded | `رأیت ثبت شد ✅` (Your vote was recorded ✅) |
| Review submitted (pending) | `تجربه‌ت ثبت شد! 🙌 بعد از یه بررسی کوتاه منتشر می‌شه.` (Your experience was submitted! 🙌 It'll be published after a quick review.) |
| Submission recorded | `ممنون! 🙏 پیشنهادت رو بررسی می‌کنیم. اگه تأیید شه، امتیاز می‌گیری.` (Thanks! 🙏 We'll review your suggestion. If it's approved, you'll earn points.) |
| Review approved (feedback) | `تجربه‌ت تأیید شد و +۱۰ امتیاز گرفتی! 🎉` (Your experience was approved and you got +10 points! 🎉) |
| New badge | `نشانِ «{name}» رو گرفتی! 🎉` (You earned the «{name}» badge! 🎉) |
| Profile completed | `🎉 پروفایلت کامل شد و نشانِ «تازه‌وارد» گرفتی!` (🎉 Your profile is complete and you earned the «Newcomer» badge!) |
| Report submitted | `ممنون که گزارش دادی 🙏 بررسی می‌کنیم.` (Thanks for reporting 🙏 We'll look into it.) |
| Resume pending action | `اون کاری که می‌خواستی انجام بدیم؟` (That thing you wanted us to do?) |

---

## 2. Typography

### 2.1 Font choice: **Vazirmatn**

Primary UI font: **Vazirmatn** (وزیرمتن).

**Reasoning for the choice (against the alternatives):**

| Font | Advantage | Why chosen/rejected |
|---|---|---|
| **Vazirmatn** ✅ | OFL (free and fully open for commercial use), self-host with no license worries, Variable font (weights 100–900), full support for Persian + Latin digits, clean rendering on the web, actively maintained | **MVP choice**: zero license risk, manageable size with subsetting, consistent with self-hosting on ArvanCloud CDN |
| Yekan Bakh | very readable and modern | commercial license (cost and restrictions) → a risk for the MVP |
| IRANSansX | a common market standard in Iran | commercial license / legal ambiguity for general web use |

> **Decision:** Vazirmatn was chosen for its **license freedom (OFL)**, being a **Variable font** (one file for all weights), and its **high readability at small UI sizes**. In phase 2, if the brand budget allows, Yekan Bakh could be layered in for headings (this is referenced in `12-open-questions`).

**Implementation (self-host, not an external CDN — reliability in Iran):**

```css
@font-face {
  font-family: "Vazirmatn";
  src: url("/fonts/Vazirmatn[wght].woff2") format("woff2-variations");
  font-weight: 100 900;       /* variable */
  font-display: swap;
  font-named-instance: "Regular";
}

:root { --font-sans: "Vazirmatn", "Segoe UI", Tahoma, system-ui, sans-serif; }
html[dir="rtl"] { font-family: var(--font-sans); }
```

In Next.js it's loaded with `next/font/local` (details in `07-frontend-architecture.md`). Load only the Persian + Latin + digits subset.

### 2.2 Font Weights

| role | weight | Tailwind |
|---|---|---|
| body text, caption | `400` Regular | `font-normal` |
| light emphasis, form label, secondary button | `500` Medium | `font-medium` |
| primary button, card title, CTA | `600` SemiBold | `font-semibold` |
| main page heading, large score number | `700` Bold | `font-bold` |

> In Persian, very thin weights (`100–300`) are avoided for body text; readability drops on low-quality screens.

### 2.3 Type Scale

A scale with a ~1.25 ratio (a soft Major Third), base `16px`. **line-height in Persian is more generous** than in Latin (because of the elongation of letters and the marks above/below such as «ﻑ», «ﻥ», and dots) — at least `1.6` for body text.

| token | font-size | line-height | default weight | usage |
|---|---|---|---|---|
| `text-display` | `36px` / 2.25rem | `1.35` (≈49px) | 700 | home page hero title |
| `text-h1` | `28px` / 1.75rem | `1.4` (≈39px) | 700 | page title (Vendor name) |
| `text-h2` | `24px` / 1.5rem | `1.45` (≈35px) | 700 | section title |
| `text-h3` | `20px` / 1.25rem | `1.5` (≈30px) | 600 | large card title |
| `text-lg` | `18px` / 1.125rem | `1.6` (≈29px) | 500 | lead paragraph, card title |
| `text-base` | `16px` / 1rem | `1.7` (≈27px) | 400 | default body text, review text |
| `text-sm` | `14px` / 0.875rem | `1.65` (≈23px) | 400 | secondary text, label, small button text |
| `text-xs` | `12px` / 0.75rem | `1.6` (≈19px) | 400 | caption, tag, timestamp, badge text |
| `text-2xs` | `11px` / 0.6875rem | `1.5` | 500 | counter on an icon, overline |

**Rules:**
- Body and review text never go below `14px` (Persian readability).
- Headings get no `tracking` (letter-spacing); Persian is sensitive to letter spacing and the elongation breaks. If needed, apply it only to **Latin/numbers**.
- Maximum line length for body text: `~70ch` / `max-w-prose` for readability.

### 2.4 Persian Typography Notes

- **Half-space (ZWNJ, `‌` U+200C):** mandatory in compounds («می‌خوام» — I want, «ذخیره‌شده» — saved, «به‌روزرسانی» — update). Observe it in all fixed UI text and microcopy; in user input, support it too where possible via the keyboard/normalization. **Never** replace the half-space with a regular space.
- **No italics:** Persian has no natural italic form; `font-style: italic` is forbidden. For emphasis, use a **heavier weight** (`font-medium`/`font-semibold`) or color.
- **No decorative underline:** underline is only for inline links within text. CTAs and nav have no underline.
- **Spacing:** one space between a number and a Persian unit («۱۲ نفر» — 12 people, «۳ ریویو» — 3 reviews). No space between a number and the percent sign («۸۰٪» — 80%). Persian punctuation marks (`،` `؛` `؟`) instead of Latin ones.
- **Kashida (elongation):** disabled; we do not use Persian `text-align: justify` with kashida in the MVP (rendering complexity). Text is `text-align: start` (right in RTL).
- **Persian digits in the UI, Latin in technical fields:** a mobile number in an input may be typed in Latin, but the display of counters/score/date is Persian ([2.5](#25-persian-digits-and-the-number-rule-in-the-ui)).
- **Line breaking:** `word-break: normal`; Persian words must not break in the middle. For long Latin URLs/tokens, use `overflow-wrap: anywhere` only on that element.

### 2.5 Persian Digits and the Number Rule in the UI

- **Display (UI):** all visible numbers use Persian digits (`۰۱۲۳۴۵۶۷۸۹`) and Jalali dates. A shared util `toFaDigits()` / `formatFaNumber()` in the frontend (location: `07-frontend-architecture.md`).
- **Input:** the user may type in either digit set; on submit it is normalized to ASCII (mobile number, OTP).
- **Data (DB/API):** always ASCII/ISO/UTC (canon 7). Conversion happens only at the display layer.
- **Helper CSS:** Vazirmatn's default `font-feature-settings` renders Persian digits correctly; to ensure consistency, we render numbers as a Persian-converted string rather than relying solely on the font.

---

## 3. Color System

A palette centered on **warmth and appetite (warm/appetizing)** fitting the food domain, plus a cool accent for trust/secondary actions. Default mode is **Light**; the tokens are named so that for **Dark mode** (a near phase) only the value mapping changes, not the name.

> All colors are defined as **CSS variables** and Tailwind connects to them via `rgb(var(--...))` so that dark mode and the opacity utility work ([section 10](#10-appendix--tailwind-config-token-map)).

### 3.1 Brand / Primary — "Foodie Orange" (Saffron-Tomato Warm)

The main brand color: a warm orange, reminiscent of fire, spice, and appetite — but not an alarm red.

| token | hex | usage |
|---|---|---|
| `primary-50` | `#FFF4ED` | very light tint background, surface hover |
| `primary-100` | `#FFE6D5` | active chip background, badge bg |
| `primary-200` | `#FFC9A8` | soft border, light hover state |
| `primary-300` | `#FFA876` | — |
| `primary-400` | `#FF8642` | primary button hover |
| **`primary-500`** | **`#F2620E`** | **base brand color** (primary button, link, focus) |
| `primary-600` | `#D6500A` | primary button active/pressed |
| `primary-700` | `#B03F07` | primary text on a light background (high contrast) |
| `primary-800` | `#8A3206` | — |
| `primary-900` | `#5C2104` | dark surfaces (future) |

> **Contrast:** white text on `primary-500` (#F2620E) gives a `~4.2:1` ratio — acceptable for `text-sm`+ text and buttons (AA for large/UI text). For `primary` text on white, use `primary-700` (AA contrast). (Details in [section 8](#8-accessibility).)

### 3.2 Secondary — "Trust/Freshness Green" (Herb Green)

For positive secondary actions, the "went/visited" state, and a sense of freshness.

| token | hex | usage |
|---|---|---|
| `secondary-50` | `#ECFDF5` | mild success bg |
| `secondary-100` | `#D1FAE5` | `visited` chip, badge |
| `secondary-400` | `#34C77B` | hover |
| **`secondary-500`** | **`#13A65B`** | "went" state, positive secondary button |
| `secondary-600` | `#0E8A4B` | active / text on white |
| `secondary-700` | `#0A6B3A` | high-contrast text |

### 3.3 Accent — "Map/Discovery Blue" (Discovery Blue)

For informational links, the map state, interactive non-primary elements, and info.

| token | hex | usage |
|---|---|---|
| `accent-50` | `#EEF6FF` | info bg |
| `accent-100` | `#D6E9FF` | — |
| `accent-400` | `#4D9BF5` | hover |
| **`accent-500`** | **`#1C7DE8`** | map pin, secondary link, "current/active" element |
| `accent-600` | `#1563C2` | active |
| `accent-700` | `#0F4A93` | high-contrast text |

### 3.4 Semantic Colors

Each has three shades: `bg` (mild state background), `base` (icon/border/text on light), `strong` (high-contrast text).

| role | bg | base | strong | usage |
|---|---|---|---|---|
| **success** | `#ECFDF5` | `#13A65B` | `#0A6B3A` | confirmation toast, approved, "went" |
| **warning** | `#FFFBEB` | `#E5A100` | `#92660A` | needs_more_info, pending, mild warning |
| **error** / danger | `#FEF2F2` | `#E23B3B` | `#A11A1A` | form error, rejected, danger button |
| **info** | `#EEF6FF` | `#1C7DE8` | `#0F4A93` | notification, tip, coming-soon |

> success is from the same `secondary` family (consistency); info is from the same `accent`.

### 3.5 Neutral / Gray (warm grays)

A slightly warm gray (with a very mild brown undertone) so it stays in harmony with the brand orange and doesn't look cold/clinical.

| token | hex | usage |
|---|---|---|
| `neutral-0` | `#FFFFFF` | card surface, modal |
| `neutral-50` | `#FAF8F6` | main page background (canvas) |
| `neutral-100` | `#F2EFEC` | secondary background, skeleton base |
| `neutral-200` | `#E6E1DC` | border, divider |
| `neutral-300` | `#D2CAC2` | stronger border, disabled border |
| `neutral-400` | `#A9A097` | placeholder, inactive icon |
| `neutral-500` | `#8A8077` | helper text (caption) |
| `neutral-600` | `#6B6258` | secondary text |
| `neutral-700` | `#4A433B` | lighter body text |
| `neutral-800` | `#2E2A24` | main body text |
| `neutral-900` | `#1A1713` | heading text, high-emphasis |

### 3.6 Background & Surfaces (Light)

| token | value | usage |
|---|---|---|
| `bg-canvas` | `neutral-50` (#FAF8F6) | overall app background |
| `bg-surface` | `neutral-0` (#FFFFFF) | card, sheet, modal, navbar |
| `bg-surface-raised` | `#FFFFFF` + shadow-md | floating elements (FAB, dropdown) |
| `bg-subtle` | `neutral-100` (#F2EFEC) | distinct section, input bg |
| `bg-overlay` | `rgba(26,23,19,0.55)` | modal/bottom-sheet backdrop background |
| `border-default` | `neutral-200` (#E6E1DC) | general border |
| `border-strong` | `neutral-300` (#D2CAC2) | emphasis border, input focus-ring base |
| `text-primary` | `neutral-900` | main text |
| `text-secondary` | `neutral-600` | secondary text |
| `text-muted` | `neutral-500` | caption/placeholder |
| `text-on-primary` | `#FFFFFF` | text on the primary button |

### 3.7 Dark Mode Readiness (implementation note)

- Strategy: `class="dark"` on `<html>` (Tailwind `darkMode: 'class'`). The tokens are CSS variables; in `.dark` only the value of `--bg-canvas`, `--bg-surface`, `--text-*`, `--border-*`, and the semantic shades changes — **the token names and component classes stay fixed**.
- Suggested dark mapping (a near phase, not active in the MVP): `bg-canvas → #14110E`, `bg-surface → #1E1A16`, `border-default → #332E28`, `text-primary → #F5F1EC`, `primary-500` a bit lighter (`#FF7A33`) for contrast on dark.
- In the MVP only Light is active; but the tokens and structure must be written dark-ready so phase 2 needs no refactor.

### 3.8 Status → Color Mapping

These tables are the color reference for each status/tag enum (canon section 3).

#### review_status / vendor_submission_status / report_status / event_status (Status Badge)

| status (enum) | semantic color | bg | text | sample Persian label |
|---|---|---|---|---|
| `pending` | warning | `#FFFBEB` | `#92660A` | «در انتظار تأیید» (Pending approval) |
| `approved` / `active` / `resolved` | success | `#ECFDF5` | `#0A6B3A` | «تأییدشده» (Approved) / «جاری» (Ongoing) |
| `rejected` / `cancelled` | error | `#FEF2F2` | `#A11A1A` | «رد شد» (Rejected) / «لغو شد» (Cancelled) |
| `flagged` | warning (strong) | `#FFF4ED` | `#B03F07` | «گزارش‌شده» (Flagged) |
| `needs_more_info` | info | `#EEF6FF` | `#0F4A93` | «نیاز به اطلاعات بیشتر» (Needs more info) |
| `duplicate` | neutral | `#F2EFEC` | `#6B6258` | «تکراری» (Duplicate) |
| `ended` / `closed` / `inactive` / `archived` / `dismissed` / `deleted` | neutral | `#F2EFEC` | `#6B6258` | «تمام‌شده» (Ended) / «تعطیل» (Closed) / «بسته» (Closed) |
| `draft` | neutral (outline) | transparent + border | `#6B6258` | «پیش‌نویس» (Draft) |
| `open` (report) | info | `#EEF6FF` | `#0F4A93` | «باز» (Open) |
| `in_progress` | warning | `#FFFBEB` | `#92660A` | «در حال بررسی» (In progress) |

#### tag_category → Chip color (canon 3 `tag_category`)

Each tag category has a specific color so the user can recognize it quickly:

| `tag_category` | tint color | hex bg | hex text/border | example |
|---|---|---|---|---|
| `cuisine` (cuisine type) | primary tint | `#FFE6D5` | `#B03F07` | burger, pizza, coffee |
| `vibe` (atmosphere) | accent tint | `#D6E9FF` | `#0F4A93` | cozy, busy, luxe |
| `occasion` (occasion) | purple tint | `#EDE7FF` | `#5B3CC4` | date, football, mafia |
| `feature` (amenities) | neutral tint | `#F2EFEC` | `#4A433B` | Wi-Fi, parking, outdoor space |
| `review_sentiment` (review sentiment) | green/red based on polarity | positive `#D1FAE5`/`#0A6B3A` · negative `#FEF2F2`/`#A11A1A` · neutral `#FFE6D5`/`#B03F07` | «خوشمزه بود» (It was tasty — positive), «گرون بود» (It was pricey — negative), «دوباره می‌رم» (I'll go again — positive) |

> For `review_sentiment`, the tag's polarity (positive/negative/neutral) is specified in the tag data; the UI takes the color from the polarity. If no polarity is defined → neutral (primary tint). This is referenced in `05-database-schema-erd.md` (adding a `polarity` field to the tag if approved — recorded in `12-open-questions`).

> One additional mapping color: `purple-500 = #5B3CC4` is solely for occasion chips (outside the main triad, serving a categorization role).

---

## 4. Spacing / Grid / Radius / Shadow / Breakpoints

### 4.1 Spacing scale (4px base)

Aligned with the Tailwind default (`1 = 4px`). Disciplined use of these steps:

| token | px | common usage |
|---|---|---|
| `space-1` | 4 | icon-and-text gap, small chip padding |
| `space-2` | 8 | gap inside a button, vertical padding of a small input |
| `space-3` | 12 | inner padding of a chip/badge |
| `space-4` | 16 | default card padding, gap between form items |
| `space-5` | 20 | — |
| `space-6` | 24 | section padding, gap between cards |
| `space-8` | 32 | spacing between page sections |
| `space-12` | 48 | large spacing, top padding of a form page |
| `space-16` | 64 | hero spacing |

- **Minimum tap target:** `44×44px` (canon a11y, [section 8](#8-accessibility) and [9](#9-mobile-ux)).
- Mobile content gutter: `space-4` (16px) from the edge. Desktop: `space-6`.

### 4.2 Grid & Container

Mobile-first. Container width and card column counts:

| breakpoint | container max-w | vendor/collection card columns | gutter |
|---|---|---|---|
| base (mobile) | `100%` (padding 16) | 1 (full-width card or horizontal slider) | 16px |
| `sm` ≥640 | `640px` | 2 | 16px |
| `md` ≥768 | `768px` | 2–3 | 24px |
| `lg` ≥1024 | `1024px` | 3 | 24px |
| `xl` ≥1280 | `1200px` | 4 | 24px |

- Home sections on mobile use **horizontal scroll** (horizontal carousel) with snap; on desktop, a grid.
- Vendor/Collection page on desktop: two columns (content + map/sticky action sidebar); on mobile, a single column with a sticky action bar at the bottom.

### 4.3 Border Radius

Soft and friendly (in harmony with the warm personality), but not fully rounded.

| token | px | usage |
|---|---|---|
| `radius-sm` | 6 | chip, tag, small input |
| `radius-md` | 10 | input, button |
| `radius-lg` | 14 | card |
| `radius-xl` | 20 | modal, bottom-sheet (top corners only), hero |
| `radius-full` | 9999 | avatar, numeric badge, FAB, toggle pill |

### 4.4 Shadow / Elevation

Shadows are soft and warm (a neutral-900 undertone with low opacity), not a cold blue.

| token | value | usage |
|---|---|---|
| `shadow-xs` | `0 1px 2px rgba(26,23,19,0.06)` | input, subtle divider |
| `shadow-sm` | `0 1px 3px rgba(26,23,19,0.08), 0 1px 2px rgba(26,23,19,0.04)` | card in its normal state |
| `shadow-md` | `0 4px 12px rgba(26,23,19,0.10)` | card hover, dropdown, FAB |
| `shadow-lg` | `0 12px 28px rgba(26,23,19,0.14)` | modal, bottom-sheet |
| `shadow-focus` | `0 0 0 3px rgba(242,98,14,0.35)` | focus ring (primary) — [section 8](#8-accessibility) |

### 4.5 Breakpoints (mobile-first)

| name | min-width | note |
|---|---|---|
| `base` | 0 | default; everything is designed for mobile first |
| `sm` | 640px | large phablet / landscape phone |
| `md` | 768px | tablet — where the bottom-nav can turn into a top-nav |
| `lg` | 1024px | small desktop |
| `xl` | 1280px | desktop |

- **bottom-nav** only `< md`; from `md` up it turns into a horizontal nav at the top of the page ([section 9](#9-mobile-ux)).

### 4.6 z-index scale

| token | value | layer |
|---|---|---|
| `z-base` | 0 | content |
| `z-sticky` | 10 | sticky action bar, sticky header |
| `z-bottomnav` | 30 | bottom navigation |
| `z-dropdown` | 40 | menu/dropdown |
| `z-overlay` | 50 | modal/sheet backdrop |
| `z-modal` | 60 | modal / bottom-sheet |
| `z-toast` | 70 | toast (above everything) |

### 4.7 Motion / Transition

| token | value | usage |
|---|---|---|
| `duration-fast` | `120ms` | hover, button color |
| `duration-base` | `200ms` | toggle, chip select |
| `duration-slow` | `300ms` | bottom-sheet slide, modal |
| easing | `cubic-bezier(0.2, 0.8, 0.2, 1)` | default (natural) |

> All transitions respect `prefers-reduced-motion` ([section 8](#8-accessibility)).

---

## 5. Component Library

For each component: **Anatomy** (parts) · **States** (default/hover/active/disabled/loading and special states) · **Usage** (use and rules). All are RTL-aware and mobile-first. Props/variant names are in English. Components are tied to the flows in `02-user-flows-ux.md` and the wireframes in `03-wireframes.md`.

> **Shared contract:** every interactive component must have a focus ring (`shadow-focus`), a tap target ≥44px, and accessible states (aria) ([section 8](#8-accessibility)). Gated actions (🔒) in Guest mode are clickable but open the AuthModal (canon return-to-action), they are not disabled.

### 5.1 Buttons

**Variants:** `primary` · `secondary` · `ghost` · `danger` (+ sizes `sm`/`md`/`lg` and `icon-only`).

**Anatomy:** `[ optional icon (right side in RTL) | label | optional trailing icon ]` — padding, radius-md, font-semibold.

| variant | bg | text | border | hover | active | disabled |
|---|---|---|---|---|---|---|
| **primary** | `primary-500` #F2620E | `#FFFFFF` | — | bg `primary-400` | bg `primary-600` | bg `neutral-200`, text `neutral-400` |
| **secondary** | `neutral-0` | `primary-700` | `border-strong` #D2CAC2 | bg `primary-50` | bg `primary-100` | text `neutral-400`, border `neutral-200` |
| **ghost** | transparent | `neutral-800` | — | bg `neutral-100` | bg `neutral-200` | text `neutral-400` |
| **danger** | `#E23B3B` | `#FFFFFF` | — | `#cf2f2f` | `#A11A1A` | bg `neutral-200`, text `neutral-400` |

**Sizes:** `sm` height 36px / `text-sm`; `md` (default) height 44px / `text-base`; `lg` height 52px / `text-lg` (main mobile CTAs, full-width).

**Special states:**
- **loading:** the label is replaced with or accompanied by a spinner; the button is `aria-busy="true"`, non-clickable, fixed width (no jump). Optional text «یه لحظه...» (Just a sec...).
- **focus:** `shadow-focus` (all variants).
- **icon-only:** always a Persian `aria-label` (e.g. «ذخیره» — Save).

**Usage:** at most one `primary` per page as the main action. Mobile form CTAs: `lg`, full-width, sticky at the bottom. The danger button is only for destructive delete/report with confirmation.

### 5.2 Tags / Chips

Two types: **Tag** (display, read-only, color based on `tag_category`) and **Chip** (selectable/filter, stateful).

**Anatomy:** `[ category color dot (optional) | label | × or ✓ icon (in the removable/selectable state) ]` — radius-sm, `text-xs`/`text-sm`, padding `space-1 space-3`.

**Tag (display) — color from [3.8](#38-status--color-mapping):**
- `cuisine`: bg `#FFE6D5` / text `#B03F07`
- `vibe`: bg `#D6E9FF` / text `#0F4A93`
- `occasion`: bg `#EDE7FF` / text `#5B3CC4`
- `feature`: bg `#F2EFEC` / text `#4A433B`
- `review_sentiment`: based on polarity (positive green / negative red / neutral orange)

**Chip (selectable) States:**
| state | style |
|---|---|
| default | bg `neutral-0`, border `border-default`, text `neutral-700` |
| hover | bg `neutral-50`, border `border-strong` |
| selected | bg `primary-100`, border `primary-500`, text `primary-700`, ✓ icon |
| disabled | bg `neutral-100`, text `neutral-400` |
| loading (in onboarding/multi-select) | opacity 0.6 + tiny spinner |

**Usage:**
- Discovery filters (occasion/vibe/type), onboarding interests (multi-select), review tags (`review_sentiment`, multi-select), review experience type (single-select).
- A single-select chip (radio-like) for `review_experience_type`; multi-select for interests and review_sentiment.
- In RTL, the ✓/× icon sits on the left side of the chip (the logical end).

### 5.3 Card (general / Base)

The base of all the specialized cards. **Anatomy:** `surface (radius-lg, shadow-sm, bg-surface) → [media optional] → body (padding space-4) → footer/actions optional`.

**States:** default (shadow-sm) · hover (shadow-md + a slight scale 1.0→ no scale, shadow only; the whole card is clickable via `<a>`/`role=link`) · pressed (shadow-sm) · loading (skeleton, [section 6](#6-state-patterns)).

**Usage:** each card has one main click target (a link to the entity page); secondary actions (save/❤) inside the card use `stopPropagation`.

### 5.4 Vendor Card

**Anatomy:**
```
┌─────────────────────────────────────┐
│ [hero image 16:9]      [♡ save 🔒]   │  ← save icon floats in the top-left corner (RTL)
│                                       │
│ نام وندور            [type badge]     │  ← text-lg semibold + vendor_type
│ ⭐ ۴٫۵ (۱۲ تجربه)    · محله           │  ← average score + count + neighborhood
│ [tag cuisine] [tag vibe] [+۲]         │  ← max 2–3 tags + counter for the rest
└─────────────────────────────────────┘
```

- `vendor_type` badge: the Persian text is mapped (`restaurant→رستوران`, `cafe→کافه`, `fast_food→فست‌فود`, `juice_ice_cream→آبمیوه/بستنی`).
- Score: a filled star + a Persian number + "(N experiences)".
- save icon: heart/bookmark; filled = saved. Guest click → AuthModal (🔒).

**States:** default / hover (shadow-md) / `closed` (gray overlay + a «تعطیل شده» (Closed) label) / loading (skeleton). save icon: idle/saved/optimistic-pending.

**Usage:** Home carousels, search results, collection grid, filter results. On mobile, width ~80% of viewport in a carousel (peek of the next card).

### 5.5 Review Card

The most content-rich card — the heart of the "experience community." It includes scores, tags, helpful/not-helpful voting, and status.

**Anatomy:**
```
┌───────────────────────────────────────────────┐
│ [avatar] نام کاربر  [badge کوچک]   · ۳ روز پیش  │  ← author + top badge + relative Jalali date
│ [experience_type chip] (مثلاً «برای دیت»)        │  ← review_experience_type mapped to Persian
│ ⭐⭐⭐⭐☆  امتیاز کلی ۴   (food ۵ · value ۳ ...)  │  ← overall rating + optional sub-ratings
│ متن ریویو (text-base, line-height 1.7)...        │
│ [tag «خوشمزه بود»] [tag «گرون بود»] ...          │  ← review_sentiment tags with polarity color
│ ───────────────────────────────────────────────│
│ مفید بود (۱۲ 👍)   مفید نبود (۱)    [گزارش ⚑]    │  ← vote bar + report
│ [برچسب وضعیت: «در انتظار تأیید»]  (فقط مالک/ادمین)│  ← review_status badge (conditional)
└───────────────────────────────────────────────┘
```

**Mapping `review_experience_type` → Persian:** `dine_in→حضوری رفتم` · `order→سفارش دادم` · `date→برای دیت` · `gathering→دورهمی` · `football→دیدن فوتبال` · `mafia→مافیا` · `work_meeting→کار/جلسه` · `breakfast→صبحانه` · `birthday→تولد` · `other→سایر`.

**Vote bar (canon 4-clause2):**
| state | style |
|---|---|
| no_vote | both buttons neutral (ghost), counters in Persian |
| helpful (selected) | «مفید بود» (Helpful) with bg `success-bg` and text `success-strong`, filled icon |
| not_helpful (selected) | «مفید نبود» (Not helpful) with bg `error-bg` and text `error-strong` |
| owner (the review owner) | both disabled + tooltip «به تجربه‌ی خودت نمی‌تونی رأی بدی» (You can't vote on your own experience) |
| guest | click → AuthModal (🔒) |
| optimistic | the counter updates immediately, rolls back on error |

**Review status badge (conditional display):** shown only for the **review owner** or an **admin** (`pending`/`flagged`/`rejected`); an `approved` review is shown to the public with no badge. Colors from [3.8](#38-status--color-mapping).

**Card states:** default / loading (skeleton with text lines) / collapsed (long text with «بیشتر»/«کمتر» — More/Less) / pending (a dashed warning border for the owner).

**Usage:** the Vendor page (the approved list, sorting by most-helpful/newest, filtering by experience_type), Home "latest experiences," the user profile (including the user's own pending ones).

### 5.6 Event Card

**Anatomy:**
```
┌─────────────────────────────────────┐
│ [cover]   [event_type badge]         │  ← football/mafia/music/...
│ عنوان ایونت                          │
│ 🏠 وندور میزبان · 📅 ۵ تیر، ۲۰:۰۰    │  ← host vendor link + Jalali start_time
│ [وضعیت: «جاری»/«تمام‌شده»]            │  ← computed per canon 4-clause4
│ ۱۲ نفر میرن    [علاقه‌مندم 🔒]        │  ← going counter + quick action
└─────────────────────────────────────┘
```

**Mapping `event_type` → Persian:** `football→فوتبال` · `mafia→مافیا` · `music→موسیقی` · `discount→تخفیف` · `occasion→مناسبت` · `special_menu→منوی ویژه` · `tasting→تِیستینگ` · `gathering→دورهمی`.

**States:** `upcoming/active` (actions enabled, green «جاری» (Ongoing) badge) / `ended` (gray «تمام‌شده» (Ended) badge, only «رفتی؟» (Did you go?) enabled) / `cancelled` (overlay + red «لغو شد» (Cancelled), actions disabled) / loading.

**Usage:** Home "this week's events" (ongoing only), the events page with "ongoing"/"ended" tabs.

### 5.7 Collection Card

**Anatomy:** `[full-width cover radius-lg] + bottom gradient overlay + title (text-h3, white over the overlay) + "N places" + save icon (🔖 🔒)`.

**States:** default / hover (shadow-md, mild cover zoom with `overflow-hidden`) / empty («در حال تکمیل» — Being completed — [6](#6-state-patterns)) / loading.

**Usage:** Home "featured collections," the collections page, chatbot suggestion results. The cover is larger and more cinematic than the Vendor Card (a sense of curation).

### 5.8 Map Vendor Card (on the map)

A compact card that appears as a small bottom-sheet or popup when you tap a map pin (Neshan).

**Anatomy (horizontal, compact):**
```
┌──────────────────────────────────────┐
│ [thumb 1:1] نام وندور      [type]      │
│             ⭐۴٫۵ · ۱٫۲km  [♡] [مسیر🧭] │  ← distance + save + routing
└──────────────────────────────────────┘
```

**States:** default / selected (a larger pin + an active card) / loading (horizontal skeleton). On mobile it appears as a bottom-sheet with a snap to a low height; swipe up → more details.

**Usage:** the Discovery map view. Pins are `accent-500`; the selected pin is `primary-500`. Clustering for high density. RTL: the map controls and the location button are at the bottom-left ([section 7](#7-rtl-design-considerations)).

### 5.9 Badge Component

Two uses: **achievement badge** (user badge, canon section 4) and **status badge** (entity status).

**Achievement Badge Anatomy:** `[ colored circular icon | badge name ]` + a locked state (gray + "X to go").

| badge (slug) | suggested icon | color |
|---|---|---|
| `newcomer` | 🌱 | secondary |
| `active_foodie` | 🍽️ | primary |
| `trusted_critic` | ⭐ | accent |
| `burger_expert` | 🍔 | primary |
| `cafe_hopper` | ☕ | warm brown (#8A3206) |
| `discoverer` | 🧭 | accent |
| `event_goer` | 🎉 | purple #5B3CC4 |
| `tehran_guide` | 🏆 | gold #E5A100 |

**States:** earned (colored, tooltip with the date earned) / locked (grayscale + progress «۳ ریویو دیگه تا «شکمو فعال»» — 3 more reviews until "Active Foodie") / new (a glow animation when earned).

**Status Badge:** a small pill (`radius-full`, `text-2xs`/`text-xs`), color from [3.8](#38-status--color-mapping). Always with text (not color alone — a11y).

**Usage:** next to the user's name in the Review Card (top/newest badge), the profile page (a grid of earned+locked badges), the leaderboard tooltip, status on each administrative entity.

### 5.10 Leaderboard Row / Component

**Row Anatomy:**
```
[# rank]  [avatar] نام کاربر [top badge]   [score]  [Δ weekly]
  ۱        🟠      علی          🏆          ۱٬۲۴۰    ▲ +۳۵
```

- The rank is in Persian digits; the top three are highlighted (gold/silver/bronze on the number).
- `reputation_score` = `max(0, score)` (canon 4 — never negative).
- Weekly Δ = the sum of the ledger deltas over the last 7 days (canon 4); green ▲ / gray ▬.
- The "current user" row is sticky at the bottom of the list with a `primary-500` border if they're outside the top.

**States:** default / current-user (primary highlight) / loading (row skeleton) / empty («رتبه‌بندی این هفته هنوز شروع نشده» — This week's ranking hasn't started yet).

**Usage:** the weekly Leaderboard page (`[R]` to have a rank; public viewing of others' profiles `[G]` — canon matrix).

### 5.11 Forms & Inputs

**Text Input / Textarea — Anatomy:** `label (text-sm medium) → field (radius-md, border-default, bg-surface, padding) → helper/error text (text-xs)`.

| state | style |
|---|---|
| default | border `border-default`, bg `bg-surface` |
| focus | border `primary-500` + `shadow-focus` |
| filled | same as default |
| error | border `error-base` #E23B3B + red helper + ⚠ icon |
| disabled | bg `neutral-100`, text `neutral-400` |
| readonly | bg `bg-subtle`, no border focus |

- placeholder color `text-muted`; never a replacement for the label (a11y).
- digits: the phone/OTP input can be `inputmode="numeric"` + `dir="ltr"` on the field itself (digits are LTR) while the label and layout are RTL ([7.4](#74-numbers-dates-and-digit-direction)).

**OTP Input — Anatomy:** 6 separate boxes (`radius-md`, dimensions 48×56px), `dir="ltr"` (digits are left-to-right) but right-aligned in an RTL container.
- **States:** empty / focused (the active box has a primary border + shadow-focus) / filled / error (all red + shake animation, canon "input shake") / verifying (all disabled + spinner below).
- auto-focus the first box, paste the whole code, auto-advance between boxes, auto-submit on the last digit. A 120s countdown timer + «ارسال مجدد» (Resend) (disabled until it finishes).
- accessibility: a single `aria-label="کد تأیید ۶ رقمی"` (6-digit verification code) on the group.

**Rating Selector (1 to 5) — Anatomy:** 5 interactive stars (32px tap-friendly, gap space-2).
- **States:** empty (a hollow `neutral-300` star) / hover (fills up to the star under the pointer, color `#E5A100` gold) / selected (filled) / readonly (display, half-stars allowed for averages).
- In RTL, the stars fill from **right to left** (1 = rightmost). Touch: tap on a star; keyboard: arrow keys + numbers 1–5.
- Use: Review Step 2 — `overall` is mandatory (canon flow 3-d), four sub-scores (food/value/atmosphere/service) recommended, with Persian labels («غذا» — Food, «ارزش پول» — Value for money, «فضا» — Atmosphere, «برخورد» — Service).

**Multi-select Interests — Anatomy:** a grid of selectable Chips ([5.2](#52-tags--chips)), grouped by `interest_category` (general/food/vibe/neighborhood).
- A selection counter («۳ از ۳ ✓» — 3 of 3 ✓ for the onboarding minimum), at least 3 items to unlock the interests weighting (canon 4, flow OB-2).
- **States:** chip default/selected/disabled (after a cap, if any) + helper «حداقل ۳ تا انتخاب کن» (Pick at least 3).

**Select / Dropdown:** native on mobile (best UX) or a custom listbox with aria; chevron icon on the left side (RTL).

### 5.12 Modal

**Anatomy:** `backdrop (bg-overlay) → panel (bg-surface, radius-xl, shadow-lg, max-w-md) → [header: title + ✕] → body → footer actions`.

- **AuthModal** (the most used — return-to-action): a context-aware title (canon flow 2: «برای رأی دادن باید وارد شی 🙂» — To vote you need to sign in 🙂, and so on), opens on the same route, closing it = preserve the pendingAction.
- Other modals: confirm review delete/cancel, duplicate suggestion, new badge.

**States:** entering (fade + scale 0.96→1, duration-slow) / open / exiting / loading (the inner content).

**a11y:** focus trap, close with Esc, `role="dialog"` + `aria-modal`, return focus to the trigger, backdrop click = close (except forms being filled in, which need confirmation).

**Usage:** on mobile, simple modals can turn into a **bottom-sheet** ([5.14](#514-mobile-bottom-sheet)) (responsive). AuthModal is centered on desktop, a bottom-sheet on mobile.

### 5.13 Toast

**Anatomy:** `[ semantic icon | text | optional action (e.g. «لغو» — Undo) ]` — a small pill/card, `radius-lg`, `shadow-lg`, `z-toast`.

- Position: **bottom-center** on mobile (above the bottom-nav), bottom-left on desktop (RTL — the logical end).
- Types: success (green), error (red), info (blue), neutral.
- auto-dismiss after 3–4 seconds (error a bit longer or until manual dismiss); swipe to dismiss on mobile.

**States:** entering (slide-up + fade) / visible / exiting / with an action (inline button).

**a11y:** `role="status"` (or `alert` for error), `aria-live="polite"`. Never the only means of reporting a critical form error (the form error should also appear next to the field).

**Usage:** confirming optimistic actions (save/vote/action), score/badge feedback, a temporary network error. The texts are from [1.3 Toasts](#toasts-success--info).

### 5.14 Mobile Bottom-sheet

The main pattern for form-driven interactions on mobile (instead of a full-screen modal).

**Anatomy:** `backdrop → sheet (bg-surface, radius-xl on the top corners only, stuck to the bottom) → grabber (a 36×4px bar, neutral-300, top-center) → [header] → scrollable content → sticky footer (full-width lg CTA)`.

- **snap points:** half (peek) and full; drag the handle to change the height; swipe-down to close.
- bottom safe-area (iOS notch/home-bar) with `padding-bottom: env(safe-area-inset-bottom)`.

**States:** peek / expanded / dragging / closing / loading.

**a11y:** focus trap like a modal, `aria-modal`, close with Esc (external keyboard) and swipe.

**Usage:** Discovery filters, the Report sheet (canon flow 3-y), the Map Vendor Card, reason selection, AuthModal on mobile, the vendor actions menu. Preferred over a full-screen modal because it's thumb-friendly ([section 9](#9-mobile-ux)).

### 5.15 Navigation

- **Bottom Nav** (`< md`): 4–5 items — `خانه` (Home) · `کشف/نقشه` (Discovery) · `دستیار` (Assistant — Chatbot, coming-soon) · `ذخیره‌ها/پروفایل` (Saved/Profile). Icon + `text-2xs` label. Active state: color `primary-500` + filled icon. RTL order: the first item is on the **right**. Height 56px + safe-area. `z-bottomnav`.
- **Top Nav** (`≥ md`): logo on the right, items in the center/right, "Sign in/Profile" on the left. Inline search.
- **FAB** (optional): "Log experience/Add," floating on the **bottom-left** (RTL, the logical end) on relevant pages, `radius-full`, `shadow-md`, `primary-500`.

---

## 6. State Patterns

Three cross-cutting states for all pages/lists: **Empty**, **Error**, **Loading/Skeleton**. The tone of all of them is from section 7 canon (positive, solution-oriented).

### 6.1 Empty States

**Anatomy:** `[a friendly image/icon (illustration or a large emoji)] → a short title → a one-line description → CTA (if a logical action exists)`.

- The texts are from the [1.3 Empty States](#empty-states) table. Always give a way to continue (a CTA or fallback).
- Examples:
  - **Feed with no featured:** the fallback «جاهای محبوب تهران» (Tehran's popular places) + a different CTA for Guest/Registered.
  - **No-result search:** «چیزی پیدا نشد — شاید جای موردنظرت هنوز ثبت نشده؟» (Nothing found — maybe the place you're after hasn't been added yet?) + `افزودن وندور` (Add a vendor).
  - **Vendor with no reviews:** «اولین نفر باش!» (Be the first!) + `ثبت تجربه‌ی من` (Log my experience).

### 6.2 Error States

Two levels (graceful degradation — canon flow 3-b):

| level | pattern |
|---|---|
| **Full-page error** | a centered card: an icon + «الان نمی‌تونیم محتوا رو بیاریم؛ دوباره تلاش کن» (We can't load the content right now; try again) + a `تلاش مجدد` (Retry) button (secondary). |
| **Error of one section/card** | that part is hidden or shows a small inline error; the rest of the page stays healthy. |
| **Action error (toggle)** | optimistic rollback + an error toast («نشد ثبت بشه، دوباره بزن» — It couldn't be saved, tap again). |
| **Form error** | inline beneath the field + error color; never a toast alone. |

- Network error: «اینترنتت قطع شده انگار» (Looks like your internet is down) + retry, state preserved.
- Entity gone (404/410): a friendly page «این صفحه دیگه در دسترس نیست» (This page is no longer available) + a link back to home.

### 6.3 Loading / Skeleton States

**Principle:** for structured content, use a **skeleton** (not a spinner alone) so there's no layout shift. The skeleton uses a `neutral-100` base and a mild shimmer animation (`neutral-100 → neutral-50`), with `radius` matching the real element. Respect for `prefers-reduced-motion` (shimmer off, fixed color).

| context | Loading pattern |
|---|---|
| **Home feed** | section skeletons: a gray title + a row of 2–3 skeleton cards (hero + two text lines). Sections load independently (each one skeleton/loaded separately — canon partial state). |
| **Map** | the base map (Neshan tiles) immediately; a small central spinner over it until the pins load; the pins appear with a fade. The side list: 3–4 horizontal Map Vendor Card skeletons. |
| **List/search** | 5–6 Vendor Card skeletons (or Review Card skeletons on the vendor page: a circular avatar + 3 text lines + a gray vote bar). |
| **Vendor page** | hero skeleton (16:9) + title/tag lines + a review section skeleton. The action bar renders immediately (with disabled buttons until loaded). |
| **Button (action)** | inline spinner + `aria-busy`, fixed width ([5.1](#51-buttons)). |
| **OTP verify** | the boxes are disabled + a spinner below ([5.11](#511-forms--inputs)). |

- The skeleton must mimic the **count and dimensions** of the real elements (e.g. 2 text lines for a short review).
- The minimum skeleton display time is ~200ms (to prevent flash); if loading finished sooner, go straight to the content.

---

## 7. RTL Design Considerations

The whole app is `dir="rtl"` on `<html>`. Tailwind is written with **logical properties** (`ps-*`/`pe-*`, `ms-*`/`me-*`, `start-*`/`end-*`), not physical `left/right` — so that a future dark/LTR and i18n need no refactor (implementation: `07-frontend-architecture.md`).

### 7.1 Layout (Layout mirroring)

- The main flow goes from **right to left**: the first nav item is on the right, the breadcrumb is right-aligned, the avatar/name are on the right in rows.
- Directional icons are **mirrored**: "next/continue" with a chevron pointing **left** (forward in RTL), "previous" pointing **right**. The back-arrow points **right**.
- **Non-directional icons are not mirrored**: clock ⏰, map pin 📍, camera, heart, star, menu icon, search 🔍 (not mirrored).
- The onboarding progress bar fills from **right to left**.
- The chevron of dropdown/select menus is on the **left** (the logical end).
- Close (✕) in a modal/sheet is on the **left** of the header.

### 7.2 Icons — mirroring checklist

| mirror | keep |
|---|---|
| arrow back/forward, chevron next/prev | clock, location pin, camera |
| list/ordered, a directional "share" icon | heart, star, bookmark/save |
| undo/redo | search, menu (hamburger), filter |
| a directional routing arrow | brand logo, food/emoji icon |

> Practical rule: if an icon shows "direction" or "time/sequence" → mirror it. If it's a physical object → keep it fixed.

### 7.3 Map (Map RTL — Neshan)

- A map inherently has a geographic orientation and is **not mirrored** (north stays up).
- But the **UI controls on the map** are RTL: the my-location button, zoom, and layers go on the **bottom-left**; search/filter above the map is right-aligned.
- The Map Vendor Card and the map bottom-sheet are RTL (text right-aligned, the route/save icon in the logical place).
- Pin popup: the tip points to the pin, the inner text is right-aligned.
- Distances («۱٫۲ کیلومتر» — 1.2 kilometers) use Persian digits and a Persian unit.

### 7.4 Numbers, Dates, and Digit Direction

- Persian digits in the UI ([2.5](#25-persian-digits-and-the-number-rule-in-the-ui)); but **technical Latin/numeric strings** (mobile number, OTP code) are rendered inside a `dir="ltr"` field (so the digit order stays correct) while the container is right-aligned.
- Jalali dates, relative for recency («۳ روز پیش» — 3 days ago, «دیروز» — yesterday).
- Bilingual number+text combinations: use `bdi`/`isolation` to prevent bidi disorder in mixed strings (e.g. a Latin vendor name inside a Persian sentence).
- The rating stars fill from the right ([5.11](#511-forms--inputs)).

---

## 8. Accessibility

MVP goal: **WCAG 2.1 AA** to a practical degree, focusing on contrast, touch, focus, and a Persian screen reader.

### 8.1 Color Contrast

- Body text on the background: at least **4.5:1** (`neutral-900`/`neutral-800` on `bg-canvas`/`surface` ✔ passes easily).
- Large text (≥`text-lg` bold or ≥24px): at least **3:1**.
- White text on `primary-500` (#F2620E): `~4.2:1` — acceptable for buttons/UI and `text-sm`+ text; for `primary` text **on white**, use `primary-700` (#B03F07) (AA contrast).
- semantic as text: always use the `strong` shade ([3.4](#34-semantic-colors)) for text on a mild bg.
- **Never let color alone carry meaning:** every status badge has text; vote/rating uses icon + text; an error uses icon + text.

### 8.2 Touch and Target Size

- Minimum tap target **44×44px** (button, icon, chip, rating star, OTP box). Spacing between targets ≥8px.
- `sm` buttons at 36px height only on desktop or next to larger targets.

### 8.3 Focus (Keyboard / Focus)

- A visible focus ring on **all** interactive elements: `shadow-focus` = `0 0 0 3px rgba(242,98,14,0.35)` + a `primary-500` border.
- A logical and RTL-aware tab order; a focus trap in modal/sheet; return focus to the trigger after closing.
- A skip-link «پرش به محتوا» (Skip to content) at the start of the page.
- Never `outline: none` without a replacement.

### 8.4 Persian Screen Reader

- `lang="fa"` and `dir="rtl"` on `<html>`.
- All meaningful icons have a Persian `aria-label`; decorative icons are `aria-hidden`.
- icon-only buttons always have an `aria-label` («ذخیره» — Save, «گزارش» — Report, «رأی مفید» — Helpful vote).
- live regions: toast = `role="status"`/`aria-live="polite"`; form error = the field's `aria-describedby` + the alert role.
- rating star: `role="radiogroup"` with `aria-label="امتیاز کلی، ۱ تا ۵"` (Overall rating, 1 to 5).
- OTP group: `aria-label="کد تأیید ۶ رقمی"` (6-digit verification code).
- statuses (pending/approved): readable text, not color alone.
- Support for a correct RTL reading order (thanks to logical properties, DOM order = logical order).

### 8.5 Motion

- All animations (shimmer, modal, toast, badge glow) are reduced to a minimum/zero under `@media (prefers-reduced-motion: reduce)`.

---

## 9. Mobile UX

Mobile is the **first priority** (mobile-first, the majority of Tehrani users are on mobile). The patterns are optimized for the hand and thumb.

### 9.1 Thumb-zone

- Main actions in the **bottom third** of the screen (easy thumb reach): the main form CTA sticky at the bottom (`lg`, full-width), the bottom-nav, the FAB at bottom-left.
- Read-only content and secondary information at the top; destructive/rare actions at the top or inside a menu (not within easy thumb reach, to prevent mistakes).
- A bottom-sheet instead of a centered modal for forms ([5.14](#514-mobile-bottom-sheet)) — the handle and CTA are in the thumb-zone.

### 9.2 Bottom Navigation

- Active `< md`; 4–5 items, height 56px + `env(safe-area-inset-bottom)`.
- RTL order: the first item is on the **right**; active uses `primary-500` + filled icon + label.
- The active tab preserves the scroll state (like native apps).
- On `≥ md` it turns into a top-nav ([5.15](#515-navigation)).

### 9.3 Gestures (especially the map — Neshan)

| gesture | action |
|---|---|
| pinch zoom / double-tap | map zoom |
| drag | map pan |
| tap on a pin | open the Map Vendor Card (bottom-sheet peek) |
| swipe-up on the sheet | expand to details / the full list |
| swipe-down on the sheet | close / peek |
| pull-to-refresh | refresh the feed/list (not on the map) |
| horizontal swipe on a carousel | scroll the cards (snap) — RTL direction |
| swipe on a toast | close the toast |

- **map-and-scroll conflict:** on mobile, a map embedded in a scrollable page needs a single tap to activate pan (to prevent the page scroll from getting stuck); or the map goes in a sheet/separate page.
- safe-area: all elements stuck to the bottom get `padding-bottom: env(safe-area-inset-bottom)`; a sticky header gets `padding-top: env(safe-area-inset-top)` in PWA/standalone.
- Touch targets on the map (pins, buttons) ≥44px.

---

## 10. Appendix — Tailwind config token map

The mapping of this document's tokens to `tailwind.config.ts` (the full implementation and file structure are in `07-frontend-architecture.md`). Colors are CSS variables for dark-readiness.

```ts
// tailwind.config.ts (خلاصه‌ی توکن‌ها)
import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50:"#FFF4ED",100:"#FFE6D5",200:"#FFC9A8",300:"#FFA876",
          400:"#FF8642",500:"#F2620E",600:"#D6500A",700:"#B03F07",
          800:"#8A3206",900:"#5C2104",
        },
        secondary: {50:"#ECFDF5",100:"#D1FAE5",400:"#34C77B",500:"#13A65B",600:"#0E8A4B",700:"#0A6B3A"},
        accent:    {50:"#EEF6FF",100:"#D6E9FF",400:"#4D9BF5",500:"#1C7DE8",600:"#1563C2",700:"#0F4A93"},
        neutral: {
          0:"#FFFFFF",50:"#FAF8F6",100:"#F2EFEC",200:"#E6E1DC",300:"#D2CAC2",
          400:"#A9A097",500:"#8A8077",600:"#6B6258",700:"#4A433B",800:"#2E2A24",900:"#1A1713",
        },
        success: {bg:"#ECFDF5",DEFAULT:"#13A65B",strong:"#0A6B3A"},
        warning: {bg:"#FFFBEB",DEFAULT:"#E5A100",strong:"#92660A"},
        error:   {bg:"#FEF2F2",DEFAULT:"#E23B3B",strong:"#A11A1A"},
        info:    {bg:"#EEF6FF",DEFAULT:"#1C7DE8",strong:"#0F4A93"},
        occasion:{DEFAULT:"#5B3CC4", bg:"#EDE7FF"}, // فقط برای occasion chip
      },
      fontFamily: { sans: ['Vazirmatn','Segoe UI','Tahoma','system-ui','sans-serif'] },
      fontSize: {
        "2xs": ["11px",{lineHeight:"1.5"}],
        xs:    ["12px",{lineHeight:"1.6"}],
        sm:    ["14px",{lineHeight:"1.65"}],
        base:  ["16px",{lineHeight:"1.7"}],
        lg:    ["18px",{lineHeight:"1.6"}],
        h3:    ["20px",{lineHeight:"1.5",fontWeight:"600"}],
        h2:    ["24px",{lineHeight:"1.45",fontWeight:"700"}],
        h1:    ["28px",{lineHeight:"1.4",fontWeight:"700"}],
        display:["36px",{lineHeight:"1.35",fontWeight:"700"}],
      },
      borderRadius: { sm:"6px", md:"10px", lg:"14px", xl:"20px", full:"9999px" },
      boxShadow: {
        xs:"0 1px 2px rgba(26,23,19,0.06)",
        sm:"0 1px 3px rgba(26,23,19,0.08), 0 1px 2px rgba(26,23,19,0.04)",
        md:"0 4px 12px rgba(26,23,19,0.10)",
        lg:"0 12px 28px rgba(26,23,19,0.14)",
        focus:"0 0 0 3px rgba(242,98,14,0.35)",
      },
      screens: { sm:"640px", md:"768px", lg:"1024px", xl:"1280px" },
      transitionTimingFunction: { brand:"cubic-bezier(0.2,0.8,0.2,1)" },
      transitionDuration: { fast:"120ms", base:"200ms", slow:"300ms" },
      zIndex: { sticky:"10", bottomnav:"30", dropdown:"40", overlay:"50", modal:"60", toast:"70" },
    },
  },
  plugins: [
    require("tailwindcss-rtl"),    // logical properties / RTL (bخش ۵ canon)
    // @tailwindcss/forms اختیاری برای ریست فرم‌ها
  ],
} satisfies Config;
```

**Bridge implementation note with `07-frontend-architecture.md`:**
- The `bg-canvas/surface/...` and `text-primary/secondary/...` tokens are defined as CSS variables in `globals.css` and mapped in `:root` (light) and `.dark`; Tailwind reads them via `rgb(var(--token) / <alpha>)`.
- The font is loaded with `next/font/local` (Vazirmatn variable, self-host).
- The `toFaDigits` / `formatJalali` / `relativeTimeFa` utils live in the display layer.
- The enum→Persian mapping (vendor_type, event_type, review_experience_type, status labels) lives in a central i18n-lite module (single source) so it stays consistent with the canon enums.

---

> **Decisions needing approval (referenced in `12-open-questions-decisions.md`):** adding a `polarity` field to Tag for the `review_sentiment` color · layering in the Yekan Bakh font for headings in phase 2 · the timing for activating Dark mode. Any conflict with `00-shared-conventions.md` → that file takes precedence.
