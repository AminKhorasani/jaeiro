import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { EventForm, isoToLocalInput, type VendorOption, type EventFormValues } from "@/components/admin/EventForm";

export const dynamic = "force-dynamic";

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [event, vendors] = await Promise.all([
    prisma.event.findUnique({ where: { id } }),
    prisma.vendor.findMany({
      where: { deleted_at: null },
      orderBy: { name: "asc" },
      take: 500,
      select: { id: true, name: true },
    }),
  ]);

  if (!event || event.deleted_at) notFound();

  const initial: Partial<EventFormValues> = {
    id: event.id,
    title: event.title,
    event_type: event.event_type,
    status: event.status,
    vendor_id: event.vendor_id || "",
    description: event.description || "",
    start_time: isoToLocalInput(event.start_time.toISOString()),
    end_time: event.end_time ? isoToLocalInput(event.end_time.toISOString()) : "",
    location_text: event.location_text || "",
    price: event.price != null ? event.price.toString() : "",
    reservation_required: event.reservation_required,
    capacity: event.capacity != null ? String(event.capacity) : "",
    cover_image_url: "",
  };

  return <EventForm initial={initial} vendors={vendors as VendorOption[]} />;
}
