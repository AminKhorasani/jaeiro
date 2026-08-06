import type { Metadata } from "next";
import { CollectionCard } from "@/components/cards/CollectionCard";
import { EmptyState } from "@/components/ui/states";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "کالکشن‌ها",
  description: "مجموعه‌های دست‌چین‌شده از بهترین جاهای تهران برای هر حال‌وهوا و مناسبت.",
};
export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const rows = await prisma.collection.findMany({
    where: { is_public: true, deleted_at: null },
    include: { cover_media: { select: { url: true } } },
    orderBy: [{ is_featured: "desc" }, { sort_order: "asc" }],
  });

  const collections = rows.map((c) => ({
    slug: c.slug,
    title: c.title,
    description: c.description,
    image: c.cover_media?.url ?? null,
    vendors_count: c.vendors_count,
  }));

  return (
    <div className="container-app py-6">
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold text-ink-900">📚 کالکشن‌ها</h1>
        <p className="mt-1 text-sm text-ink-500">
          مجموعه‌های دست‌چین‌شده برای هر حال‌وهوا و مناسبت — از کافه‌های دنج کار تا جاهای خوب دیت.
        </p>
      </header>

      {collections.length === 0 ? (
        <EmptyState
          icon="📚"
          title="هنوز کالکشنی ساخته نشده"
          description="به‌زودی مجموعه‌های دست‌چین‌شده این‌جا ظاهر می‌شن."
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {collections.map((c) => (
            <CollectionCard key={c.slug} collection={c} />
          ))}
        </div>
      )}
    </div>
  );
}
