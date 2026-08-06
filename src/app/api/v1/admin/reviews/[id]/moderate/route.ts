import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reviewModerationSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { appendLedger, revokeLedger, recomputeUserScore, evaluateBadges, REP } from "@/lib/reputation";
import { track } from "@/lib/analytics";

/** Recompute a vendor's avg_rating + reviews_count from its approved (non-deleted) reviews. */
async function recomputeVendorAggregates(tx: Prisma.TransactionClient, vendorId: string) {
  const agg = await tx.review.aggregate({
    where: { vendor_id: vendorId, status: "approved", deleted_at: null },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await tx.vendor.update({
    where: { id: vendorId },
    data: {
      avg_rating: new Prisma.Decimal((agg._avg.rating ?? 0).toFixed(2)),
      reviews_count: agg._count._all,
    },
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = reviewModerationSchema.parse(await req.json());

    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) throw Errors.notFound("ریویو پیدا نشد.");

    const before = { status: review.status, rejection_reason: review.rejection_reason };
    const wasApproved = review.status === "approved";
    let badgeUser: string | null = null;

    if (body.action === "reject" && !body.rejection_reason) {
      throw Errors.badRequest("دلیل رد الزامی است.");
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (body.action === "approve") {
        const r = await tx.review.update({
          where: { id },
          data: { status: "approved", moderated_by: admin.id, moderated_at: new Date(), rejection_reason: null },
        });
        if (!wasApproved) {
          await tx.user.update({
            where: { id: review.user_id },
            data: { approved_reviews_count: { increment: 1 } },
          });
          await appendLedger(tx, {
            userId: review.user_id,
            sourceType: "review_approved",
            sourceId: review.id,
            delta: REP.reviewApproved,
            reason: "ریویو تأیید شد",
            createdBy: admin.id,
          });
          await recomputeUserScore(tx, review.user_id);
          badgeUser = review.user_id;
        }
        await recomputeVendorAggregates(tx, review.vendor_id);
        return r;
      }

      if (body.action === "reject") {
        const r = await tx.review.update({
          where: { id },
          data: {
            status: "rejected",
            rejection_reason: body.rejection_reason,
            moderated_by: admin.id,
            moderated_at: new Date(),
          },
        });
        if (wasApproved) {
          await tx.user.update({
            where: { id: review.user_id },
            data: { approved_reviews_count: { decrement: 1 } },
          });
          await revokeLedger(tx, {
            userId: review.user_id,
            sourceType: "review_approved",
            sourceId: review.id,
          });
          await recomputeUserScore(tx, review.user_id);
          await recomputeVendorAggregates(tx, review.vendor_id);
          badgeUser = review.user_id;
        }
        return r;
      }

      // flag
      const r = await tx.review.update({
        where: { id },
        data: { status: "flagged", moderated_by: admin.id, moderated_at: new Date() },
      });
      return r;
    });

    await audit(prisma, {
      adminId: admin.id,
      action: `review.${body.action}`,
      entityType: "review",
      entityId: review.id,
      before,
      after: { status: updated.status, rejection_reason: updated.rejection_reason },
      note: body.rejection_reason ?? null,
    });

    if (badgeUser) await evaluateBadges(badgeUser);
    if (body.action === "approve" && !wasApproved) {
      await track("review_approved", { userId: review.user_id, properties: { review_id: review.id } });
    }

    return ok(updated);
  });
}
