import { prisma } from "@/lib/prisma";
import { VendorForm, type TagOption } from "@/components/admin/VendorForm";

export const dynamic = "force-dynamic";

export default async function NewVendorPage() {
  const tags = await prisma.tag.findMany({
    where: { is_active: true },
    orderBy: [{ category: "asc" }, { name_fa: "asc" }],
    select: { id: true, name_fa: true, category: true },
  });
  return <VendorForm tags={tags as TagOption[]} />;
}
