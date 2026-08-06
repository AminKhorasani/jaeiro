import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { VendorForm, type TagOption, type VendorFormValues } from "@/components/admin/VendorForm";

export const dynamic = "force-dynamic";

export default async function EditVendorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [vendor, tags] = await Promise.all([
    prisma.vendor.findUnique({
      where: { id },
      include: { tags: { select: { tag_id: true } } },
    }),
    prisma.tag.findMany({
      where: { is_active: true },
      orderBy: [{ category: "asc" }, { name_fa: "asc" }],
      select: { id: true, name_fa: true, category: true },
    }),
  ]);

  if (!vendor || vendor.deleted_at) notFound();

  const initial: Partial<VendorFormValues> = {
    id: vendor.id,
    name: vendor.name,
    vendor_type: vendor.vendor_type,
    status: vendor.status,
    description: vendor.description || "",
    address: vendor.address || "",
    neighborhood: vendor.neighborhood || "",
    latitude: vendor.latitude != null ? vendor.latitude.toString() : "",
    longitude: vendor.longitude != null ? vendor.longitude.toString() : "",
    phone: vendor.phone || "",
    price_range: vendor.price_range != null ? String(vendor.price_range) : "",
    instagram_handle: vendor.instagram_handle || "",
    hero_image_url: "",
    tag_ids: vendor.tags.map((t) => t.tag_id),
  };

  return <VendorForm initial={initial} tags={tags as TagOption[]} />;
}
