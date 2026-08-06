import Link from "next/link";
import { RatingStars } from "@/components/ui/Rating";
import { Tag } from "@/components/ui/Tag";
import { vendorTypeLabels, vendorTypeEmoji, priceRangeLabels } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";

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

export function VendorCard({ vendor, compact }: { vendor: VendorCardData; compact?: boolean }) {
  const rating = Number(vendor.avg_rating ?? 0);
  return (
    <Link href={`/vendors/${vendor.slug}`} className="group block card overflow-hidden transition hover:shadow-pop">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-ink-100">
        {vendor.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={vendor.image} alt={vendor.name} className="size-full object-cover transition group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-brand-100 to-brand-200 text-4xl">
            {vendorTypeEmoji[vendor.vendor_type] ?? "🍽️"}
          </div>
        )}
        <span className="absolute end-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-ink-700 backdrop-blur">
          {vendorTypeLabels[vendor.vendor_type] ?? vendor.vendor_type}
        </span>
      </div>
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-bold text-ink-900">{vendor.name}</h3>
        </div>
        <div className="mt-1 flex items-center gap-2 text-sm text-ink-500">
          {vendor.neighborhood && <span>{vendor.neighborhood}</span>}
          {vendor.price_range && (
            <>
              <span>·</span>
              <span>{priceRangeLabels[vendor.price_range]}</span>
            </>
          )}
        </div>
        <div className="mt-2 flex items-center justify-between">
          <RatingStars value={rating} count={vendor.reviews_count ?? 0} size="sm" />
        </div>
        {!compact && vendor.tags && vendor.tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {vendor.tags.slice(0, 3).map((t) => (
              <Tag key={t} className="px-2 py-0.5 text-xs">
                {t}
              </Tag>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
