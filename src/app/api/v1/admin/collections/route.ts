import { NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminCollectionSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { slugify, uniqueSlug } from "@/lib/slug";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const admin = await requireAdmin();
    const body = adminCollectionSchema.parse(await req.json());

    const slug = await uniqueSlug(
      slugify(body.title),
      async (s) => !!(await prisma.collection.findUnique({ where: { slug: s }, select: { id: true } })),
    );

    const collection = await prisma.$transaction(async (tx) => {
      const c = await tx.collection.create({
        data: {
          slug,
          title: body.title,
          description: body.description ?? undefined,
          is_featured: body.is_featured,
          is_public: body.is_public,
          sort_order: body.sort_order,
          vendors_count: body.vendor_ids.length,
          created_by: admin.id,
          vendors: {
            create: body.vendor_ids.map((vendor_id, i) => ({ vendor_id, sort_order: i })),
          },
        },
      });
      if (body.cover_image_url) {
        const media = await tx.mediaAsset.create({
          data: { owner_type: "collection", owner_id: c.id, url: body.cover_image_url, uploaded_by: admin.id },
        });
        await tx.collection.update({ where: { id: c.id }, data: { cover_media_id: media.id } });
      }
      return c;
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "collection.create",
      entityType: "collection",
      entityId: collection.id,
      after: { title: collection.title, slug: collection.slug, vendors_count: collection.vendors_count },
    });

    return ok(collection, undefined, 201);
  });
}
