import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateReviewSchema } from "@/lib/validation";
import { isMeaningfulChange, recomputeVendorAggregates, revokeApprovedReview } from "@/server/reviews";
import { evaluateBadges } from "@/lib/reputation";
import { track } from "@/lib/analytics";

/** The author's own review, for pre-filling the edit form. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;

    const review = await prisma.review.findFirst({
      where: { id, deleted_at: null },
      include: { tags: { select: { tag_id: true } }, vendor: { select: { name: true, slug: true } } },
    });
    if (!review) throw Errors.notFound("ریویو پیدا نشد.");
    if (review.user_id !== user.id) throw Errors.forbidden("این ریویو مال تو نیست.");

    return ok({ review: { ...review, tag_ids: review.tags.map((t) => t.tag_id) } });
  });
}

/**
 * Edit your own review.
 *
 * An approved review that changes meaningfully (rating, text, or experience type)
 * returns to `pending` and its reputation award is revoked, so a user cannot get a
 * good review approved and then edit it into something else while keeping the +10.
 * Cosmetic edits (sub-ratings, tags) keep the approved status.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const body = updateReviewSchema.parse(await req.json());

    const review = await prisma.review.findFirst({ where: { id, deleted_at: null } });
    if (!review) throw Errors.notFound("ریویو پیدا نشد.");
    if (review.user_id !== user.id) throw Errors.forbidden("فقط نویسنده‌ی ریویو می‌تواند آن را ویرایش کند.");
    if (review.status === "rejected") {
      throw Errors.badRequest("این ریویو رد شده. به‌جای ویرایش، یک تجربه‌ی تازه ثبت کن.");
    }

    const meaningful = isMeaningfulChange(review, body);
    const returnsToModeration = meaningful && review.status === "approved";

    const updated = await prisma.$transaction(async (tx) => {
      if (returnsToModeration) {
        await revokeApprovedReview(tx, review);
      }

      if (body.tag_ids) {
        await tx.reviewTag.deleteMany({ where: { review_id: id } });
        if (body.tag_ids.length) {
          await tx.reviewTag.createMany({
            data: body.tag_ids.map((tag_id) => ({ review_id: id, tag_id })),
            skipDuplicates: true,
          });
        }
      }

      const r = await tx.review.update({
        where: { id },
        data: {
          rating: body.rating ?? undefined,
          food_rating: body.food_rating ?? undefined,
          value_rating: body.value_rating ?? undefined,
          atmosphere_rating: body.atmosphere_rating ?? undefined,
          service_rating: body.service_rating ?? undefined,
          experience_type: body.experience_type ?? undefined,
          text: body.text ?? undefined,
          visited_at: body.visited_at ? new Date(body.visited_at) : undefined,
          ...(returnsToModeration
            ? { status: "pending" as const, moderated_by: null, moderated_at: null, rejection_reason: null }
            : {}),
        },
      });

      // A cosmetic edit of an approved review can still change its rating contribution
      // only when it stayed approved; recompute to be safe.
      if (!returnsToModeration && r.status === "approved") {
        await recomputeVendorAggregates(tx, r.vendor_id);
      }
      return r;
    });

    if (returnsToModeration) await evaluateBadges(user.id);

    await track("review_submitted", {
      userId: user.id,
      properties: { vendor_id: review.vendor_id, edited: true, returned_to_moderation: returnsToModeration },
    });

    return ok({ review: updated, returned_to_moderation: returnsToModeration });
  });
}
