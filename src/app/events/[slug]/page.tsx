import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusPill } from "@/components/ui/Tag";
import { EventActions } from "@/components/actions/EventActions";
import { ShareButton } from "@/components/actions/ShareButton";
import { ReportButton } from "@/components/actions/ReportButton";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { eventTypeLabels } from "@/lib/labels";
import { formatJalaliTime, formatToman, toFaDigits } from "@/lib/format";

export const dynamic = "force-dynamic";

const emoji: Record<string, string> = {
  football: "⚽",
  mafia: "🕵️",
  music: "🎵",
  discount: "🏷️",
  occasion: "🎉",
  special_menu: "🍽️",
  tasting: "🥄",
  gathering: "👥",
};

async function getEvent(slug: string) {
  return prisma.event.findFirst({
    where: { slug, deleted_at: null },
    include: {
      cover_media: { select: { url: true } },
      vendor: { select: { name: true, slug: true, latitude: true, longitude: true, address: true } },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) return { title: "ایونت پیدا نشد" };
  const description = event.description?.slice(0, 160) || `${event.title} — ${formatJalaliTime(event.start_time)}`;
  return {
    title: event.title,
    description,
    openGraph: {
      title: event.title,
      description,
      type: "website",
      images: event.cover_media?.url ? [{ url: event.cover_media.url }] : undefined,
    },
  };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();

  const user = await getCurrentUser();
  const myAction = user
    ? (
        await prisma.eventUserAction.findUnique({
          where: { user_id_event_id: { user_id: user.id, event_id: event.id } },
          select: { action_type: true },
        })
      )?.action_type ?? null
    : null;

  const lat = event.latitude != null ? Number(event.latitude) : event.vendor?.latitude != null ? Number(event.vendor.latitude) : null;
  const lng = event.longitude != null ? Number(event.longitude) : event.vendor?.longitude != null ? Number(event.vendor.longitude) : null;
  const directionsHref = lat != null && lng != null ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` : null;
  const typeLabel = eventTypeLabels[event.event_type] ?? event.event_type;

  return (
    <div className="pb-8">
      {/* COVER */}
      <section className="relative aspect-[16/9] w-full overflow-hidden bg-ink-100 sm:aspect-[21/9]">
        {event.cover_media?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={event.cover_media.url} alt={event.title} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-sky-100 to-brand-100 text-7xl">
            {emoji[event.event_type] ?? "🎟️"}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="container-app absolute inset-x-0 bottom-0 pb-5 text-white">
          <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-ink-800 backdrop-blur">
            {emoji[event.event_type]} {typeLabel}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold drop-shadow sm:text-4xl">{event.title}</h1>
        </div>
      </section>

      <div className="container-app grid gap-8 py-6 lg:grid-cols-3">
        {/* MAIN */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card space-y-3 p-4 text-sm text-ink-700">
            <div className="flex items-start gap-2">
              <span>🗓️</span>
              <span>
                {formatJalaliTime(event.start_time)}
                {event.end_time && <> — {formatJalaliTime(event.end_time)}</>}
              </span>
            </div>
            {event.vendor && (
              <div className="flex items-start gap-2">
                <span>📍</span>
                <Link href={`/vendors/${event.vendor.slug}`} className="font-semibold text-brand-600 hover:text-brand-700">
                  {event.vendor.name}
                </Link>
              </div>
            )}
            {event.location_text && !event.vendor && (
              <div className="flex items-start gap-2">
                <span>📍</span>
                <span>{event.location_text}</span>
              </div>
            )}
          </div>

          {event.description && (
            <section>
              <h2 className="mb-2 text-lg font-extrabold text-ink-900">درباره ایونت</h2>
              <p className="whitespace-pre-line leading-8 text-ink-700">{event.description}</p>
            </section>
          )}
        </div>

        {/* SIDE */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card space-y-3 p-4">
            <div className="flex flex-wrap gap-2">
              {event.price != null && <StatusPill tone="brand">{Number(event.price) === 0 ? "رایگان" : formatToman(Number(event.price))}</StatusPill>}
              {event.capacity != null && <StatusPill tone="info">ظرفیت {toFaDigits(event.capacity)} نفر</StatusPill>}
              {event.reservation_required && <StatusPill tone="warning">نیازمند رزرو</StatusPill>}
            </div>

            <EventActions eventId={event.id} initial={myAction} />

            <div className="flex flex-wrap items-center gap-2">
              <ShareButton title={event.title} />
              <ReportButton entityType="event" entityId={event.id} />
            </div>

            {directionsHref && (
              <a href={directionsHref} target="_blank" rel="noreferrer" className="chip border-ink-200 px-3 py-2 text-sm text-ink-700 hover:border-brand-300 hover:text-brand-700">
                🧭 مسیریابی
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
