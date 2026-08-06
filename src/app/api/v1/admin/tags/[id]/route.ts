import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminTagSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { slugify, uniqueSlug } from "@/lib/slug";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = adminTagSchema.parse(await req.json());

    const existing = await prisma.tag.findUnique({ where: { id } });
    if (!existing) throw Errors.notFound("تگ پیدا نشد.");

    // Keep slug stable unless explicitly provided + changed.
    let slug = existing.slug;
    if (body.slug && body.slug !== existing.slug) {
      slug = await uniqueSlug(
        body.slug,
        async (s) =>
          !!(await prisma.tag.findFirst({ where: { slug: s, NOT: { id } }, select: { id: true } })),
      );
    }

    const before = { name_fa: existing.name_fa, category: existing.category, is_active: existing.is_active };

    const tag = await prisma.tag.update({
      where: { id },
      data: {
        slug,
        name_fa: body.name_fa,
        category: body.category,
        icon: body.icon ?? null,
        is_active: body.is_active,
      },
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "tag.update",
      entityType: "tag",
      entityId: id,
      before,
      after: { name_fa: tag.name_fa, category: tag.category, is_active: tag.is_active },
    });

    return ok(tag);
  });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;

    const existing = await prisma.tag.findUnique({ where: { id } });
    if (!existing) throw Errors.notFound("تگ پیدا نشد.");

    // Soft-disable instead of hard delete (relationships preserved).
    const tag = await prisma.tag.update({ where: { id }, data: { is_active: false } });

    await audit(prisma, {
      adminId: admin.id,
      action: "tag.deactivate",
      entityType: "tag",
      entityId: id,
      before: { is_active: existing.is_active },
      after: { is_active: tag.is_active },
    });

    return ok(tag);
  });
}
