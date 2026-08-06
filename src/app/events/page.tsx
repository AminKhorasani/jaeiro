import type { Metadata } from "next";
import Link from "next/link";
import { EventCard } from "@/components/cards/EventCard";
import { Tag } from "@/components/ui/Tag";
import { EmptyState } from "@/components/ui/states";
import { prisma } from "@/lib/prisma";
import { eventTypeLabels } from "@/lib/labels";

export const metadata: Metadata = {
  title: "ایونت‌ها",
  description: "ایونت‌های جاری تهران: فوتبال، مافیا، موسیقی، تخفیف، منوی ویژه و دورهمی‌ها.",
};
export const dynamic = "force-dynamic";

const eventTypes = Object.keys(eventTypeLabels);

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const activeType = type && eventTypes.includes(type) ? type : null;

  const rows = await prisma.event.findMany({
    where: {
      status: "active",
      end_time: { gte: new Date() },
      deleted_at: null,
      ...(activeType ? { event_type: activeType as never } : {}),
    },
    include: { cover_media: { select: { url: true } }, vendor: { select: { name: true, slug: true } } },
    orderBy: { start_time: "asc" },
  });

  const events = rows.map((e) => ({
    slug: e.slug,
    title: e.title,
    event_type: e.event_type,
    start_time: e.start_time,
    image: e.cover_media?.url ?? null,
    vendor: e.vendor,
    interested_count: e.interested_count,
    going_count: e.going_count,
  }));

  return (
    <div className="container-app py-6">
      <header className="mb-4">
        <h1 className="text-2xl font-extrabold text-ink-900">🎟️ ایونت‌ها</h1>
        <p className="mt-1 text-sm text-ink-500">ببین این روزها کجا چه خبره و جای بعدی‌ت رو پیدا کن.</p>
      </header>

      {/* TYPE FILTER */}
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href="/events">
          <Tag active={!activeType} className="shrink-0">همه</Tag>
        </Link>
        {eventTypes.map((t) => (
          <Link key={t} href={`/events?type=${t}`}>
            <Tag active={activeType === t} className="shrink-0">{eventTypeLabels[t]}</Tag>
          </Link>
        ))}
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon="🎟️"
          title={activeType ? "ایونتی با این نوع پیدا نشد" : "فعلاً ایونتی در جریان نیست"}
          description={activeType ? "نوع دیگه‌ای رو امتحان کن یا همه رو ببین." : "به‌زودی ایونت‌های جدید این‌جا ظاهر می‌شن."}
          action={
            activeType ? (
              <Link href="/events" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                دیدن همه ایونت‌ها ←
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <EventCard key={e.slug} event={e} />
          ))}
        </div>
      )}
    </div>
  );
}
