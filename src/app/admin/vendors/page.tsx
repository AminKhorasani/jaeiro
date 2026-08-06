import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { AdminTable, type Column } from "@/components/admin/AdminTable";
import { StatusPill, statusTone } from "@/components/ui/Tag";
import { buttonClasses } from "@/components/ui/Button";
import { vendorTypeLabels, vendorStatusLabels, labelOr } from "@/lib/labels";
import { toFaDigits, formatRating } from "@/lib/format";

export const dynamic = "force-dynamic";

type VendorRow = {
  id: string;
  name: string;
  slug: string;
  vendor_type: string;
  neighborhood: string | null;
  status: string;
  reviews_count: number;
  avg_rating: string;
};

export default async function AdminVendorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const where: Prisma.VendorWhereInput = { deleted_at: null };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { address: { contains: q, mode: "insensitive" } },
    ];
  }

  const vendors = await prisma.vendor.findMany({
    where,
    orderBy: { updated_at: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      slug: true,
      vendor_type: true,
      neighborhood: true,
      status: true,
      reviews_count: true,
      avg_rating: true,
    },
  });

  const rows: VendorRow[] = vendors.map((v) => ({
    id: v.id,
    name: v.name,
    slug: v.slug,
    vendor_type: v.vendor_type,
    neighborhood: v.neighborhood,
    status: v.status,
    reviews_count: v.reviews_count,
    avg_rating: v.avg_rating.toString(),
  }));

  const columns: Column<VendorRow>[] = [
    {
      key: "name",
      header: "نام",
      render: (v) => (
        <div>
          <div className="font-semibold text-ink-900">{v.name}</div>
          <div className="text-xs text-ink-400" dir="ltr">
            {v.slug}
          </div>
        </div>
      ),
    },
    { key: "type", header: "نوع", render: (v) => labelOr(vendorTypeLabels, v.vendor_type) },
    { key: "nb", header: "محله", render: (v) => v.neighborhood || "—" },
    {
      key: "status",
      header: "وضعیت",
      render: (v) => <StatusPill tone={statusTone(v.status)}>{labelOr(vendorStatusLabels, v.status)}</StatusPill>,
    },
    { key: "reviews", header: "ریویو", render: (v) => toFaDigits(v.reviews_count) },
    { key: "rating", header: "امتیاز", render: (v) => `⭐ ${formatRating(v.avg_rating)}` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-ink-900">وندورها</h1>
        <Link href="/admin/vendors/new" className={buttonClasses("primary", "sm")}>
          + وندور جدید
        </Link>
      </div>

      <form className="flex gap-2" action="/admin/vendors">
        <input
          name="q"
          defaultValue={q || ""}
          placeholder="جستجو: نام / slug / آدرس"
          className="input-base max-w-sm"
        />
        <button type="submit" className={buttonClasses("outline", "md")}>
          جستجو
        </button>
      </form>

      <AdminTable
        columns={columns}
        rows={rows}
        rowKey={(v) => v.id}
        emptyLabel="وندوری پیدا نشد."
        actions={(v) => (
          <Link href={`/admin/vendors/${v.id}`} className="text-sm text-brand-600 hover:underline">
            ویرایش ›
          </Link>
        )}
      />
    </div>
  );
}
