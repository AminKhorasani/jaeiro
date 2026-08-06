import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CollectionForm, type VendorOption, type CollectionFormValues } from "@/components/admin/CollectionForm";

export const dynamic = "force-dynamic";

export default async function EditCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [collection, vendors] = await Promise.all([
    prisma.collection.findUnique({
      where: { id },
      include: { vendors: { orderBy: { sort_order: "asc" }, select: { vendor_id: true } } },
    }),
    prisma.vendor.findMany({
      where: { deleted_at: null },
      orderBy: { name: "asc" },
      take: 1000,
      select: { id: true, name: true },
    }),
  ]);

  if (!collection || collection.deleted_at) notFound();

  const initial: Partial<CollectionFormValues> = {
    id: collection.id,
    title: collection.title,
    description: collection.description || "",
    is_featured: collection.is_featured,
    is_public: collection.is_public,
    sort_order: String(collection.sort_order),
    cover_image_url: "",
    vendor_ids: collection.vendors.map((v) => v.vendor_id),
  };

  return <CollectionForm initial={initial} vendors={vendors as VendorOption[]} />;
}
