# 07 — Jairo Frontend Architecture (Frontend Architecture — MVP)

> Purpose of this document: a definitive, executable definition of the frontend architecture of the Jairo web app (a community for discovering Tehran food experiences) — including routing structure, the render strategy for each page, component layering, state management, forms, map, SEO, performance, caching, and UI states — written so that the Frontend team can implement it without ambiguity.
>
> The canonical reference for all enums, API resource names, statuses, and business rules is the file [`00-shared-conventions.md`](./00-shared-conventions.md). This document also references [`03-wireframes.md`](./03-wireframes.md) (page layouts), [`04-design-system.md`](./04-design-system.md) (tokens and base components), and [`06-backend-architecture.md`](./06-backend-architecture.md) (API contracts and auth). The logic of flows and gating is taken from [`02-user-flows-ux.md`](./02-user-flows-ux.md).

Version: `v1.0 (MVP)` — Scope: Tehran only — UI language: polite colloquial Persian (Section 7 canon) — full RTL.

---

## Table of Contents

1. [Stack and Rationale](#1-stack-and-rationale)
2. [Routing Structure](#2-routing-structure)
3. [Page Structure and Render Strategy](#3-page-structure-and-render-strategy)
4. [Component Architecture](#4-component-architecture)
5. [State Management](#5-state-management)
6. [Form Handling & Validation](#6-form-handling--validation)
7. [Map Integration](#7-map-integration)
8. [Responsive & Mobile-First](#8-responsive--mobile-first)
9. [SEO](#9-seo)
10. [Performance](#10-performance)
11. [Caching](#11-caching)
12. [UI States (Loading / Empty / Error)](#12-ui-states-loading--empty--error)

---

## 1. Stack and Rationale

The stack is exactly per the definitive decisions of Section 5 of the canon (no deviation is permitted):

| Layer | Choice | Executable rationale in the Jairo context |
|---|---|---|
| Framework | **Next.js 14+ (App Router)** | Need for SSR/ISR for the SEO of Vendor/Collection/Event pages (canon 5 + PRD FR-11). App Router enables hybrid per-route rendering, dynamic `generateMetadata`, streaming with `Suspense`, and Server Components. |
| UI lib | **React 18 + TypeScript** | end-to-end type-safety, sharing types with Zod schema and the API client. |
| Styling | **Tailwind CSS + RTL plugin** | speed, direct mapping to design-system tokens ([`04`](./04-design-system.md)), native RTL. |
| Server state | **TanStack Query (React Query v5)** | caching, revalidation, optimistic update for save/vote/want_to_go (Section 5). |
| Client state | **Zustand** | lightweight UI state: map filters, modals, review form draft, pendingAction. |
| Form/validation | **react-hook-form + Zod** | multi-step forms (onboarding, 5-step review), schema sharing with the backend ([`06`](./06-backend-architecture.md)). |
| Map | **Neshan Maps + Leaflet** | stability in Iran, Persian API and geocoding, internal routing. |
| Image | **next/image + ArvanCloud (S3-compatible CDN)** | optimization and lazy-load with a domestic CDN. |
| Auth | **JWT access + Refresh** over phone+OTP | stateless, aligned with the backend ([`06`](./06-backend-architecture.md)). |
| Analytics | **PostHog (self-hosted)** | client-side event tracking (Section [`09`](./09-analytics-tracking.md)). |

**Language/direction decision:** the entire app is `dir="rtl"` and `lang="fa"` on `<html>`. Numbers and dates in the UI are Persian/Jalali (central helpers `toFaDigits` and `toJalali`); technical names (entity/API/field) remain in English (canon 7).

**Project structure (lightweight monorepo or two separate apps):** per canon 5, the user app and the **Admin Panel** are two separate Next.js apps on the same API (`app.jairo.app` and `admin.jairo.app`). This document mainly covers the user app; the Admin architecture is in [`08-admin-panel.md`](./08-admin-panel.md). Shared code (api-client, types, Zod schemas, design tokens) lives in the `@jairo/shared` package.

---

## 2. Routing Structure

### 2-1. Principles

- **Route Groups** to separate concerns without affecting the URL: `(public)`, `(authed)`, and the separate admin app.
- **Dynamic routes with slug** for clean SEO: `/vendors/[slug]`, `/collections/[slug]`. For Event, per the problem statement we use `[id]` (`/events/[id]`), but because the canon mandates a "unique `slug`" for public-URL tables, we keep the route as `/events/[id]` and in practice the parameter can resolve both id and slug (the backend accepts both — coordinated in [`06`](./06-backend-architecture.md)). The canonical is set on the slug-bearing version (Section 9).
- **Login gating at the UI level, not a forced redirect:** per the "discover first, log in later" philosophy (Section 2 of [`02`](./02-user-flows-ux.md)), content pages are fully visible to a Guest. The middleware only gates truly private routes (`/me/*`, `/review/new`, `/vendors/add`); all other gating (vote/save/...) is handled with the AuthModal and return-to-action (not a page-level redirect).

### 2-2. Complete route tree

```
app/
├── layout.tsx                      # Root: <html lang="fa" dir="rtl">, Providers (Query, Zustand hydration), font, Toaster
├── globals.css                     # Tailwind + tokens from 04
├── not-found.tsx                   # global 404 (archived or deleted vendor/collection → here)
├── error.tsx                       # global Error Boundary (Section 12)
├── loading.tsx                     # global fallback Skeleton
│
├── (public)/                       # ── [G] visible to everyone; no auth-gate in middleware ──
│   ├── layout.tsx                  # PublicShell: Header + BottomNav (mobile) + AuthModal mount + footer
│   ├── page.tsx                    # Landing/Home (Discovery Feed)            → ISR
│   │
│   ├── discover/
│   │   └── page.tsx                # detailed Discovery Feed (filter/search)  → SSR (depends on query/personalization)
│   │
│   ├── map/
│   │   └── page.tsx                # map + filters (sync with URL query)      → CSR shell + client-fetch data
│   │
│   ├── vendors/
│   │   ├── page.tsx                # (optional) vendors index/search          → SSR
│   │   ├── add/                    #  ↳ gated — placed under (authed)
│   │   └── [slug]/
│   │       ├── page.tsx            # Vendor Detail                            → SSR (+ tag revalidate)
│   │       └── opengraph-image.tsx # dynamic OG image per vendor
│   │
│   ├── collections/
│   │   ├── page.tsx                # Collection List                         → ISR
│   │   └── [slug]/
│   │       ├── page.tsx            # Collection Detail                        → SSR/ISR
│   │       └── opengraph-image.tsx
│   │
│   ├── events/
│   │   ├── page.tsx                # Event List                              → ISR (short revalidate)
│   │   └── [id]/
│   │       ├── page.tsx            # Event Detail                            → SSR (time-based live status)
│   │       └── opengraph-image.tsx
│   │
│   ├── u/
│   │   └── [username]/page.tsx     # others' public profile (badge/score/approved reviews) → SSR
│   │
│   ├── leaderboard/
│   │   └── page.tsx                # weekly Leaderboard                       → ISR (revalidate ~1 hour)
│   │
│   ├── assistant/
│   │   └── page.tsx                # Chatbot Coming Soon (typing [G], submit 🔒) → SSG/Static + interactive island
│   │
│   └── auth/
│       └── page.tsx                # login/OTP fallback page (deep-link returnTo) → CSR
│                                   #  (the main auth path: AuthModal on the same page; this is for deep-link)
│
├── (authed)/                       # ── [R] requires session; the middleware gates it ──
│   ├── layout.tsx                  # AuthedShell (same PublicShell + server-side session guard)
│   │
│   ├── onboarding/
│   │   └── page.tsx                # multi-step Onboarding                    → CSR (wizard, local state)
│   │
│   ├── review/
│   │   └── new/page.tsx            # Review Submit (5 steps) ?vendor=<slug>   → CSR (wizard)
│   │
│   ├── vendors/
│   │   └── add/page.tsx            # Add Vendor (VendorSubmission)            → CSR (form + map)
│   │
│   └── me/                         # "my profile" — fully private
│       ├── page.tsx                # profile dashboard (score, rank, badges, completion) → CSR
│       ├── reviews/page.tsx        # my reviews (including pending/draft)
│       ├── saved/page.tsx          # saved vendors + saved collections
│       ├── actions/page.tsx        # want_to_go / visited
│       ├── submissions/page.tsx    # my vendor submissions (with status)
│       └── settings/page.tsx       # edit profile, interests, logout
│
└── api/                            # lightweight Route Handlers (BFF): proxy/aggregation as needed
    ├── revalidate/route.ts         # webhook from backend for on-demand ISR (Section 11)
    └── og-fallback/route.ts        # default OG image
# separate Admin app (admin.jairo.app) — full tree in 08-admin-panel.md
```

### 2-3. Middleware (`middleware.ts`)

The middleware runs at the edge and has three responsibilities:

```ts
// pseudocode — config details in 06
export function middleware(req) {
  const { pathname } = req.nextUrl;

  // 1) Locale / RTL — single-language (fa-IR). Setting the locale header and cookie for helpers.
  //    (in MVP, Persian only; the i18n structure is kept ready but not active.)

  // 2) Auth-gating only for truly private routes
  const isProtected = matchOne(pathname, [
    '/me', '/me/*', '/review/new', '/vendors/add', '/onboarding'
  ]);
  if (isProtected) {
    const hasSession = Boolean(req.cookies.get('jairo_refresh')); // refresh in httpOnly cookie
    if (!hasSession) {
      const url = req.nextUrl.clone();
      url.pathname = '/auth';
      url.searchParams.set('returnTo', pathname + req.nextUrl.search);
      url.searchParams.set('reason', 'auth_required');
      return NextResponse.redirect(url);  // deep-link → AuthModal/auth page
    }
  }

  // 3) Onboarding nudge: a new user (is_new) who still has an incomplete profile is not force-redirected
  //    (soft gating — canon 4 and US-A2). Only the `x-profile-incomplete` header is set so a banner can be shown.

  return NextResponse.next();
}

export const config = {
  matcher: ['/me/:path*', '/review/:path*', '/vendors/add', '/onboarding', '/((?!_next/static|_next/image|favicon).*)'],
};
```

**Key middleware notes:**
- **Short-lived access token** in memory (not a persistent cookie); **refresh token** in an `httpOnly; Secure; SameSite=Lax` cookie so the middleware can merely detect "session presence" without decoding sensitive content. Renewing access via `/auth/refresh` (coordinated in [`06`](./06-backend-architecture.md)).
- The middleware **does not use the role (`user_role`) for admin gating**; all admin routes are on a separate domain/app (`08`). If one day admin moves under this same app, a role guard will also be added.
- Interactive gating (vote/save/want_to_go/...) is **not in the middleware**; it is managed client-side with the AuthModal + `pendingAction` (Section 5 and the return-to-action flow in [`02`](./02-user-flows-ux.md) §2).

---

## 3. Page Structure and Render Strategy

For each page: render type + rationale + consumed data (API source canon §2). The general rule: **any page where SEO and linkability matter → SSR/ISR; any page that is personal/interactive/behind login → CSR.**

| Page | Route | Render | Rationale | Data source (API) |
|---|---|---|---|---|
| **Landing / Home** | `/` | **ISR** (revalidate ~60–300s) | the featured content is semi-static and shared across all Guests; SEO of the main page matters. Personalization [R] is done as a client-side overlay on the shell (re-ranking sections with React Query) so that the public cache is preserved. | `GET /home` (sectioning, featured) |
| **Login / OTP** | AuthModal + `/auth` | **CSR** | fully interactive, no SEO, sensitive state (number/OTP/timer). In most cases a modal on the same page; `/auth` is only for deep-link returnTo. | `POST /auth/otp/request`, `/auth/otp/verify`, `/auth/refresh` |
| **Onboarding** | `/onboarding` | **CSR** | multi-step wizard, local state, behind login. | `GET /interests`, `POST /me/interests`, `PATCH /me` |
| **Discovery Feed** | `/discover` | **SSR** | depends on query params (filter/search) and personalization; a different result per request, but with fast first-paint and crawlable for frequent categories. | `GET /vendors?filters`, `GET /tags` |
| **Map** | `/map` | **CSR shell** (client-fetch data) | the map is inherently interactive and depends on the user's viewport/filter; Leaflet is client-only. A lightweight SSR shell for minimal SEO, pins are client-side. | `GET /vendors?bbox=&filters` (geo) |
| **Vendor Detail** | `/vendors/[slug]` | **SSR** (+ on-demand/`revalidate` tag) | **critical for SEO** (PRD FR-11): dynamic metadata, JSON-LD Restaurant, crawl. Semi-dynamic data (approved reviews change) → SSR with short cache or a revalidate tag after moderation. | `GET /vendors/:slug`, `/vendors/:id/menu`, `/reviews?vendor=` |
| **Event List** | `/events` | **ISR** (short revalidate ~60s) | a semi-static list; but the "ongoing/finished" status is time-based → short revalidate. Client-side filter on the cached result. | `GET /events?status=active` |
| **Event Detail** | `/events/[id]` | **SSR** | SEO + the live time-based status (active/ended based on the server's `now()`, not cache — canon 4-item 4). The "X people are going" counter is client-side. | `GET /events/:id`, `/events/:id/actions` |
| **Collection List** | `/collections` | **ISR** (revalidate ~300s) | curated and slow-changing; SEO matters. | `GET /collections` |
| **Collection Detail** | `/collections/[slug]` | **SSR/ISR** (on-demand revalidate on admin edit) | curated, high SEO, list of vendors in `sort_order`; after an admin edit, revalidated via webhook. | `GET /collections/:slug` |
| **Review Submit** | `/review/new?vendor=` | **CSR** | 5-step wizard, local draft, behind login, no SEO. | `POST /reviews`, `GET /tags?category=review_sentiment` |
| **User Profile (mine)** | `/me/*` | **CSR** | fully private and personal (score, drafts, saved, ledger); no shared cache. | `GET /me`, `/me/saved-vendors`, `/me/saved-collections`, ... |
| **User Profile (public)** | `/u/[username]` | **SSR** | others' public profile is crawlable (badge/score/approved reviews) — shareable. | `GET /users/:username` (public projection) |
| **Leaderboard** | `/leaderboard` | **ISR** (revalidate ~1h) | a weekly ranking computed by a background job (canon); does not need realtime. | `GET /leaderboard?period=weekly` |
| **Add Vendor** | `/vendors/add` | **CSR** | form + selecting a point on the map, interactive duplicate-check, behind login. | `POST /vendor-submissions`, `GET /vendors?near=` (dup-check) |
| **Chatbot Coming Soon** | `/assistant` | **SSG/Static** + interactive island | static Coming-Soon content (good SEO); the input and submit are a client island. submit 🔒. | `POST /chatbot/prompts`, `GET /collections?featured` |
| **Admin** | `admin.jairo.app/*` | **CSR/SSR (separate app)** | behind RBAC, no SEO, a separate Next.js app (canon 5). Details in [`08`](./08-admin-panel.md). | `/admin/*` |

**Explanation of the SSR vs ISR decision for SEO-focused pages (Vendor/Collection/Event):**
- **Collection** is the slowest-changing → **ISR** with a relatively long revalidate + on-demand revalidate on admin edit (webhook). The best speed/freshness ratio.
- **Vendor** has semi-dynamic data (approved reviews get added over time) → **SSR** with a short cache, and **on-demand revalidate with a cache tag** (`vendor:<id>`) that the backend triggers after a review is approved or the vendor is edited. This gives both freshness and crawlability.
- **Event** has a time-based status (active/ended based on `now()`) → **SSR** that always computes the correct status; but the counters and the user's action are client-side.

---

## 4. Component Architecture

### 4-1. Layering (four layers, one-way dependency downward)

```
┌──────────────────────────────────────────────────────────────┐
│  pages / routes  (app/**/page.tsx)                            │  ← compose, data fetching (server)
│     only arranges feature components and layout                │
├──────────────────────────────────────────────────────────────┤
│  feature/  (domain-oriented: vendor, review, event, map, auth, ...)  │  ← domain logic + container/presentational
│     example: <VendorActionBar/>, <ReviewWizard/>, <MapExplorer/>  │
├──────────────────────────────────────────────────────────────┤
│  shared/  (composite, reusable across several features)        │  ← <VendorCard/>, <EmptyState/>, <RatingStars/>
│     composite components that arrange several primitives        │
├──────────────────────────────────────────────────────────────┤
│  ui/ (primitives) — direct mapping to design-system 04         │  ← <Button/>, <Input/>, <Chip/>, <Sheet/>, <Modal/>
│     no domain logic; only style + a11y + tokens                 │
└──────────────────────────────────────────────────────────────┘
```

**Rule:** `ui` imports nothing from upper layers. `feature` only sees `shared` and `ui`. `pages` can compose all three. No reverse import is allowed (enforced with ESLint `import/no-restricted-paths`).

### 4-2. Container / Presentational pattern

- **Container (smart):** connected to React Query / Zustand; fetches data, calls mutations, manages the state machine. Example: `VendorActionBarContainer`, which has the `useSaveVendor`, `useVendorAction` hooks.
- **Presentational (dumb):** only receives props, raises events upward; testable and storybook-friendly. Example: `VendorActionBar`, which only receives `isSaved`, `onSave`.
- In the App Router, this separation aligns with the boundary **Server Component (fetch) ↔ Client Component (`'use client'` interaction)**: the page (server) fetches the initial data and passes it to a client container that hydrates it with React Query.

### 4-3. List of key components and mapping to the design system ([`04`](./04-design-system.md))

| Component | Layer | 04 mapping / note |
|---|---|---|
| `Button` (variants: primary/secondary/ghost/danger) | ui | color/radius/shadow tokens from 04 |
| `Input`, `Textarea`, `OtpInput`, `Chip`, `Toggle`, `StarRating` | ui | `OtpInput` 6-cell auto-focus/paste; `StarRating` 1–5 |
| `Sheet` (mobile BottomSheet), `Modal/Dialog`, `Drawer`, `Tooltip`, `Toast` | ui | `Sheet` is the base of the mobile pattern for map/filter/report |
| `Skeleton`, `Spinner`, `Badge`, `Tag`, `Avatar` | ui | `Tag` color based on `tag_category` |
| `VendorCard`, `CollectionCard`, `EventCard`, `ReviewCard` | shared | feed cards; each has its own 🔒 action inside |
| `RatingStars`, `ExperienceTypeChip`, `EmptyState`, `ErrorState`, `FilterChips`, `SectionHeader` | shared | `ExperienceTypeChip` from the `review_experience_type` enum |
| `AuthModal` (+ `PhoneStep`, `OtpStep`) | feature/auth | host of the OTP flow + return-to-action (§6) |
| `OnboardingWizard` (`StepIdentity`, `StepInterests`, `StepTaste`, `StepNeighborhood`, `ProgressBar`) | feature/auth | profile completion based on the canon 4 weights |
| `VendorActionBar` (save/want_to_go/visited/report), `MenuList`, `ReviewList`, `ReviewVoteButtons` | feature/vendor | actions are optimistic; `ReviewVoteButtons` follows canon 4-item 2 rules |
| `ReviewWizard` (Step1..Step5), `ExperiencePicker`, `RatingGroup`, `SentimentTagPicker`, `ReviewTextStep` | feature/review | 5 steps exactly per [`02`](./02-user-flows-ux.md) §3-d |
| `EventActionBar` (interested/going/went), `EventStatusBadge`, `ShareButton`, `DirectionsButton` | feature/event | computed status + Neshan routing |
| `CollectionVendorList`, `SaveCollectionButton` | feature/collection | `sort_order` ordering |
| `MapExplorer`, `MapPin`, `VendorMapCard`, `MapFilterBar`, `MapClusterLayer` | feature/map | §7 |
| `AddVendorForm`, `MapPointPicker`, `DuplicateSuggestion` | feature/vendor | §6 + §7 |
| `ProfileHeader`, `ReputationBar`, `BadgeGrid`, `BadgeProgress`, `LeaderboardTable`, `ProfileCompletionBanner` | feature/profile | reputation/badge from canon 4 |
| `AssistantPromptBox`, `IntentSuggestions` | feature/assistant | Coming-Soon island |
| `Header`, `BottomNav`, `Footer`, `SearchBar` | shared/layout | §8 |

---

## 5. State Management

A definitive split: **Server state → TanStack Query** (anything that comes from the API and the backend is its source of truth). **Client state → Zustand** (transient/local UI state for which the backend has no mutation).

### 5-1. Server State — TanStack Query

**Query Keys convention** (hierarchical, for precise invalidation):

```ts
export const qk = {
  home: ['home'] as const,
  vendors: {
    list:   (filters: VendorFilters) => ['vendors', 'list', filters] as const,
    geo:    (bbox: BBox, f: VendorFilters) => ['vendors', 'geo', bbox, f] as const,
    detail: (slug: string) => ['vendors', 'detail', slug] as const,
    menu:   (id: string)   => ['vendors', id, 'menu'] as const,
  },
  reviews: {
    byVendor: (vendorId: string, sort: ReviewSort) => ['reviews', 'vendor', vendorId, sort] as const,
  },
  collections: {
    list:   ['collections', 'list'] as const,
    detail: (slug: string) => ['collections', 'detail', slug] as const,
  },
  events: {
    list:   (status: string) => ['events', 'list', status] as const,
    detail: (id: string)     => ['events', 'detail', id] as const,
  },
  me: {
    profile:        ['me', 'profile'] as const,
    savedVendors:   ['me', 'saved-vendors'] as const,
    savedColls:     ['me', 'saved-collections'] as const,
    actions:        ['me', 'actions'] as const,
    submissions:    ['me', 'submissions'] as const,
    reviews:        ['me', 'reviews'] as const,
  },
  leaderboard: (period: string) => ['leaderboard', period] as const,
  interests: ['interests'] as const,
  tags: (category?: string) => ['tags', category] as const,
};
```

**Invalidation after a mutation** (mapping of event → keys that are invalidated):

| Mutation (API) | invalidate / update |
|---|---|
| Save Vendor (`POST /me/saved-vendors`) | optimistic on `vendors.detail(slug)` and `me.savedVendors` (without immediate refetch) |
| Vote (`POST /reviews/:id/votes`) | optimistic on the counter in `reviews.byVendor`; invalidate the same key after settle |
| want_to_go/visited (`POST /vendors/:id/actions`) | optimistic on `vendors.detail` + `me.actions` |
| Save Collection (`POST /me/saved-collections`) | optimistic on `collections.detail` + `me.savedColls` |
| Event action (`POST /events/:id/actions`) | optimistic on `events.detail(id)` (counter) + `me.actions` |
| Submit Review (`POST /reviews`) | invalidate `me.reviews`; **no change in the public list** (review = `pending`, canon 4-item 1) |
| Add Vendor (`POST /vendor-submissions`) | invalidate `me.submissions` |
| Update profile / interests | invalidate `me.profile` |

**Default staleTime** (detailed in Section 11): public content is relatively stable (`staleTime` of a few minutes); `me.*` data is short (refetch on focus). Data hydrated from SSR is injected with `initialData`/`HydrationBoundary` so there is no flicker.

### 5-2. Client State — Zustand (small, separated stores)

```
stores/
├── useAuthStore        # lightweight session: isAuthenticated, user (public projection), pendingAction
├── usePendingAction    # { type, entityId, payloadSnapshot, scrollPos } + persist on sessionStorage (return-to-action)
├── useMapFilterStore   # map/discovery filters (vendor_type[], tag[], occasion, openNow, ...) — sync with URL (§7)
├── useUiStore          # state of modals/sheets: authModalOpen, reportSheet, activeBottomSheet
└── useReviewDraftStore # review form draft (5 steps) — local persist until submit (canon: client-side draft, 02 §3-d)
```

**Notes:**
- `pendingAction` and `reviewDraft` are stored with the `persist` middleware on `sessionStorage` so the return-to-action flow and draft recovery after closing the browser work ([`02`](./02-user-flows-ux.md) §2 and §3-d).
- **No server data is copied into Zustand** (the source of truth is always React Query). `useAuthStore.user` is only a lightweight display projection.

### 5-3. Optimistic Update pattern (save / vote / want_to_go / event action)

A single pattern for all toggles (per [`02`](./02-user-flows-ux.md) §5 "Optimistic UI with rollback on error"):

```ts
function useSaveVendor(slug: string) {
  const queryClient = useQueryClient();
  const key = qk.vendors.detail(slug);
  return useMutation({
    mutationFn: (next: boolean) =>
      next ? api.saveVendor(slug) : api.unsaveVendor(slug),

    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Vendor>(key);
      queryClient.setQueryData<Vendor>(key, (v) =>
        v ? { ...v, is_saved: next } : v);          // optimistic
      return { prev };
    },
    onError: (_e, _next, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(key, ctx.prev); // rollback
      toast.error('نشد ثبت بشه، دوباره بزن');                 // (couldn't be saved, tap again) — canon 7 tone
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: qk.me.savedVendors });
    },
  });
}
```

- **Vote** follows the same pattern with a three-state state machine (`no_vote ⇄ helpful ⇄ not_helpful`) from [`02`](./02-user-flows-ux.md) §3-e; the review owner's buttons are disabled client-side (not just relying on a server error).
- **canon edge case:** if the server returns 409/410 (the entity left `approved`), rollback + the message «این تجربه دیگه در دسترس نیست» (this experience is no longer available) + refetch of the same section.
- **idempotency:** a fast double click is handled with `cancelQueries` and temporarily disabling the pending button (unique constraint on the backend).

---

## 6. Form Handling & Validation

**Library:** react-hook-form for form state + Zod for schema. **Schema sharing with the backend:** Zod schemas are defined in the `@jairo/shared/schemas` package and used both in the frontend (resolver) and as the DTO reference in the backend ([`06`](./06-backend-architecture.md)); enums are built directly from the canon consts (§3) so they never drift.

```ts
// example: enum from canon → Zod (single source)
export const vendorTypeEnum = z.enum(['restaurant','cafe','fast_food','juice_ice_cream']);
export const experienceTypeEnum = z.enum([
  'dine_in','order','date','gathering','football','mafia',
  'work_meeting','breakfast','birthday','other',
]);
```

### 6-1. OTP handling (Login)

- Two steps: `PhoneStep` → `OtpStep` in the `AuthModal`.
- Client validation: `phone` with the regex `^09\d{9}$` (Zod `.regex`); the "ادامه" (continue) button is disabled until valid (message: «این شماره درست به‌نظر نمی‌رسه 🤔» (this number doesn't look right 🤔)).
- `OtpInput`: 6 cells, auto-focus, paste-friendly, **auto-submit on the last digit**. A 120-second countdown timer; "ارسال مجدد" (resend) is disabled until the timer ends.
- States from [`02`](./02-user-flows-ux.md) §3-a: `otp_requesting/sent/verifying/verified`; errors (wrong code → shake the input; expired → enable resend; rate-limit → temporary lock with a timer; banned/suspended → account message).
- After a successful verify: store the session, then **resume `pendingAction`** (§5) or go to Home/onboarding.

### 6-2. Onboarding (multi-step — wizard)

- Steps OB-1..OB-4 from [`02`](./02-user-flows-ux.md) §3-a; each step is Skippable except `display_name`.
- **A single `useForm`** with an overall schema + `trigger(fields)` for per-step validation; state is preserved across steps.
- `ProgressBar` computes the percentage from the canon 4 weights (name 20%, age 10%, city 10%, ≥3 interests 30%, food+vibe 20%, job/neighborhood 10%).
- At the end: if 100% → grant the `newcomer` badge (show a toast); then resume or Home.
- chips come from `GET /interests` filtered per `interest_category` (general/food/vibe/neighborhood).

### 6-3. Review Submit (5 steps — wizard)

Exactly 5 steps per [`02`](./02-user-flows-ux.md) §3-d:

```
Step1 ExperiencePicker   → review_experience_type (single-select, required)
Step2 RatingGroup        → overall* (required) + food/value/atmosphere/service (recommended)
Step3 SentimentTagPicker → tag with tag_category=review_sentiment (multi-select, optional)
Step4 ReviewTextStep     → free text (optional, character counter)
Step5 Confirmation       → POST /reviews ⇒ review_status=pending (show "pending approval")
```

- **Validation per step** with `trigger`; "next" is blocked until the required field is filled (precise messages from the errors table in [`02`](./02-user-flows-ux.md) §3-d).
- **Draft:** `useReviewDraftStore` with persist on sessionStorage; "save draft" and recovery after closing the browser. (canon: `review_status` does not include `draft` → the draft is client-side only until submit; [`02`](./02-user-flows-ux.md) §3-d and recorded in [`12`](./12-open-questions-decisions.md)).
- **edge:** if the vendor became `archived/closed` mid-flow or the user is `suspended` → an appropriate message before/during submit, fully preserving state for retry.

### 6-4. Add Vendor

- react-hook-form + Zod form; required fields: `name`, `vendor_type`, `address` + a map point (`lat/lng` from `MapPointPicker` — §7).
- **pre-submit duplicate-check:** after selecting a point/name, the query `GET /vendors?near=&q=` → if there is a suspicious candidate, `DuplicateSuggestion` («شاید منظورت این‌جاست؟» (maybe you mean this place?)).
- optional image upload to ArvanCloud (presigned URL from the backend); upload error is non-blocking («بدون عکس هم می‌تونی ثبت کنی» (you can submit without a photo too)).
- submit → `POST /vendor-submissions` (status=`pending`).

### 6-5. Other forms

- **Report Sheet:** 2 steps (reason from `report_reason` filtered per `report_entity_type` → optional description). A small Zod schema; shown as a mobile BottomSheet / desktop Modal.
- **Assistant prompt:** a free-text field; submit 🔒 (return-to-action). The text before submit is kept in `pendingAction.payloadSnapshot` so the same text is submitted after login.

---

## 7. Map Integration (Neshan / Leaflet)

### 7-1. Integration

- **Neshan Maps** as the tile/base map, rendered via **Leaflet** (canon 5). The `MapExplorer` component is client-only (`'use client'`) and is lazy-loaded with `next/dynamic({ ssr: false })` (Leaflet needs `window`).
- The Neshan API key is in the client-side env; geocoding/reverse-geocoding and routing come from the Neshan service.

### 7-2. Rendering pins + Clustering + vendor card

- Pins come from `GET /vendors?bbox=&filters` (PostGIS on the backend) — only vendors inside the current bounding box are fetched so the payload stays controlled.
- **Clustering** with a marker-cluster layer (Leaflet plugin) for high densities; unclustering on zoom.
- Clicking a pin → `VendorMapCard` (mini-card: name, type, rating, CTA "open page"). The pin icon is based on `vendor_type` (color/shape from [`04`](./04-design-system.md)).

### 7-3. Syncing filters with URL query params

- `useMapFilterStore` (Zustand) is the UI source, but **the URL is the shareable source**: filters are serialized in query params (`?type=cafe&tag=cozy&open=1&lat=&lng=&z=`) with `useSearchParams` + `router.replace` (no scroll, debounced).
- Advantage: a map link with a filter and a position is shareable and crawl-friendly; the browser's back/forward restores state.
- The map's React Query key includes `bbox + filters` (`qk.vendors.geo`) → cache per-view.

### 7-4. Mobile vs desktop behavior

- **Mobile (mobile-first):** full-screen map + a draggable **BottomSheet** (peek/half/full) that shows the results list and the vendor card; `MapFilterBar` as horizontal scrollable chips above the map. This is the standard thumb-friendly pattern (§8).
- **Desktop:** **split view** (list/filter on the right in RTL, map on the left, or vice versa per [`03`](./03-wireframes.md)); hovering a card → highlights the corresponding pin and vice versa.
- **map performance:** debounce on `moveend`/`zoomend` before refetch; limit max markers with clustering; fully unmount the map when leaving the route so there is no memory leak.

---

## 8. Responsive & Mobile-First

- **Mobile-first**: the base style is for mobile, then `min-width` Tailwind breakpoints. Breakpoints (aligned with [`04`](./04-design-system.md)):

| Name | min-width | Use |
|---|---|---|
| (base) | 0 | mobile, single-column, BottomNav |
| `sm` | 640px | large mobile/phablet |
| `md` | 768px | tablet — feed starts becoming two-column |
| `lg` | 1024px | desktop — map split view, sidebar |
| `xl` | 1280px | large desktop — maximum container width |

- **Bottom Navigation (mobile):** a fixed bottom bar with 4–5 main items: Home (`/`), Discover/Map (`/map`), Assistant (`/assistant`), Profile (`/me` or login); an optional central FAB "submit experience/add". On `lg+` this bar is hidden and replaced by a full Header with horizontal navigation.
- **Thumb-zone:** the main actions (CTAs, the sticky `VendorActionBar`, the forms' submit button) are placed in the thumb-reachable area (bottom of the screen); sheets open from the bottom; minimum touch size 44×44px.
- **RTL:** the entire layout is `dir="rtl"`; logical Tailwind logic (`ms-`/`me-`/`ps-`/`pe-` and `start/end`) is used so mirroring is correct; directional icons (back arrow) are mirrored.

---

## 9. SEO

SEO focuses on shareable and crawlable pages: **Vendor / Collection / Event / public profile** (PRD §SEO + FR-11).

### 9-1. Dynamic metadata

Each SSR/ISR page has a `generateMetadata`:

```ts
// app/(public)/vendors/[slug]/page.tsx
export async function generateMetadata({ params }): Promise<Metadata> {
  const v = await getVendor(params.slug);
  if (!v) return {};                         // → notFound in the page
  const title = `${v.name} | جایی‌رو`;
  const desc = v.short_description ?? `${v.name} در تهران — تجربه‌های واقعی کاربران`;
  return {
    title, description: desc,
    alternates: { canonical: `https://app.jairo.app/vendors/${v.slug}` },
    openGraph: {
      title, description: desc, type: 'website', locale: 'fa_IR',
      images: [{ url: v.hero_image ?? '/og-default.png' }],
      siteName: 'جایی‌رو',
    },
    twitter: { card: 'summary_large_image' },
  };
}
```

### 9-2. Open Graph

- A dynamic OG image per page with `opengraph-image.tsx` (Next OG / `ImageResponse`) — the vendor/collection/event name + the brand over the hero image. Fallback `og-default.png`.

### 9-3. JSON-LD (structured data)

- The **Vendor** page: a `Restaurant`/`LocalBusiness` schema is injected (the type based on `vendor_type`; `cafe` → `CafeOrCoffeeShop`, the rest → `Restaurant`/`FoodEstablishment`). Includes `name`, `address` (PostalAddress), `geo` (lat/lng), `aggregateRating` (from approved reviews), `servesCuisine` (from cuisine VendorTags), `openingHours`.

```tsx
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
  '@context': 'https://schema.org',
  '@type': vendor.vendor_type === 'cafe' ? 'CafeOrCoffeeShop' : 'Restaurant',
  name: vendor.name,
  address: { '@type': 'PostalAddress', streetAddress: vendor.address, addressLocality: 'تهران', addressCountry: 'IR' },
  geo: { '@type': 'GeoCoordinates', latitude: vendor.lat, longitude: vendor.lng },
  ...(vendor.rating_count ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: vendor.rating_avg, reviewCount: vendor.rating_count } } : {}),
}) }} />
```

- **Event** → an `Event` schema (with `startDate/endDate`, `location` = the host vendor). **Collection** → an `ItemList` of vendors. **Breadcrumb** → a `BreadcrumbList` on all detail pages.

### 9-4. Sitemap, Persian/slug URLs, canonical

- `app/sitemap.ts` is dynamic: it builds the list of all `active`/published Vendor/Collection/Event/public profiles from the API (with `lastModified`).
- `app/robots.ts`: allow crawling of public pages; disallow on `/me/*`, `/auth`, `/admin`.
- **slug**: generating the slug via transliteration/kebab-case from the name; to preserve readability, one can use a Persian slug (URL-encoded) or a Latin one (the final decision on slug format is in [`05`/DB] and [`12`](./12-open-questions-decisions.md)). **The canonical is always set on the slug-bearing version**; if a route is opened by id (`/events/[id]`), the canonical points to the slug version.
- Private/interactive pages (`/me`, `/auth`, `/review/new`, `/map` interactive) are excluded from indexing with `robots: { index: false }`.

---

## 10. Performance

- **Code splitting:** the App Router splits per-route; in addition, heavy parts use `next/dynamic`:
  - `MapExplorer` and Leaflet → `dynamic(..., { ssr: false })` only in `/map` and `MapPointPicker`.
  - `ReviewWizard`, `AuthModal`, `ReportSheet` → dynamic import at the moment of need (not in the initial feed bundle).
- **Lazy-load images:** all images use `next/image` (`loading="lazy"` by default, `priority` only for the hero/LCP of the vendor page). Defining `remotePatterns` for the ArvanCloud domain; correct `sizes` for feed cards so srcset is optimized.
- **next/image with ArvanCloud:** Next's default loader or a custom loader for the Arvan CDN; modern formats (WebP/AVIF) and responsive sizes.
- **Prefetch:** `next/link` prefetches the route in the viewport by default; React Query uses `prefetchQuery` in a Server Component for the detail data so that clicking from the feed to a Vendor is instant.
- **Bundle budget (MVP target):** initial JS for an important route (Home) `< 180KB gzip`; total initial `< 250KB gzip`. Leaflet/map must not be in the bundle of non-map routes. Monitored with `@next/bundle-analyzer` in CI with a build-failure threshold.
- **Web Vitals targets:** LCP `< 2.5s` (mobile 4G), CLS `< 0.1` (fixed size for images/skeleton), INP `< 200ms`. Persian font with `next/font` (self-host, `display: swap`, subset).
- **Streaming/Suspense:** the secondary parts of the vendor page (reviews, map) are in `<Suspense>` so the shell paints sooner.

---

## 11. Caching

Several layers, from outside to inside:

| Layer | What | TTL / strategy |
|---|---|---|
| **CDN (ArvanCloud)** | assets, images, static/ISR pages | long-cache with hash; ISR pages per the `s-maxage`/`stale-while-revalidate` header |
| **ISR (Next data cache)** | Home, Collection list/detail, Event list, Leaderboard | time-based `revalidate` (Home 60–300s, Collection ~300s, Event list ~60s, Leaderboard ~1h) |
| **On-demand revalidate** | Vendor detail, Collection detail | **cache tag** (`vendor:<id>`, `collection:<id>`) — after moderation/edit the backend hits a webhook at `app/api/revalidate` → `revalidateTag` |
| **React Query (client)** | all client-fetched data | `staleTime` per type (below) + `gcTime` |
| **HTTP (browser)** | GET API responses | per the `Cache-Control` the backend provides ([`06`](./06-backend-architecture.md)) |

**Suggested React Query `staleTime`:**

| Data | staleTime | refetchOnWindowFocus |
|---|---|---|
| `home`, `collections.*`, `vendors.detail` (semi-stable public) | 5 minutes | false |
| `vendors.list/geo` (map/discovery) | 1 minute | false |
| `reviews.byVendor` | 2 minutes | true |
| `events.*` (time-based) | 30 seconds | true |
| `me.*` (personal) | 0 (always stale) | true |
| `leaderboard` | 10 minutes | false |
| `interests`, `tags` (reference) | 24 hours | false |

**Key revalidation strategy:**
- **Vendor:** after a review is approved or a vendor is edited by an admin → the backend calls `revalidateTag('vendor:<id>')` so the SSR/ISR page is refreshed and the JSON-LD/aggregateRating is updated.
- **Collection:** after the order is edited/a vendor is added by an admin → `revalidateTag('collection:<id>')`.
- **client mutation:** after each mutation, `invalidateQueries` for the related key (table §5-1) so client data syncs with the backend; SSR-hydrated data is injected with `HydrationBoundary` so the first render is flicker-free.

---

## 12. UI States (Loading / Empty / Error)

Three standard states for each data-driven section, per the per-flow details in [`02`](./02-user-flows-ux.md) and the base components of [`04`](./04-design-system.md). The tone of all messages is casual and positive (canon 7).

### 12-1. Loading / Skeleton

- Each route has a `loading.tsx` (App Router) that shows a skeleton the same size as the final content (zero CLS).
- For client data (React Query), `isPending` → `<Skeleton/>`; fixed dimensions so the layout doesn't jump.
- **feed:** skeleton of vendor/collection cards (grid). **map:** skeleton of the map + shimmer on the BottomSheet. **profile:** skeleton of the header + badge grid.

### 12-2. Empty State

- A shared component `<EmptyState icon title cta />` with a fitting CTA (canon tone):
  - **feed without featured:** «جاهای محبوب تهران» (popular places in Tehran) fallback + CTA «اولین تجربه‌ت رو ثبت کن» (submit your first experience) ([R]) / «عضو شو و شروع کن» (sign up and get started) (Guest) — [`02`](./02-user-flows-ux.md) §3-b.
  - **map with no result in the viewport:** «این اطراف چیزی پیدا نکردیم — یه‌کم بزن عقب‌تر» (we didn't find anything around here — zoom out a bit) + CTA «جایی رو می‌شناسی؟ اضافه‌ش کن» (know a place? add it).
  - **profile without a review:** «هنوز تجربه‌ای ثبت نکردی» (you haven't submitted any experience yet) + CTA to submit an experience. **without saved:** «هنوز چیزی ذخیره نکردی» (you haven't saved anything yet).
  - **vendor without a review/menu:** «اولین نفر باش!» (be the first!) / «منو هنوز ثبت نشده» (the menu hasn't been added yet).

### 12-3. Error State

- **route-level error:** `error.tsx` per-segment (Next Error Boundary) with reset; the message «الان نمی‌تونیم محتوا رو بیاریم؛ دوباره تلاش کن» (we can't load the content right now; try again) + a retry button.
- **section-level (partial) error:** any feed section that fails → that section is hidden, the rest are shown (graceful degradation — [`02`](./02-user-flows-ux.md) §3-b). Map fails → a message inside the map container with retry without breaking the page.
- **mutation error:** toast + optimistic rollback (§5-3).
- **404/Gone:** an `archived`/`deleted`/`closed` vendor/collection/event → `notFound()` (the `not-found.tsx` page) or an appropriate banner ([`02`](./02-user-flows-ux.md) §3-c/h).

### 12-4. Global Error Boundary

```
app/
├── global-error.tsx    # critical error of the root layout (the whole app) — brand fallback page + "refresh"
├── error.tsx           # Error Boundary at the root segment level
└── (public)/.../error.tsx   # per-segment Error Boundaries to isolate errors
```

- Unexpected errors are reported to Sentry/PostHog (Section [`09`](./09-analytics-tracking.md)) without leaking sensitive information (the mobile number is never logged — canon 4-item 5).
- Principle: **one section's error must never break the whole page**; Error Boundaries are isolated per-feature and always provide a recovery path (retry/refresh).

---

> Decisions requiring approval (the final Persian/Latin slug format, server-side Review draft, exact revalidate/bundle thresholds) are recorded in [`12-open-questions-decisions.md`](./12-open-questions-decisions.md). Any change to an enum/API source/business rule must first be applied in [`00-shared-conventions.md`](./00-shared-conventions.md) and then reflected here.
