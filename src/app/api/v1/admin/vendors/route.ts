import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminVendorSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { slugify, uniqueSlug } from "@/lib/slug";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const admin = await requireAdmin();
    const body = adminVendorSchema.parse(await req.json());

    const slug = await uniqueSlug(
      slugify(body.name),
      async (s) => !!(await prisma.vendor.findUnique({ where: { slug: s }, select: { id: true } })),
    );

    const vendor = await prisma.$transaction(async (tx) => {
      const v = await tx.vendor.create({
        data: {
          slug,
          name: body.name,
          vendor_type: body.vendor_type,
          status: body.status,
          description: body.description ?? undefined,
          address: body.address ?? undefined,
          neighborhood: body.neighborhood ?? undefined,
          latitude: body.latitude != null ? new Prisma.Decimal(body.latitude) : undefined,
          longitude: body.longitude != null ? new Prisma.Decimal(body.longitude) : undefined,
          phone: body.phone ?? undefined,
          price_range: body.price_range ?? undefined,
          instagram_handle: body.instagram_handle ?? undefined,
          created_by: admin.id,
          tags: { create: body.tag_ids.map((tag_id) => ({ tag_id })) },
        },
      });

      if (body.hero_image_url) {
        const media = await tx.mediaAsset.create({
          data: { owner_type: "vendor", owner_id: v.id, url: body.hero_image_url, uploaded_by: admin.id },
        });
        await tx.vendor.update({ where: { id: v.id }, data: { hero_media_id: media.id } });
      }
      return v;
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "vendor.create",
      entityType: "vendor",
      entityId: vendor.id,
      after: { name: vendor.name, slug: vendor.slug, status: vendor.status },
    });

    return ok(vendor, undefined, 201);
  });
}
