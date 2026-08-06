import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { recalcUserFromSources } from "@/lib/reputation";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;

    const user = await prisma.user.findUnique({ where: { id }, select: { id: true, reputation_score: true } });
    if (!user) throw Errors.notFound("کاربر پیدا نشد.");

    const before = { reputation_score: user.reputation_score };
    const score = await recalcUserFromSources(id);

    await audit(prisma, {
      adminId: admin.id,
      action: "reputation.recalc",
      entityType: "user",
      entityId: id,
      before,
      after: { reputation_score: score },
    });

    return ok({ id, reputation_score: score });
  });
}
