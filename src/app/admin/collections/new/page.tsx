import { prisma } from "@/lib/prisma";
import { CollectionForm, type VendorOption } from "@/components/admin/CollectionForm";

export const dynamic = "force-dynamic";

export default async function NewCollectionPage() {
  const vendors = await prisma.vendor.findMany({
    where: { deleted_at: null },
    orderBy: { name: "asc" },
    take: 1000,
    select: { id: true, name: true },
  });
  return <CollectionForm vendors={vendors as VendorOption[]} />;
}
