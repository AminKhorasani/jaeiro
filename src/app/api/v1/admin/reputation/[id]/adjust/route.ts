import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reputationAdjustSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { appendLedger, recomputeUserScore, recomputeRanks } from "@/lib/reputation";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireSuperAdmin();
    const { id } = await params;
    const body = reputationAdjustSchema.parse(await req.json());

    const user = await prisma.user.findUnique({ where: { id }, select: { id: true, reputation_score: true } });
    if (!user) throw Errors.notFound("کاربر پیدا نشد.");

    const before = { reputation_score: user.reputation_score };

    await appendLedger(prisma, {
      userId: id,
      sourceType: "manual_adjust",
      delta: body.delta,
      reason: body.reason,
      createdBy: admin.id,
      dedup: false,
    });
    const score = await recomputeUserScore(prisma, id);
    await recomputeRanks();

    await audit(prisma, {
      adminId: admin.id,
      action: "reputation.adjust",
      entityType: "user",
      entityId: id,
      before,
      after: { reputation_score: score, delta: body.delta },
      note: body.reason,
    });

    return ok({ id, reputation_score: score });
  });
}
