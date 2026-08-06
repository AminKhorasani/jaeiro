"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { VendorCard, type VendorCardData } from "@/components/cards/VendorCard";
import { Tag } from "@/components/ui/Tag";
import { EmptyState } from "@/components/ui/states";
import { buttonClasses } from "@/components/ui/Button";
import { vendorTypeLabels, vendorTypeEmoji } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

export type BrowseFilters = {
  q: string;
  type: string | null;
  neighborhood: string | null;
  tag: string | null;
  event: boolean;
  sort: string;
};

type Facets = {
  neighborhoods: string[];
  tags: { slug: string; name_fa: string; category: string }[];
};

const TYPES = ["restaurant", "cafe", "fast_food", "juice_ice_cream"];

const SORT_LABELS: Record<string, string> = {
  rating: "بیشترین امتیاز",
  recent: "جدیدترین",
  reviews: "پرتجربه‌ترین",
  saves: "محبوب‌ترین",
};

/**
 * Vendor discovery: free-text search + facet filters + sort + pagination.
 *
 * Filter state lives in the URL, so every result set is shareable, bookmarkable and
 * back-button friendly, and the server does the filtering (the client never holds the
 * full vendor list).
 */
export function VendorsBrowser({
  items,
  total,
  page,
  pageSize,
  facets,
  filters,
}: {
  items: VendorCardData[];
  total: number;
  page: number;
  pageSize: number;
  facets: Facets;
  filters: BrowseFilters;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState(filters.q);

  // Keep the box in sync when navigation changes the URL (back button, chip reset).
  React.useEffect(() => setQuery(filters.q), [filters.q]);

  const buildHref = React.useCallback(
    (patch: Partial<BrowseFilters & { page: number }>) => {
      const next = { ...filters, page, ...patch };
      const params = new URLSearchParams();
      if (next.q) params.set("q", next.q);
      if (next.type) params.set("type", next.type);
      if (next.neighborhood) params.set("neighborhood", next.neighborhood);
      if (next.tag) params.set("tag", next.tag);
      if (next.event) params.set("event", "1");
      if (next.sort && next.sort !== "rating") params.set("sort", next.sort);
      // Any filter change resets to page 1 unless the caller asked for a page.
      const nextPage = patch.page ?? 1;
      if (nextPage > 1) params.set("page", String(nextPage));
      const qs = params.toString();
      return qs ? `/vendors?${qs}` : "/vendors";
    },
    [filters, page],
  );

  const apply = React.useCallback(
    (patch: Partial<BrowseFilters & { page: number }>) => router.push(buildHref(patch)),
    [router, buildHref],
  );

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    apply({ q: query.trim() });
  }

  const hasFilters =
    Boolean(filters.q || filters.type || filters.neighborhood || filters.tag) || filters.event;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="container-app py-5">
      <header className="mb-4">
        <h1 className="text-2xl font-extrabold text-ink-900 sm:text-3xl">کشف جاها</h1>
        <p className="mt-1 text-sm text-ink-500">
          بین رستوران‌ها، کافه‌ها، فست‌فودها و آبمیوه‌بستنی‌های تهران بگرد.
        </p>
      </header>

      {/* SEARCH + FILTERS */}
      <div className="sticky top-16 z-30 -mx-4 mb-5 border-b border-ink-100 bg-canvas/95 px-4 pb-3 pt-3 backdrop-blur sm:mx-0 sm:rounded-3xl sm:border sm:border-ink-200 sm:px-4 sm:py-4">
        <form onSubmit={submitSearch} className="flex gap-2">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-ink-400">🔍</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="دنبال چی می‌گردی؟ اسم جا، محله، یا مثلاً «برگر»"
              aria-label="جستجوی جاها"
              className="input-base ps-9"
            />
          </div>
          <button type="submit" className={buttonClasses("primary", "md")}>
            بگرد
          </button>
        </form>

        <div className="mt-3 space-y-2.5">
          <div className="flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <Tag
                key={t}
                active={filters.type === t}
                onClick={() => apply({ type: filters.type === t ? null : t })}
                icon={vendorTypeEmoji[t]}
              >
                {vendorTypeLabels[t]}
              </Tag>
            ))}
            <Tag active={filters.event} onClick={() => apply({ event: !filters.event })} icon="🎟️">
              ایونت فعال
            </Tag>
          </div>

          {facets.tags.length > 0 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
              {facets.tags.map((t) => (
                <Tag
                  key={t.slug}
                  active={filters.tag === t.slug}
                  onClick={() => apply({ tag: filters.tag === t.slug ? null : t.slug })}
                  className="shrink-0"
                >
                  {t.name_fa}
                </Tag>
              ))}
            </div>
          )}

          {facets.neighborhoods.length > 0 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
              {facets.neighborhoods.map((n) => (
                <Tag
                  key={n}
                  active={filters.neighborhood === n}
                  onClick={() => apply({ neighborhood: filters.neighborhood === n ? null : n })}
                  className="shrink-0"
                  icon="📍"
                >
                  {n}
                </Tag>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RESULT SUMMARY + SORT */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink-700">
          {total === 0 ? "نتیجه‌ای نبود" : <>{toFaDigits(total)} جا پیدا شد</>}
          {total > pageSize && (
            <span className="ms-1 font-normal text-ink-400">
              (نمایش {toFaDigits(from)}–{toFaDigits(to)})
            </span>
          )}
        </p>

        <div className="flex items-center gap-2">
          {hasFilters && (
            <Link href="/vendors" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              پاک کردن فیلترها
            </Link>
          )}
          <label className="sr-only" htmlFor="vendor-sort">
            ترتیب نمایش
          </label>
          <select
            id="vendor-sort"
            value={filters.sort}
            onChange={(e) => apply({ sort: e.target.value })}
            className="input-base w-auto py-1.5 text-sm"
          >
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* RESULTS */}
      {items.length === 0 ? (
        <EmptyState
          icon="🔍"
          title={filters.q ? `چیزی برای «${filters.q}» پیدا نشد` : "با این فیلترها چیزی نبود"}
          description="یه‌کم فیلترها رو کم کن، یا اگه جایی رو می‌شناسی که این‌جا نیست، خودت اضافه‌ش کن."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {hasFilters && (
                <Link href="/vendors" className={buttonClasses("outline", "sm")}>
                  پاک کردن فیلترها
                </Link>
              )}
              <Link href="/add-vendor" className={buttonClasses("primary", "sm")}>
                ➕ اضافه کردن جا
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((v) => (
            <VendorCard key={v.slug} vendor={v} />
          ))}
        </div>
      )}

      {/* PAGINATION */}
      {totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-2" aria-label="صفحه‌بندی">
          <PageLink href={buildHref({ page: page - 1 })} disabled={page <= 1}>
            → قبلی
          </PageLink>
          <span className="px-3 text-sm text-ink-500">
            صفحه {toFaDigits(page)} از {toFaDigits(totalPages)}
          </span>
          <PageLink href={buildHref({ page: page + 1 })} disabled={page >= totalPages}>
            بعدی ←
          </PageLink>
        </nav>
      )}
    </div>
  );
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const className = cn(
    "rounded-lg border px-3 py-2 text-sm font-semibold transition",
    disabled
      ? "pointer-events-none border-ink-100 text-ink-300"
      : "border-ink-200 text-ink-700 hover:border-brand-300 hover:text-brand-700",
  );
  if (disabled) {
    return (
      <span className={className} aria-disabled="true">
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
