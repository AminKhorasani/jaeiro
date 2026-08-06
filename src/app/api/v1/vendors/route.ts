import { NextRequest } from "next/server";
import { handle, ok, parsePagination } from "@/lib/api";
import { getVendors, type VendorFilters } from "@/server/queries";

export async function GET(req: NextRequest) {
  return handle(async () => {
    const sp = req.nextUrl.searchParams;
    const { page, pageSize, skip, take } = parsePagination(sp);

    const sortParam = sp.get("sort");
    const sort = (["rating", "recent", "saves", "reviews"] as const).includes(
      sortParam as VendorFilters["sort"] as never,
    )
      ? (sortParam as VendorFilters["sort"])
      : undefined;

    const filters: VendorFilters = {
      type: sp.get("type") || undefined,
      neighborhood: sp.get("neighborhood") || undefined,
      tag: sp.get("tag") || undefined,
      q: sp.get("q") || undefined,
      sort,
    };

    const { items, total } = await getVendors(filters, skip, take);
    return ok(items, { page, pageSize, total });
  });
}
