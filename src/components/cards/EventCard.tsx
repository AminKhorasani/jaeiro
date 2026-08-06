import Link from "next/link";
import { Tag } from "@/components/ui/Tag";
import { eventTypeLabels } from "@/lib/labels";
import { formatJalaliTime, toFaDigits } from "@/lib/format";

export type EventCardData = {
  slug: string;
  title: string;
  event_type: string;
  start_time: string | Date;
  image?: string | null;
  vendor?: { name: string; slug: string } | null;
  interested_count?: number;
  going_count?: number;
};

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

export function EventCard({ event }: { event: EventCardData }) {
  return (
    <Link href={`/events/${event.slug}`} className="group block card overflow-hidden transition hover:shadow-pop">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-ink-100">
        {event.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={event.image} alt={event.title} className="size-full object-cover transition group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-sky-100 to-brand-100 text-5xl">
            {emoji[event.event_type] ?? "🎟️"}
          </div>
        )}
        <span className="absolute end-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-ink-700">
          {eventTypeLabels[event.event_type] ?? event.event_type}
        </span>
      </div>
      <div className="p-3.5">
        <h3 className="line-clamp-1 font-bold text-ink-900">{event.title}</h3>
        {event.vendor && <div className="mt-1 text-sm text-ink-500">{event.vendor.name}</div>}
        <div className="mt-2 text-xs text-ink-400">🗓️ {formatJalaliTime(event.start_time)}</div>
        {(event.interested_count || event.going_count) && (
          <div className="mt-2 flex gap-1.5">
            {event.going_count ? <Tag className="px-2 py-0.5 text-xs">{toFaDigits(event.going_count)} نفر می‌رن</Tag> : null}
          </div>
        )}
      </div>
    </Link>
  );
}
