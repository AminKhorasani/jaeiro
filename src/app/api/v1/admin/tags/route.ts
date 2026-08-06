import { NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminTagSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { slugify, uniqueSlug } from "@/lib/slug";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const admin = await requireAdmin();
    const body = adminTagSchema.parse(await req.json());

    const slug = await uniqueSlug(
      body.slug || slugify(body.name_fa),
      async (s) => !!(await prisma.tag.findUnique({ where: { slug: s }, select: { id: true } })),
    );

    const tag = await prisma.tag.create({
      data: {
        slug,
        name_fa: body.name_fa,
        category: body.category,
        icon: body.icon ?? undefined,
        is_active: body.is_active,
      },
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "tag.create",
      entityType: "tag",
      entityId: tag.id,
      after: { slug: tag.slug, name_fa: tag.name_fa, category: tag.category },
    });

    return ok(tag, undefined, 201);
  });
}
