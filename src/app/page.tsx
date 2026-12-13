import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/states";
import { Icon } from "@/components/ui/Icon";
import type { Phase } from "@/components/illustrations/HeroScene";
import { Spot } from "@/components/illustrations/Spot";
import { Reveal } from "@/components/motion/Reveal";
import { EventCard } from "@/components/cards/EventCard";
import { CollectionCard } from "@/components/cards/CollectionCard";
import { UserRankCard } from "@/components/cards/UserRankCard";
import { getCurrentUser } from "@/lib/auth";
import { toFaDigits } from "@/lib/format";
import {
  getActiveEvents,
  getFeaturedCollections,
  getTrending,
  getActiveUsersPreview,
  getHomeStats,
  getRecentExperiences,
  getVendors,
  getHeroVendors,
} from "@/server/queries";
import { TrendsTabs } from "./_home/TrendsTabs";
import { MapHero } from "./_home/MapHero";
import { MomentsSlider } from "./_home/MomentsSlider";
import { ActivityTicker } from "./_home/ActivityTicker";
import { PizzaWheel } from "./_home/PizzaWheel";

export const dynamic = "force-dynamic";

/** Section header: brand slice accent + title + optional "see all" link. */
function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel = "همه",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink-900 sm:text-xl">
          <span className="h-5 w-1.5 rounded-full bg-gradient-to-b from-brand-400 to-brand-600" aria-hidden />
          {title}
        </h2>
        {subtitle && <p className="mt-1 ps-3.5 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-50 hover:text-brand-700"
        >
          {linkLabel}
          <Icon name="arrow-start" className="size-4 transition-transform group-hover:-translate-x-1" />
        </Link>
      )}
    </div>
  );
}


/** Time of day in Tehran, decided on the server so the hero never flickers on hydration. */
function tehranPhase(now = new Date()): Phase {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tehran", hour: "2-digit", hourCycle: "h23" }).format(now),
  );
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 16) return "noon";
  if (hour >= 16 && hour < 20) return "evening";
  return "night";
}

const steps = [
  { spot: "discover" as const, title: "کشف کن", text: "روی نقشه بگرد، کالکشن‌ها رو ببین و برای حال‌وهوای امروزت جا پیدا کن." },
  { spot: "review" as const, title: "برو و تجربه‌ت رو بنویس", text: "بگو برای چی رفتی — دیت، فوتبال، دورهمی — و تجربه‌ت به بقیه کمک می‌کنه." },
  { spot: "trophy" as const, title: "امتیاز بگیر", text: "با هر تجربه‌ی تأییدشده و رأی مفید امتیاز و نشان می‌گیری و تو لیدربورد بالا می‌ری." },
];

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { tag } = await searchParams;
  const [events, collections, trending, activeUsers, stats, user, recent, wheel, heroVendors] = await Promise.all([
    getActiveEvents(12),
    getFeaturedCollections(8),
    getTrending(),
    getActiveUsersPreview(5),
    getHomeStats(),
    getCurrentUser(),
    getRecentExperiences(12),
    getVendors({}, 0, 60),
    getHeroVendors(),
  ]);
  const phase = tehranPhase();

  return (
    <div className="space-y-14 pb-6 sm:space-y-16">
      <div>
        <MapHero vendors={heroVendors} initialPhase={phase} initialTag={tag ?? null} stats={stats} />
        <ActivityTicker items={recent} />
      </div>

      {/* Photo-led "moments" — the mood of each occasion, leading into its places */}
      <Reveal>
        <MomentsSlider initialPhase={phase} />
      </Reveal>

      <div className="container-app space-y-14 sm:space-y-16">
        {/* ───────── PIZZA WHEEL ───────── */}
        {wheel.items.length > 1 && (
          <Reveal as="section">
            <PizzaWheel vendors={wheel.items} />
          </Reveal>
        )}

        {/* ───────── ACTIVE EVENTS ───────── */}
        <Reveal as="section">
          <SectionHeader title="ایونت‌های جاری" subtitle="فوتبال، مافیا، موسیقی و تخفیف‌هایی که الان در جریانه." href="/events" />
          {events.length === 0 ? (
            <EmptyState illustration="ticket" title="فعلاً ایونتی در جریان نیست" description="به‌زودی ایونت‌های جدید اینجا ظاهر می‌شن." />
          ) : (
            <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-3 no-scrollbar sm:mx-0 sm:px-0">
              {events.map((e) => (
                <div key={e.slug} className="w-64 shrink-0 snap-start sm:w-72">
                  <EventCard event={e} />
                </div>
              ))}
            </div>
          )}
        </Reveal>

        {/* ───────── FEATURED COLLECTIONS ───────── */}
        {collections.length > 0 && (
          <Reveal as="section">
            <SectionHeader title="کالکشن‌ها" subtitle="لیست‌های دست‌چین برای هر موقعیت." href="/collections" />
            <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-3 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {collections.slice(0, 4).map((c) => (
                <div key={c.slug} className="w-56 shrink-0 snap-start sm:w-auto">
                  <CollectionCard collection={c} />
                </div>
              ))}
            </div>
          </Reveal>
        )}

        {/* ───────── TRENDS ───────── */}
        <Reveal as="section">
          <SectionHeader title="ترندهای هفته" href="/vendors" linkLabel="همه‌ی جاها" />
          <TrendsTabs trending={trending} />
        </Reveal>

        {/* ───────── ASSISTANT TEASER ───────── */}
        <Reveal as="section">
          <Link
            href="/chatbot"
            className="group relative flex flex-col items-center gap-4 overflow-hidden rounded-3xl border border-brand-200/70 bg-gradient-to-l from-brand-50 via-surface-warm to-surface p-5 transition hover:shadow-pop sm:flex-row sm:p-6"
          >
            <Spot name="chat" className="w-28 shrink-0 sm:w-32" />
            <div className="min-w-0 flex-1 text-center sm:text-start">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h2 className="text-lg font-extrabold text-ink-900">دستیار هوشمند جایی‌رو</h2>
                <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[11px] font-bold text-white">به‌زودی</span>
              </div>
              <p className="mt-1 text-sm leading-7 text-ink-600">
                بپرس «کجا برم؟»؛ سؤالت رو نگه می‌داریم و وقتی دستیار آماده شد بهترین جاها رو برات پیدا می‌کنه.
              </p>
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-ink-200 bg-surface px-3 py-2.5 text-sm text-ink-400 shadow-sm">
                <Icon name="sparkles" className="size-4 text-brand-500" />
                <span className="truncate">مثلاً: یه کافه‌ی دنج برای دیت نزدیک ونک…</span>
                <span className="ms-auto inline-flex items-center gap-1 text-brand-500" aria-hidden>
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </span>
              </div>
            </div>
            <span className={buttonClasses("primary", "md", "shrink-0")}>
              امتحانش کن
              <Icon name="arrow-start" className="size-4 transition-transform group-hover:-translate-x-1" />
            </span>
          </Link>
        </Reveal>

        {/* ───────── HOW IT WORKS (guests) ───────── */}
        {!user && (
          <Reveal as="section">
            <div className="rounded-3xl border border-ink-200/70 bg-surface p-6 shadow-card sm:p-8">
              <div className="mb-6 text-center">
                <h2 className="text-xl font-extrabold text-ink-900 sm:text-2xl">جایی‌رو چطوری کار می‌کنه؟</h2>
                <p className="mt-1.5 text-sm text-ink-500">سه قدم تا اینکه جای بعدی‌ت رو با خیال راحت انتخاب کنی.</p>
              </div>
              <ol className="grid gap-6 sm:grid-cols-3">
                {steps.map((s, i) => (
                  <li key={s.title} className="relative flex flex-col items-center text-center">
                    <Spot name={s.spot} className="w-32" />
                    <span className="mt-1 flex size-7 items-center justify-center rounded-full bg-brand-500 text-sm font-extrabold text-white">
                      {toFaDigits(i + 1)}
                    </span>
                    <h3 className="mt-2 font-bold text-ink-900">{s.title}</h3>
                    <p className="mt-1 max-w-[16rem] text-sm leading-7 text-ink-500">{s.text}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-6 flex justify-center">
                <Link href="/login" className={buttonClasses("primary", "lg")}>
                  عضو کامیونیتی شو
                </Link>
              </div>
            </div>
          </Reveal>
        )}

        {/* ───────── ACTIVE USERS ───────── */}
        {activeUsers.length > 0 && (
          <Reveal as="section">
            <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-center">
              <div className="flex flex-col items-center text-center lg:items-start lg:text-start">
                <Spot name="community" className="w-36" />
                <h2 className="mt-2 text-xl font-extrabold text-ink-900">کاربران فعال هفته</h2>
                <p className="mt-1.5 max-w-sm text-sm leading-7 text-ink-500">
                  آدم‌هایی که با تجربه‌هاشون به بقیه کمک کردن. تو هم می‌تونی اینجا باشی.
                </p>
                <Link href="/leaderboard" className={buttonClasses("outline", "md", "mt-4")}>
                  <Icon name="trophy" className="size-[18px] text-brand-600" />
                  دیدن لیدربورد
                </Link>
              </div>
              <div className="space-y-2.5">
                {activeUsers.map((u, i) => (
                  <UserRankCard key={u.id} user={u} rank={i + 1} />
                ))}
              </div>
            </div>
          </Reveal>
        )}

        {/* ───────── CONTRIBUTE CTA ───────── */}
        <Reveal as="section">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-brand-500 to-brand-600 p-6 text-white sm:p-8">
            <div className="pointer-events-none absolute -start-10 -top-10 size-48 rounded-full bg-white/10 anim-float" />
            <div className="pointer-events-none absolute -bottom-16 end-1/3 size-40 rounded-full bg-white/10 anim-float delay-3" />
            <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-start">
              <div className="rounded-3xl bg-white/95 p-2">
                <Spot name="store" className="w-28" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-extrabold text-white sm:text-2xl">یه جای خوب می‌شناسی که اینجا نیست؟</h2>
                <p className="mt-1.5 text-sm leading-7 text-white/85">
                  معرفیش کن؛ بعد از تأیید به نقشه اضافه می‌شه و <b className="text-white">۲۵ امتیاز</b> می‌گیری.
                </p>
              </div>
              <Link
                href="/add-vendor"
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-lg bg-white px-6 font-bold text-[#B94104] shadow-pop transition hover:bg-[#FFF0E7] active:scale-[0.97]"
              >
                <Icon name="plus" className="size-5" strokeWidth={2.2} />
                معرفی جای جدید
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
