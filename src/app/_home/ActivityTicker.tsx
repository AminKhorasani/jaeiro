import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { experienceTypeShort } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";

export type TickerItem = {
  id: string;
  rating: number;
  experience_type: string;
  author: string | null;
  vendor: { name: string; slug: string };
};

function Items({ items, hidden }: { items: TickerItem[]; hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center gap-3 pe-3" aria-hidden={hidden || undefined}>
      {items.map((it) => (
        <li key={it.id}>
          <Link
            href={`/vendors/${it.vendor.slug}`}
            tabIndex={hidden ? -1 : undefined}
            className="flex items-center gap-2 whitespace-nowrap rounded-full border border-ink-200/70 bg-surface py-1 pe-3 ps-1 text-sm text-ink-600 transition hover:border-brand-300 hover:text-ink-900"
          >
            <Avatar name={it.author} size={26} />
            <span className="font-semibold text-ink-800">{it.author ?? "کاربر جایی‌رو"}</span>
            <Icon name="arrow-start" className="size-3.5 text-ink-300" />
            <span className="font-semibold text-brand-700">{it.vendor.name}</span>
            <span className="inline-flex items-center gap-0.5 font-bold text-ink-800 tnum">
              <Icon name="star" className="size-3.5 fill-warning text-warning" strokeWidth={1.4} />
              {toFaDigits(it.rating)}
            </span>
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
              {experienceTypeShort[it.experience_type] ?? it.experience_type}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A slow band of the latest approved experiences — the community, visibly alive. */
export function ActivityTicker({ items }: { items: TickerItem[] }) {
  if (items.length < 4) return null;
  return (
    <section aria-label="تازه‌ترین تجربه‌ها" className="border-b border-ink-200/50 bg-surface-warm/70">
      <div className="container-app flex items-center gap-3 py-2.5">
        <span className="hidden shrink-0 items-center gap-2 text-xs font-bold text-ink-700 sm:inline-flex">
          <span className="relative flex size-2">
            <span className="absolute inset-0 rounded-full bg-leaf-500 anim-pulse-ring" />
            <span className="relative size-2 rounded-full bg-leaf-500" />
          </span>
          تازه‌ترین تجربه‌ها
        </span>
        <div className="marquee min-w-0 flex-1" style={{ ["--marquee-duration" as string]: `${items.length * 6}s` }}>
          <div className="marquee-track">
            <Items items={items} />
            <Items items={items} hidden />
          </div>
        </div>
      </div>
    </section>
  );
}
