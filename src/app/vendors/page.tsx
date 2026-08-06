import type { Metadata } from "next";
import { getVendors, getFilterFacets, type VendorFilters } from "@/server/queries";
import { getCurrentUser } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { VendorsBrowser } from "./VendorsBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "کشف جاها",
  description:
    "بین رستوران‌ها، کافه‌ها، فست‌فودها و آبمیوه/بستنی‌های تهران بگرد. با اسم، محله، تگ و امتیاز فیلتر کن.",
};

const PAGE_SIZE = 24;

type SP = Record<string, string | undefined>;

const SORTS = ["rating", "recent", "reviews", "saves"] as const;

function parseSort(value: string | undefined): VendorFilters["sort"] {
  return (SORTS as readonly string[]).includes(value ?? "") ? (value as VendorFilters["sort"]) : "rating";
}

export default async function VendorsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;

  const page = Math.max(1, Number(sp.page) || 1);
  const filters: VendorFilters = {
    q: sp.q?.trim() || undefined,
    type: sp.type || undefined,
    neighborhood: sp.neighborhood || undefined,
    tag: sp.tag || undefined,
    hasActiveEvent: sp.event === "1" || undefined,
    sort: parseSort(sp.sort),
  };

  const [{ items, total }, facets, user] = await Promise.all([
    getVendors(filters, (page - 1) * PAGE_SIZE, PAGE_SIZE),
    getFilterFacets(),
    getCurrentUser(),
  ]);

  // Server-side analytics only; the query text itself is dropped by the PII scrubber.
  if (filters.q) {
    await track("map_filter_applied", {
      userId: user?.id ?? null,
      properties: { surface: "vendors_browse", has_query: true, results: total },
    });
  }

  return (
    <VendorsBrowser
      items={items}
      total={total}
      page={page}
      pageSize={PAGE_SIZE}
      facets={facets}
      filters={{
        q: sp.q ?? "",
        type: sp.type ?? null,
        neighborhood: sp.neighborhood ?? null,
        tag: sp.tag ?? null,
        event: sp.event === "1",
        sort: parseSort(sp.sort) ?? "rating",
      }}
    />
  );
}
