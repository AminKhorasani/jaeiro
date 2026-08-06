import { prisma } from "@/lib/prisma";
import { EventForm, type VendorOption } from "@/components/admin/EventForm";

export const dynamic = "force-dynamic";

export default async function NewEventPage() {
  const vendors = await prisma.vendor.findMany({
    where: { deleted_at: null },
    orderBy: { name: "asc" },
    take: 500,
    select: { id: true, name: true },
  });
  return <EventForm vendors={vendors as VendorOption[]} />;
}
