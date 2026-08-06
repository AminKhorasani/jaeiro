import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminEventSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = adminEventSchema.parse(await req.json());

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing || existing.deleted_at) throw Errors.notFound("ایونت پیدا نشد.");

    const before = { title: existing.title, status: existing.status, vendor_id: existing.vendor_id };

    const updated = await prisma.$transaction(async (tx) => {
      const e = await tx.event.update({
        where: { id },
        data: {
          title: body.title,
          event_type: body.event_type,
          status: body.status,
          vendor_id: body.vendor_id ?? null,
          description: body.description ?? null,
          start_time: new Date(body.start_time),
          end_time: body.end_time ? new Date(body.end_time) : null,
          location_text: body.location_text ?? null,
          price: body.price != null ? new Prisma.Decimal(body.price) : null,
          reservation_required: body.reservation_required,
          capacity: body.capacity ?? null,
        },
      });
      if (body.cover_image_url) {
        const media = await tx.mediaAsset.create({
          data: { owner_type: "event", owner_id: id, url: body.cover_image_url, uploaded_by: admin.id },
        });
        await tx.event.update({ where: { id }, data: { cover_media_id: media.id } });
      }
      return e;
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "event.update",
      entityType: "event",
      entityId: id,
      before,
      after: { title: updated.title, status: updated.status, vendor_id: updated.vendor_id },
    });

    return ok(updated);
  });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing || existing.deleted_at) throw Errors.notFound("ایونت پیدا نشد.");

    const updated = await prisma.event.update({
      where: { id },
      data: { deleted_at: new Date(), status: "cancelled" },
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "event.delete",
      entityType: "event",
      entityId: id,
      before: { status: existing.status, deleted_at: existing.deleted_at },
      after: { status: updated.status, deleted_at: updated.deleted_at },
    });

    return ok(updated);
  });
}
