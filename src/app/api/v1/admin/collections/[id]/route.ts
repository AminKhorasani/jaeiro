import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminCollectionSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = adminCollectionSchema.parse(await req.json());

    const existing = await prisma.collection.findUnique({
      where: { id },
      include: { vendors: { select: { vendor_id: true } } },
    });
    if (!existing || existing.deleted_at) throw Errors.notFound("کالکشن پیدا نشد.");

    const before = {
      title: existing.title,
      is_featured: existing.is_featured,
      vendor_ids: existing.vendors.map((v) => v.vendor_id),
    };

    const updated = await prisma.$transaction(async (tx) => {
      const c = await tx.collection.update({
        where: { id },
        data: {
          title: body.title,
          description: body.description ?? null,
          is_featured: body.is_featured,
          is_public: body.is_public,
          sort_order: body.sort_order,
          vendors_count: body.vendor_ids.length,
        },
      });

      // Replace collection_vendors with sort_order = index.
      await tx.collectionVendor.deleteMany({ where: { collection_id: id } });
      if (body.vendor_ids.length > 0) {
        await tx.collectionVendor.createMany({
          data: body.vendor_ids.map((vendor_id, i) => ({ collection_id: id, vendor_id, sort_order: i })),
          skipDuplicates: true,
        });
      }

      if (body.cover_image_url) {
        const media = await tx.mediaAsset.create({
          data: { owner_type: "collection", owner_id: id, url: body.cover_image_url, uploaded_by: admin.id },
        });
        await tx.collection.update({ where: { id }, data: { cover_media_id: media.id } });
      }
      return c;
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "collection.update",
      entityType: "collection",
      entityId: id,
      before,
      after: { title: updated.title, is_featured: updated.is_featured, vendor_ids: body.vendor_ids },
    });

    return ok(updated);
  });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;

    const existing = await prisma.collection.findUnique({ where: { id } });
    if (!existing || existing.deleted_at) throw Errors.notFound("کالکشن پیدا نشد.");

    const updated = await prisma.collection.update({
      where: { id },
      data: { deleted_at: new Date(), is_public: false },
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "collection.delete",
      entityType: "collection",
      entityId: id,
      before: { is_public: existing.is_public, deleted_at: existing.deleted_at },
      after: { is_public: updated.is_public, deleted_at: updated.deleted_at },
    });

    return ok(updated);
  });
}
