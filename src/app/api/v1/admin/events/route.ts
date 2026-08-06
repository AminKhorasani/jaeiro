import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminEventSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { slugify, uniqueSlug } from "@/lib/slug";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const admin = await requireAdmin();
    const body = adminEventSchema.parse(await req.json());

    const slug = await uniqueSlug(
      slugify(body.title),
      async (s) => !!(await prisma.event.findUnique({ where: { slug: s }, select: { id: true } })),
    );

    const event = await prisma.$transaction(async (tx) => {
      const e = await tx.event.create({
        data: {
          slug,
          title: body.title,
          event_type: body.event_type,
          status: body.status,
          vendor_id: body.vendor_id ?? undefined,
          description: body.description ?? undefined,
          start_time: new Date(body.start_time),
          end_time: body.end_time ? new Date(body.end_time) : undefined,
          location_text: body.location_text ?? undefined,
          price: body.price != null ? new Prisma.Decimal(body.price) : undefined,
          reservation_required: body.reservation_required,
          capacity: body.capacity ?? undefined,
          created_by: admin.id,
        },
      });
      if (body.cover_image_url) {
        const media = await tx.mediaAsset.create({
          data: { owner_type: "event", owner_id: e.id, url: body.cover_image_url, uploaded_by: admin.id },
        });
        await tx.event.update({ where: { id: e.id }, data: { cover_media_id: media.id } });
      }
      return e;
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "event.create",
      entityType: "event",
      entityId: event.id,
      after: { title: event.title, slug: event.slug, status: event.status },
    });

    return ok(event, undefined, 201);
  });
}
