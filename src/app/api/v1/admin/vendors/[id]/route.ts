import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminVendorSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = adminVendorSchema.parse(await req.json());

    const existing = await prisma.vendor.findUnique({
      where: { id },
      include: { tags: true },
    });
    if (!existing || existing.deleted_at) throw Errors.notFound("وندور پیدا نشد.");

    const before = {
      name: existing.name,
      status: existing.status,
      vendor_type: existing.vendor_type,
      tag_ids: existing.tags.map((t) => t.tag_id),
    };

    const updated = await prisma.$transaction(async (tx) => {
      const v = await tx.vendor.update({
        where: { id },
        data: {
          name: body.name,
          vendor_type: body.vendor_type,
          status: body.status,
          description: body.description ?? null,
          address: body.address ?? null,
          neighborhood: body.neighborhood ?? null,
          latitude: body.latitude != null ? new Prisma.Decimal(body.latitude) : null,
          longitude: body.longitude != null ? new Prisma.Decimal(body.longitude) : null,
          phone: body.phone ?? null,
          price_range: body.price_range ?? null,
          instagram_handle: body.instagram_handle ?? null,
        },
      });

      // Replace vendor_tags
      await tx.vendorTag.deleteMany({ where: { vendor_id: id } });
      if (body.tag_ids.length > 0) {
        await tx.vendorTag.createMany({
          data: body.tag_ids.map((tag_id) => ({ vendor_id: id, tag_id })),
          skipDuplicates: true,
        });
      }

      if (body.hero_image_url) {
        const media = await tx.mediaAsset.create({
          data: { owner_type: "vendor", owner_id: id, url: body.hero_image_url, uploaded_by: admin.id },
        });
        await tx.vendor.update({ where: { id }, data: { hero_media_id: media.id } });
      }
      return v;
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "vendor.update",
      entityType: "vendor",
      entityId: id,
      before,
      after: { name: updated.name, status: updated.status, tag_ids: body.tag_ids },
    });

    return ok(updated);
  });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireSuperAdmin();
    const { id } = await params;

    const existing = await prisma.vendor.findUnique({ where: { id } });
    if (!existing || existing.deleted_at) throw Errors.notFound("وندور پیدا نشد.");

    const updated = await prisma.vendor.update({
      where: { id },
      data: { deleted_at: new Date(), status: "archived" },
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "vendor.archive",
      entityType: "vendor",
      entityId: id,
      before: { status: existing.status, deleted_at: existing.deleted_at },
      after: { status: updated.status, deleted_at: updated.deleted_at },
    });

    return ok(updated);
  });
}
