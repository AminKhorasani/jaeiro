import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reviewModerationSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { appendLedger, recomputeUserScore, evaluateBadges, REP } from "@/lib/reputation";
import { recomputeVendorAggregates, revokeApprovedReview } from "@/server/reviews";
import { track } from "@/lib/analytics";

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
          await revokeApprovedReview(tx, review);
          badgeUser = review.user_id;
        }
        return r;
      }

      // flag / delete — both remove the review from public view, so an approved
      // review must give back its reputation and stop counting toward the vendor's
      // rating. Previously these branches left the +10 in place.
      const isDelete = body.action === "delete";
      const r = await tx.review.update({
        where: { id },
        data: {
          status: isDelete ? "deleted" : "flagged",
          ...(isDelete ? { deleted_at: new Date() } : {}),
          moderated_by: admin.id,
          moderated_at: new Date(),
        },
      });
      if (wasApproved) {
        await revokeApprovedReview(tx, review);
        badgeUser = review.user_id;
      }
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
