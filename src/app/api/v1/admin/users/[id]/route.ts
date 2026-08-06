import { NextRequest } from "next/server";
import { z } from "zod";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";

const userStatusSchema = z.object({
  status: z.enum(["active", "suspended", "banned", "deleted"]),
  note: z.string().max(300).optional().nullable(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    // admin can suspend/activate; ban + soft-delete require super_admin.
    const body = userStatusSchema.parse(await req.json());
    const admin =
      body.status === "banned" || body.status === "deleted"
        ? await requireSuperAdmin()
        : await requireAdmin();

    const { id } = await params;
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw Errors.notFound("کاربر پیدا نشد.");
    if (target.id === admin.id) throw Errors.badRequest("نمی‌توانی وضعیت حساب خودت را تغییر بدهی.");

    const before = { status: target.status, deleted_at: target.deleted_at };

    const updated = await prisma.user.update({
      where: { id },
      data: {
        status: body.status,
        deleted_at: body.status === "deleted" ? new Date() : null,
      },
    });

    await audit(prisma, {
      adminId: admin.id,
      action: `user.${body.status}`,
      entityType: "user",
      entityId: id,
      before,
      after: { status: updated.status, deleted_at: updated.deleted_at },
      note: body.note ?? null,
    });

    return ok({ id: updated.id, status: updated.status });
  });
}
