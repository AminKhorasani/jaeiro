import "server-only";
import { Prisma, type Review, type review_status } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { revokeLedger, recomputeUserScore } from "@/lib/reputation";

/**
 * Review domain rules shared by the public edit path and the admin moderation path,
 * so both produce identical side effects. Getting these out of sync is how reputation
 * and vendor ratings drift.
 */

/**
 * Statuses that occupy a user's single review slot for a vendor.
 * `rejected` and `deleted` free the slot so the user can try again.
 */
export const ACTIVE_REVIEW_STATUSES: review_status[] = ["pending", "approved", "flagged"];

/** Recompute a vendor's avg_rating + reviews_count from its approved (non-deleted) reviews. */
export async function recomputeVendorAggregates(tx: Prisma.TransactionClient, vendorId: string) {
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

/**
 * Undo everything an approval granted: the +10, its ledger row, the denormalized
 * counter, and the review's contribution to the vendor's rating.
 *
 * Called whenever a review leaves `approved` for any reason — rejected, flagged,
 * deleted, or edited back into moderation. Without this, a user could get a review
 * approved and then edit it into spam while keeping the reputation.
 */
export async function revokeApprovedReview(tx: Prisma.TransactionClient, review: Pick<Review, "id" | "user_id" | "vendor_id">) {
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
}

/**
 * The user's current active review for a vendor, if any.
 * Backs the "you already reviewed this place — edit it instead" flow.
 */
export async function findActiveReview(userId: string, vendorId: string) {
  return prisma.review.findFirst({
    where: {
      user_id: userId,
      vendor_id: vendorId,
      deleted_at: null,
      status: { in: ACTIVE_REVIEW_STATUSES },
    },
    select: { id: true, status: true, rating: true },
  });
}

/** Normalize review text for change comparison (whitespace-insensitive). */
function normalizeText(text: string | null | undefined): string {
  return (text ?? "").trim().replace(/\s+/g, " ");
}

/**
 * Does this edit change what a moderator actually approved?
 *
 * Rating, free text, and experience type are the substance of a review, so changing
 * any of them re-enters moderation. Sub-ratings and tags are refinements of an
 * already-approved judgement and do not, which keeps small corrections frictionless.
 */
export function isMeaningfulChange(
  before: Pick<Review, "rating" | "text" | "experience_type">,
  after: { rating?: number; text?: string | null; experience_type?: string },
): boolean {
  if (after.rating !== undefined && after.rating !== before.rating) return true;
  if (after.experience_type !== undefined && after.experience_type !== before.experience_type) return true;
  if (after.text !== undefined && normalizeText(after.text) !== normalizeText(before.text)) return true;
  return false;
}
