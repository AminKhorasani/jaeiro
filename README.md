# جایی‌رو (Jaeiro) — MVP

کامیونیتیِ کشف تجربه‌های غذایی تهران (رستوران، کافه، فست‌فود، آبمیوه/بستنی). فارسی، RTL، موبایل‌فرست. وب‌اپ فول‌استک با Next.js + Prisma + PostgreSQL.

> این پیاده‌سازی بر اساس مستندات داخل `docs/` ساخته شده. تصمیمات معماری و انحراف‌ها در [`IMPLEMENTATION_NOTES.md`](./IMPLEMENTATION_NOTES.md) آمده است.

---

## ۱. راه‌اندازی محلی (Local setup)

پیش‌نیازها: **Node.js 20+**, **Docker** (برای PostgreSQL).

```bash
# 1) متغیرهای محیطی
cp .env.example .env

# 2) دیتابیس را بالا بیاور (PostgreSQL روی پورت 5433)
docker compose up -d db

# 3) نصب وابستگی‌ها
npm install

# 4) ساخت اسکیما + داده‌ی اولیه (client + db push + seed)
npm run setup
#   معادل: prisma generate && prisma db push && tsx prisma/seed.ts

# 5) اجرای برنامه
npm run dev      # http://localhost:3000
```

اسکریپت‌های مفید:

| دستور | کار |
|---|---|
| `npm run dev` | اجرای حالت توسعه |
| `npm run build` | بیلد پروداکشن (`prisma generate` + `next build`) |
| `npm start` | اجرای بیلد پروداکشن |
| `npm run db:push` | همگام‌سازی اسکیما با دیتابیس |
| `npm run db:seed` | اجرای داده‌ی اولیه |
| `npm run db:reset` | ریست کامل دیتابیس |
| `npm run setup` | generate + push + seed (یکجا) |

> اگر پورت ۵۴۳۳ یا ۳۰۰۰ اشغال بود، در `.env`/`docker-compose.yml` تغییرشان بده.
> Redis در `docker-compose.yml` برای تطابق با مستندات هست ولی برای اجرای MVP لازم نیست (OTP و rate-limit روی DB پیاده شده‌اند).

---

## ۲. ورود و حساب‌ها (Auth — OTP موک)

ورود با **شماره موبایل + کد تأیید**. provider پیامک در محیط توسعه **موک** است:
- کد تأیید همیشه **`۱۲۳۴۵۶`** است (و در کنسول سرور هم لاگ می‌شود).
- صفحه‌ی ورود کد تست را به‌صورت hint نشان می‌دهد.

حساب‌های seed‌شده:

| نقش | شماره | توضیح |
|---|---|---|
| **super_admin** | `+989120000000` | دسترسی کامل + تنظیم دستی اعتبار |
| **admin** | `+989120000001` | مدیریت محتوا و moderation |
| user | `+989121111111` … `+989126666666` | کاربران عادی نمونه |

ورود به‌عنوان ادمین: برو به `/login`، شماره‌ی ادمین را بزن، کد `۱۲۳۴۵۶` را وارد کن، سپس `/admin`.

---

## ۳. مسیرهای اصلی (Routes)

**کاربری (Public):**
`/` (دیسکاوری فید) · `/map` · `/leaderboard` · `/collections` · `/collections/[slug]` · `/events` · `/events/[slug]` · `/vendors/[slug]` · `/vendors/[slug]/review` · `/chatbot` · `/login` · `/onboarding` · `/profile` · `/users/[id]` · `/add-vendor`

**ادمین (`/admin`، فقط نقش admin/super_admin):**
`/admin` (داشبورد) · `/admin/users` · `/admin/vendors` · `/admin/vendor-submissions` · `/admin/reviews` · `/admin/tags` · `/admin/events` · `/admin/collections` · `/admin/reports` · `/admin/reputation`

**API (`/api/v1/...`):** auth (request-otp/verify-otp/logout) · users/me · onboarding · interests · tags · vendors (+`[id]/save`, `[id]/actions`) · reviews (+`[id]/votes`) · events (+`[id]/actions`) · collections (+`[id]/save`) · vendor-submissions · reports · chatbot/prompts · leaderboard · admin/* (moderation, CRUD, reputation).

---

## ۴. معماری کوتاه

- **Next.js 15 (App Router)** فول‌استک: صفحات RSC + Route Handlers زیر `/api/v1`.
- **Prisma + PostgreSQL** (۲۸ جدول؛ UUID، soft delete، شمارنده‌های denormalized).
- لایه‌ها: `src/lib` (زیرساخت: auth, otp, session, rbac, reputation, analytics, audit, validation) · `src/server` (queries/profile) · `src/app/api` (transport) · `src/components` (UI/cards/actions/admin).
- جزئیات کامل در [`IMPLEMENTATION_NOTES.md`](./IMPLEMENTATION_NOTES.md).

---

## ۵. وضعیت

✅ بیلد پروداکشن سبز (`next build` exit 0) · ✅ دیتابیس seed‌شده و persist واقعی · ✅ moderation-first برای ریویو/وندور · ✅ موتور reputation (ledger + امتیاز + رتبه + badge) · ✅ RBAC + audit log · ✅ OTP + rate-limit.

محدودیت‌های شناخته‌شده و قدم‌های بعدی در انتهای `IMPLEMENTATION_NOTES.md`.
