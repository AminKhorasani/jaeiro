import Link from "next/link";
import { vendorTypeLabels, priceRangeLabels } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { TYPE_COLOR, thumbFor, vendorCover } from "@/lib/art";

export type VendorCardData = {
  slug: string;
  name: string;
  vendor_type: string;
  neighborhood?: string | null;
  avg_rating?: number | string | null;
  reviews_count?: number | null;
  image?: string | null;
  price_range?: number | null;
  tags?: string[];
};

function RatingPill({ rating, className }: { rating: number; className?: string }) {
  if (rating <= 0) {
    return (
      <span className={cn("rounded-full bg-surface/90 px-2 py-0.5 text-[11px] font-bold text-ink-700 backdrop-blur", className)}>
        جدید
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-night/70 px-2 py-0.5 text-xs font-bold text-white backdrop-blur-md",
        className,
      )}
    >
      <Icon name="star" className="size-3.5 fill-warning text-warning" strokeWidth={1.4} />
      <span className="tnum">{toFaDigits(rating.toFixed(1))}</span>
    </span>
  );
}

/** Price level as four rising bars (currency-neutral — prices here are in toman, not "$"). */
function Price({ level }: { level: number }) {
  const label = `قیمت: ${priceRangeLabels[level] ?? ""}`;
  return (
    <span className="inline-flex items-end gap-[3px]" title={label} aria-label={label} role="img">
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={cn("w-[4px] rounded-full", n <= level ? "bg-brand-500" : "bg-ink-200")}
          style={{ height: `${5 + n * 2.5}px` }}
        />
      ))}
    </span>
  );
}

export function VendorCard({ vendor, compact }: { vendor: VendorCardData; compact?: boolean }) {
  const rating = Number(vendor.avg_rating ?? 0);
  const cover = vendorCover(vendor);
  const typeLabel = vendorTypeLabels[vendor.vendor_type] ?? vendor.vendor_type;
  const color = TYPE_COLOR[vendor.vendor_type] ?? TYPE_COLOR.restaurant;
  const reviews = typeof vendor.reviews_count === "number" ? vendor.reviews_count : 0;

  /* Compact: a horizontal row for dense lists (next to the map). */
  if (compact) {
    return (
      <Link
        href={`/vendors/${vendor.slug}`}
        className="group flex items-center gap-3.5 rounded-[1.4rem] border border-ink-200/70 bg-surface p-2 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-pop"
      >
        <div className={cn("relative size-24 shrink-0 overflow-hidden rounded-2xl sm:size-28", cover.tint)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cover.illustrated ? cover.src : thumbFor(cover.src)}
            alt={cover.illustrated ? "" : vendor.name}
            className="size-full object-cover transition duration-500 ease-brand group-hover:scale-110"
            loading="lazy"
          />
        </div>
        <div className="min-w-0 flex-1 py-1 pe-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color }}>
            <span className="size-1.5 rounded-full" style={{ background: color }} />
            {typeLabel}
          </div>
          <h3 className="mt-0.5 line-clamp-1 font-extrabold text-ink-900 transition-colors group-hover:text-brand-700">
            {vendor.name}
          </h3>
          {vendor.neighborhood && (
            <div className="mt-0.5 flex items-center gap-1 text-sm text-ink-500">
              <Icon name="pin" className="size-3.5 text-ink-400" />
              <span className="truncate">{vendor.neighborhood}</span>
            </div>
          )}
          <div className="mt-2 flex items-center gap-2 text-xs text-ink-500">
            {rating > 0 ? (
              <span className="inline-flex items-center gap-1 font-bold text-ink-800">
                <Icon name="star" className="size-3.5 fill-warning text-warning" strokeWidth={1.4} />
                <span className="tnum">{toFaDigits(rating.toFixed(1))}</span>
              </span>
            ) : (
              <span className="font-bold text-brand-600">جدید</span>
            )}
            {reviews > 0 && <span>· {toFaDigits(reviews)} تجربه</span>}
            {vendor.price_range ? (
              <span className="ms-auto">
                <Price level={vendor.price_range} />
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/vendors/${vendor.slug}`}
      className="group block rounded-[1.6rem] border border-ink-200/60 bg-surface p-2 shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-pop"
    >
      <div className={cn("relative aspect-[4/3] w-full overflow-hidden rounded-[1.15rem]", cover.tint)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover.src}
          alt={cover.illustrated ? "" : vendor.name}
          className={cn(
            "size-full object-cover transition duration-700 ease-brand",
            cover.illustrated ? "group-hover:-rotate-3 group-hover:scale-110" : "group-hover:scale-[1.07]",
          )}
          loading="lazy"
        />
        {!cover.illustrated && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />
        )}
        <span className="absolute end-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-bold text-ink-800 shadow-sm backdrop-blur">
          <span className="size-1.5 rounded-full" style={{ background: color }} />
          {typeLabel}
        </span>
        <RatingPill rating={rating} className="absolute bottom-2.5 start-2.5" />
      </div>

      <div className="px-2 pb-1.5 pt-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-[15px] font-extrabold text-ink-900 transition-colors group-hover:text-brand-700">
            {vendor.name}
          </h3>
          {vendor.price_range ? (
            <span className="shrink-0 pt-0.5 text-sm">
              <Price level={vendor.price_range} />
            </span>
          ) : null}
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-sm text-ink-500">
          {vendor.neighborhood && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <Icon name="pin" className="size-3.5 shrink-0 text-ink-400" />
              <span className="truncate">{vendor.neighborhood}</span>
            </span>
          )}
          {reviews > 0 && (
            <>
              <span className="text-ink-300">·</span>
              <span className="shrink-0">{toFaDigits(reviews)} تجربه</span>
            </>
          )}
        </div>
        {vendor.tags && vendor.tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {vendor.tags.slice(0, 3).map((t) => (
              <span key={t} className="rounded-full bg-surface-warm px-2.5 py-0.5 text-xs font-medium text-ink-600 ring-1 ring-ink-200/70">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
