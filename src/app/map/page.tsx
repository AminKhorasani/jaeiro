import { getMapVendors, type VendorFilters } from "@/server/queries";
import { getCurrentUser } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { MapClient } from "./MapClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "نقشه",
  description: "روی نقشه‌ی تهران رستوران‌ها، کافه‌ها، فست‌فودها و آبمیوه/بستنی‌ها رو کشف کن.",
};

type SP = Record<string, string | undefined>;

function buildFilters(sp: SP): VendorFilters {
  const f: VendorFilters = {};
  if (sp.type) f.type = sp.type;
  if (sp.neighborhood) f.neighborhood = sp.neighborhood;
  if (sp.tag) f.tag = sp.tag;
  if (sp.event === "1") f.hasActiveEvent = true;
  return f;
}

export default async function MapPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const filters = buildFilters(sp);

  const [pins, user] = await Promise.all([getMapVendors(filters), getCurrentUser()]);

  // Server-side analytics only.
  await track("map_opened", { userId: user?.id ?? null });
  const hasFilters = Object.keys(filters).length > 0;
  if (hasFilters) {
    await track("map_filter_applied", {
      userId: user?.id ?? null,
      properties: {
        type: filters.type,
        neighborhood: filters.neighborhood,
        tag: filters.tag,
        hasActiveEvent: filters.hasActiveEvent,
      },
    });
  }

  return (
    <MapClient
      pins={pins}
      filters={{
        type: sp.type ?? null,
        neighborhood: sp.neighborhood ?? null,
        tag: sp.tag ?? null,
        event: sp.event === "1",
      }}
    />
  );
}
