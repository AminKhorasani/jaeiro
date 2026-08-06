import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/states";
import { LogoMark } from "@/components/brand/Logo";
import { VendorCard } from "@/components/cards/VendorCard";
import { EventCard } from "@/components/cards/EventCard";
import { CollectionCard } from "@/components/cards/CollectionCard";
import { UserRankCard } from "@/components/cards/UserRankCard";
import {
  getActiveEvents,
  getFeaturedCollections,
  getTrending,
  getActiveUsersPreview,
} from "@/server/queries";
import { TrendsTabs } from "./_home/TrendsTabs";

export const dynamic = "force-dynamic";

/** Section header: title + optional "see all" link. */
function SectionHeader({ title, href, linkLabel = "همه" }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-lg font-extrabold text-ink-900 sm:text-xl">{title}</h2>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
          {linkLabel} ←
        </Link>
      )}
    </div>
  );
}

/** Occasion shortcut chips → /map with a preset filter. */
const occasions: { label: string; emoji: string; href: string }[] = [
  { label: "دیت", emoji: "💕", href: "/map?tag=date" },
  { label: "فوتبال", emoji: "⚽", href: "/map?tag=football" },
  { label: "دورهمی", emoji: "👥", href: "/map?tag=gathering" },
  { label: "مافیا", emoji: "🕵️", href: "/map?tag=mafia" },
  { label: "صبحانه", emoji: "🍳", href: "/map?tag=breakfast" },
  { label: "اقتصادی", emoji: "💰", href: "/map?tag=budget" },
];

export default async function HomePage() {
  const [events, collections, trending, activeUsers] = await Promise.all([
    getActiveEvents(12),
    getFeaturedCollections(8),
    getTrending(),
    getActiveUsersPreview(5),
  ]);

  return (
    <div className="container-app space-y-12 py-6 sm:py-8">
      {/* HERO */}
      <section className="overflow-hidden rounded-3xl border border-ink-200/70 bg-gradient-to-br from-brand-50 via-surface-warm to-leaf-50 p-6 sm:p-10">
        <div className="max-w-2xl">
          <div className="mb-4 flex items-center gap-2.5">
            <LogoMark size={44} priority />
            <span className="text-lg font-extrabold tracking-tight text-brand-600">جایی‌رو</span>
          </div>
          <h1 className="text-2xl font-extrabold leading-tight text-ink-900 sm:text-4xl">
            تجربه‌های غذایی تهران رو کشف کن
          </h1>
          <p className="mt-3 text-base text-ink-600 sm:text-lg">
            جایی‌رو کامیونیتیِ آدم‌هاییه که می‌رن، می‌چشن و تجربه‌شون رو ثبت می‌کنن. ببین بقیه کجا می‌رن،
            جای بعدی‌ت رو پیدا کن.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/map" className={buttonClasses("primary", "lg")}>
              🗺️ دیدن نقشه
            </Link>
            <Link href="/add-vendor" className={buttonClasses("outline", "lg")}>
              ➕ اضافه کردن رستوران
            </Link>
          </div>

          {/* Chatbot teaser — Coming Soon */}
          <Link
            href="/chatbot"
            className="mt-6 flex items-center gap-3 rounded-xl border border-dashed border-brand-200 bg-white/70 p-4 transition hover:border-brand-300 hover:bg-white"
          >
            <span className="text-2xl">🤖</span>
            <div className="min-w-0">
              <div className="font-bold text-ink-800">دستیار هوشمند جایی‌رو به‌زودی…</div>
              <p className="text-sm text-ink-500">
                می‌پرسی «کجا برم؟»، ما برات بهترین جاها رو پیدا می‌کنیم. الان امتحانش کن ←
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* OCCASION SHORTCUTS */}
      <section>
        <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
          {occasions.map((o) => (
            <Link
              key={o.href}
              href={o.href}
              className="chip shrink-0 border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
            >
              <span>{o.emoji}</span>
              {o.label}
            </Link>
          ))}
        </div>
      </section>

      {/* ACTIVE EVENTS */}
      <section>
        <SectionHeader title="ایونت‌های جاری" href="/events" />
        {events.length === 0 ? (
          <EmptyState
            icon="🎟️"
            title="فعلاً ایونتی در جریان نیست"
            description="به‌زودی ایونت‌های جدید اینجا ظاهر می‌شن."
          />
        ) : (
          <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 no-scrollbar sm:mx-0 sm:px-0">
            {events.map((e) => (
              <div key={e.slug} className="w-64 shrink-0 sm:w-72">
                <EventCard event={e} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* FEATURED COLLECTIONS */}
      {collections.length > 0 && (
        <section>
          <SectionHeader title="کالکشن‌ها" href="/collections" />
          <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {collections.map((c) => (
              <div key={c.slug} className="w-56 shrink-0 sm:w-auto">
                <CollectionCard collection={c} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TRENDS */}
      <section>
        <SectionHeader title="ترندهای هفته" />
        <TrendsTabs trending={trending} />
      </section>

      {/* ACTIVE USERS / LEADERBOARD PREVIEW */}
      {activeUsers.length > 0 && (
        <section>
          <SectionHeader title="کاربران فعال هفته" href="/leaderboard" />
          <div className="space-y-2.5">
            {activeUsers.map((u, i) => (
              <UserRankCard key={u.id} user={u} rank={i + 1} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
