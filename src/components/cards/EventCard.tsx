import Link from "next/link";
import { eventTypeLabels } from "@/lib/labels";
import { jalaliParts, toFaDigits } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { simpleCover } from "@/lib/art";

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
  const when = jalaliParts(event.start_time);
  const cover = simpleCover(event.slug, event.image, "event");
  const going = event.going_count ?? 0;
  const interested = event.interested_count ?? 0;
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group block rounded-[1.6rem] border border-ink-200/60 bg-surface p-2 shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-pop"
    >
      <div className={cn("relative aspect-[16/10] w-full overflow-hidden rounded-[1.15rem]", cover.tint)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover.src}
          alt={cover.illustrated ? "" : event.title}
          className={cn(
            "size-full object-cover transition duration-500 ease-brand",
            cover.illustrated ? "group-hover:rotate-2 group-hover:scale-110" : "group-hover:scale-[1.07]",
          )}
          loading="lazy"
        />
        <span className="absolute end-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-surface/90 px-2.5 py-0.5 text-xs font-semibold text-ink-700 shadow-sm backdrop-blur">
          <span aria-hidden>{emoji[event.event_type] ?? "🎟️"}</span>
          {eventTypeLabels[event.event_type] ?? event.event_type}
        </span>
        {/* calendar tile */}
        {when && (
          <span className="absolute bottom-2.5 start-2.5 flex w-12 flex-col overflow-hidden rounded-xl bg-surface text-center shadow-card ring-1 ring-ink-900/5">
            <span className="bg-brand-500 py-0.5 text-[10px] font-bold text-white">{when.month}</span>
            <span className="py-0.5 text-lg font-extrabold leading-tight text-ink-900">{when.day}</span>
          </span>
        )}
      </div>
      <div className="px-2 pb-1.5 pt-3">
        <h3 className="line-clamp-1 text-[15px] font-extrabold text-ink-900 transition-colors group-hover:text-brand-700">{event.title}</h3>
        {event.vendor && (
          <div className="mt-1 flex items-center gap-1 text-sm text-ink-500">
            <Icon name="pin" className="size-3.5 text-ink-400" />
            {event.vendor.name}
          </div>
        )}
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-ink-400">
          {when && (
            <span className="inline-flex items-center gap-1">
              <Icon name="calendar" className="size-3.5" />
              ساعت {when.time}
            </span>
          )}
          {going > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-leaf-50 px-2 py-0.5 font-semibold text-leaf-700">
              <Icon name="users" className="size-3.5" />
              {toFaDigits(going)} نفر می‌رن
            </span>
          ) : interested > 0 ? (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">{toFaDigits(interested)} نفر علاقه‌مند</span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
