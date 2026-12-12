"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapView, type MapPin } from "@/components/map/MapView";
import { pinInPolygon, type AreaPolygon } from "@/components/map/types";
import { VendorCard } from "@/components/cards/VendorCard";
import { Tag } from "@/components/ui/Tag";
import { EmptyState } from "@/components/ui/states";
import { buttonClasses } from "@/components/ui/Button";
import { vendorTypeLabels, vendorTypeEmoji } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

export type MapFilters = {
  type: string | null;
  neighborhood: string | null;
  tag: string | null;
  event: boolean;
};

const TYPES = ["restaurant", "cafe", "fast_food", "juice_ice_cream"];

const TAGS: { slug: string; label: string }[] = [
  { slug: "burger", label: "برگر" },
  { slug: "pizza", label: "پیتزا" },
  { slug: "coffee", label: "قهوه" },
  { slug: "football", label: "مناسب فوتبال" },
  { slug: "mafia", label: "مناسب مافیا" },
  { slug: "date", label: "مناسب دیت" },
  { slug: "budget", label: "اقتصادی" },
];

const NEIGHBORHOODS = ["ولیعصر", "تجریش", "انقلاب", "سعادت‌آباد", "یوسف‌آباد"];

export function MapClient({ pins, filters }: { pins: MapPin[]; filters: MapFilters }) {
  const router = useRouter();

  // Client-side area filter (drawn on the map) — narrows our own DB pins, no map API.
  const [area, setArea] = React.useState<AreaPolygon | null>(null);
  // Two-way highlight: hovering a card lifts its sticker on the map, and vice versa.
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const listPins = React.useMemo(() => (area ? pins.filter((p) => pinInPolygon(p, area)) : pins), [pins, area]);

  const hasFilters =
    Boolean(filters.type) || Boolean(filters.neighborhood) || Boolean(filters.tag) || filters.event;

  /** Build the next URL from a single filter change and navigate (server refilters). */
  const apply = React.useCallback(
    (patch: Partial<MapFilters>) => {
      const next: MapFilters = { ...filters, ...patch };
      const params = new URLSearchParams();
      if (next.type) params.set("type", next.type);
      if (next.neighborhood) params.set("neighborhood", next.neighborhood);
      if (next.tag) params.set("tag", next.tag);
      if (next.event) params.set("event", "1");
      const qs = params.toString();
      router.push(qs ? `/map?${qs}` : "/map");
    },
    [filters, router],
  );

  // Toggle helpers: tapping the active value clears it.
  const toggleType = (t: string) => apply({ type: filters.type === t ? null : t });
  const toggleTag = (t: string) => apply({ tag: filters.tag === t ? null : t });
  const toggleNeighborhood = (n: string) =>
    apply({ neighborhood: filters.neighborhood === n ? null : n });
  const toggleEvent = () => apply({ event: !filters.event });
  const clearAll = () => router.push("/map");

  return (
    <div className="container-app py-5">
      {/* FILTER BAR */}
      <div className="sticky top-16 z-30 -mx-4 mb-5 border-b border-ink-100 bg-canvas/90 px-4 pb-3 pt-1 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:px-4 sm:py-3">
        <div className="flex items-center justify-between gap-3 pb-2">
          <span className="text-sm font-semibold text-ink-700">
            {toFaDigits(listPins.length)} نتیجه
            {area && <span className="ms-1 font-normal text-brand-600">(در محدوده‌ی انتخابی)</span>}
          </span>
          {hasFilters && (
            <button onClick={clearAll} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              پاک کردن فیلترها
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {/* vendor types */}
          <div className="flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <Tag key={t} active={filters.type === t} onClick={() => toggleType(t)} icon={vendorTypeEmoji[t]}>
                {vendorTypeLabels[t]}
              </Tag>
            ))}
            <Tag active={filters.event} onClick={toggleEvent} icon="🎟️">
              ایونت فعال
            </Tag>
          </div>

          {/* key tags */}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
            {TAGS.map((t) => (
              <Tag key={t.slug} active={filters.tag === t.slug} onClick={() => toggleTag(t.slug)} className="shrink-0">
                {t.label}
              </Tag>
            ))}
          </div>

          {/* neighborhoods */}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
            {NEIGHBORHOODS.map((n) => (
              <Tag
                key={n}
                active={filters.neighborhood === n}
                onClick={() => toggleNeighborhood(n)}
                className="shrink-0"
                icon="📍"
              >
                {n}
              </Tag>
            ))}
          </div>
        </div>
      </div>

      {/* BODY: split on desktop (map + list), stacked on mobile */}
      {pins.length === 0 ? (
        <EmptyState
          icon="🗺️"
          title="با این فیلترها چیزی نبود"
          description="یه‌کم فیلترها رو کم کن یا جای جدیدی که می‌شناسی رو اضافه کن."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {hasFilters && (
                <button onClick={clearAll} className={buttonClasses("outline", "sm")}>
                  پاک کردن فیلترها
                </button>
              )}
              <Link href="/add-vendor" className={buttonClasses("primary", "sm")}>
                ➕ اضافه کردن جا
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-5">
          <div className="lg:col-span-3 lg:sticky lg:top-[8.5rem] lg:h-[calc(100vh-10rem)]">
            <MapView pins={pins} onAreaChange={setArea} activeId={activeId} onHoverPin={setActiveId} />
          </div>
          <div className="lg:col-span-2 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto lg:pe-1 no-scrollbar">
            {listPins.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-ink-200 bg-surface-warm/60 px-6 py-10 text-center text-sm text-ink-500">
                توی محدوده‌ای که کشیدی جایی نیست. محدوده رو بزرگ‌تر کن یا پاکش کن.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {listPins.map((p) => (
                  <div
                    key={p.id}
                    onMouseEnter={() => setActiveId(p.id)}
                    onMouseLeave={() => setActiveId((cur) => (cur === p.id ? null : cur))}
                    className={cn(
                      "rounded-[1.4rem] transition duration-300",
                      activeId === p.id && "ring-2 ring-brand-400 ring-offset-2 ring-offset-canvas",
                    )}
                  >
                  <VendorCard
                    vendor={{
                      slug: p.slug,
                      name: p.name,
                      vendor_type: p.vendor_type,
                      neighborhood: p.neighborhood,
                      avg_rating: p.avg_rating,
                      reviews_count: p.reviews_count,
                      image: p.image,
                    }}
                    compact
                  />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
