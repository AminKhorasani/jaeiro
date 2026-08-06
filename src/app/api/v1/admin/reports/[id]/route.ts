import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reportModerationSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { appendLedger, recomputeUserScore, evaluateBadges, REP } from "@/lib/reputation";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = reportModerationSchema.parse(await req.json());

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report) throw Errors.notFound("گزارش پیدا نشد.");

    const before = { status: report.status, is_valid: report.is_valid, resolution_note: report.resolution_note };
    const wasResolvedValid = report.status === "resolved" && report.is_valid === true;
    let credited = false;

    const updated = await prisma.$transaction(async (tx) => {
      const resolving = body.status === "resolved" || body.status === "dismissed";
      const r = await tx.report.update({
        where: { id },
        data: {
          status: body.status,
          is_valid: body.is_valid ?? null,
          resolution_note: body.resolution_note ?? null,
          resolved_by: resolving ? admin.id : null,
          resolved_at: resolving ? new Date() : null,
        },
      });

      // Credit reporter only on first transition into resolved && valid.
      if (body.status === "resolved" && body.is_valid === true && !wasResolvedValid) {
        await tx.user.update({
          where: { id: report.reporter_id },
          data: { valid_reports_count: { increment: 1 } },
        });
        await appendLedger(tx, {
          userId: report.reporter_id,
          sourceType: "report_valid",
          sourceId: report.id,
          delta: REP.validReport,
          reason: "گزارش معتبر",
          createdBy: admin.id,
        });
        await recomputeUserScore(tx, report.reporter_id);
        credited = true;
      }
      return r;
    });

    await audit(prisma, {
      adminId: admin.id,
      action: "report.update",
      entityType: "report",
      entityId: report.id,
      before,
      after: { status: updated.status, is_valid: updated.is_valid, resolution_note: updated.resolution_note },
      note: body.resolution_note ?? null,
    });

    if (credited) await evaluateBadges(report.reporter_id);

    return ok(updated);
  });
}
