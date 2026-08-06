import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminTable, type Column } from "@/components/admin/AdminTable";
import { StatusPill } from "@/components/ui/Tag";
import { buttonClasses } from "@/components/ui/Button";
import { toFaDigits } from "@/lib/format";

export const dynamic = "force-dynamic";

type CollectionRow = {
  id: string;
  title: string;
  slug: string;
  vendors_count: number;
  is_featured: boolean;
  is_public: boolean;
  sort_order: number;
};

export default async function AdminCollectionsPage() {
  const collections = await prisma.collection.findMany({
    where: { deleted_at: null },
    orderBy: [{ sort_order: "asc" }, { created_at: "desc" }],
    take: 100,
    select: {
      id: true,
      title: true,
      slug: true,
      vendors_count: true,
      is_featured: true,
      is_public: true,
      sort_order: true,
    },
  });

  const columns: Column<CollectionRow>[] = [
    {
      key: "title",
      header: "عنوان",
      render: (c) => (
        <div>
          <div className="font-semibold text-ink-900">{c.title}</div>
          <div className="text-xs text-ink-400" dir="ltr">
            {c.slug}
          </div>
        </div>
      ),
    },
    { key: "count", header: "تعداد وندور", render: (c) => toFaDigits(c.vendors_count) },
    {
      key: "featured",
      header: "ویژه",
      render: (c) => (c.is_featured ? <StatusPill tone="brand">ویژه</StatusPill> : "—"),
    },
    {
      key: "public",
      header: "عمومی",
      render: (c) => (
        <StatusPill tone={c.is_public ? "success" : "neutral"}>{c.is_public ? "بله" : "خیر"}</StatusPill>
      ),
    },
    { key: "sort", header: "ترتیب", render: (c) => toFaDigits(c.sort_order) },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-ink-900">کالکشن‌ها</h1>
        <Link href="/admin/collections/new" className={buttonClasses("primary", "sm")}>
          + کالکشن جدید
        </Link>
      </div>

      <AdminTable
        columns={columns}
        rows={collections}
        rowKey={(c) => c.id}
        emptyLabel="کالکشنی وجود ندارد."
        actions={(c) => (
          <Link href={`/admin/collections/${c.id}`} className="text-sm text-brand-600 hover:underline">
            ویرایش ›
          </Link>
        )}
      />
    </div>
  );
}
