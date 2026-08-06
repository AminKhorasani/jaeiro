import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Reputation engine (docs/00 §4 + docs/06).
 * Canonical formula (clamped at 0):
 *   score = 10*approved_reviews + 3*helpful_votes - 1*not_helpful_votes
 *         + 25*approved_submissions + 5*valid_reports + Σ(manual_adjust deltas)
 *
 * Counters are denormalized on `users`; every domain event also appends an audit
 * row to `reputation_ledger`. `recalcUserFromSources` rebuilds counters from the
 * source tables (admin "recalculate"). The formula stays the source of truth for the score.
 */

export const REP = {
  reviewApproved: 10,
  helpfulVote: 3,
  notHelpfulVote: -1,
  submissionApproved: 25,
  validReport: 5,
} as const;

type Db = Prisma.TransactionClient | typeof prisma;

export type LedgerSource =
  | "review_approved"
  | "vote_received"
  | "submission_approved"
  | "report_valid"
  | "manual_adjust";

/** Append an audit row. Dedups non-repeating sources by (user, source_type, source_id). */
export async function appendLedger(
  db: Db,
  params: {
    userId: string;
    sourceType: LedgerSource;
    delta: number;
    sourceId?: string | null;
    reason?: string;
    createdBy?: string | null;
    dedup?: boolean;
  },
): Promise<boolean> {
  const { userId, sourceType, delta, sourceId = null, reason, createdBy = null, dedup = true } = params;
  if (dedup && sourceId) {
    const existing = await db.reputationLedger.findFirst({
      where: { user_id: userId, source_type: sourceType, source_id: sourceId },
      select: { id: true },
    });
    if (existing) return false;
  }
  await db.reputationLedger.create({
    data: { user_id: userId, source_type: sourceType, source_id: sourceId, delta, reason, created_by: createdBy },
  });
  return true;
}

/** Remove audit rows for a source (e.g. review un-approved, vote removed/changed). */
export async function revokeLedger(
  db: Db,
  params: { userId: string; sourceType: LedgerSource; sourceId: string },
): Promise<void> {
  await db.reputationLedger.deleteMany({
    where: { user_id: params.userId, source_type: params.sourceType, source_id: params.sourceId },
  });
}

/** Recompute `users.reputation_score` from denormalized counters + manual adjustments. */
export async function recomputeUserScore(db: Db, userId: string): Promise<number> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      approved_reviews_count: true,
      helpful_votes_received: true,
      not_helpful_votes_received: true,
      approved_submissions_count: true,
      valid_reports_count: true,
    },
  });
  if (!user) return 0;

  const manual = await db.reputationLedger.aggregate({
    where: { user_id: userId, source_type: "manual_adjust" },
    _sum: { delta: true },
  });

  const score =
    REP.reviewApproved * user.approved_reviews_count +
    REP.helpfulVote * user.helpful_votes_received +
    REP.notHelpfulVote * user.not_helpful_votes_received +
    REP.submissionApproved * user.approved_submissions_count +
    REP.validReport * user.valid_reports_count +
    (manual._sum.delta ?? 0);

  const clamped = Math.max(0, score);
  await db.user.update({ where: { id: userId }, data: { reputation_score: clamped } });
  return clamped;
}

/** Rebuild all counters for a user from source tables, then recompute score + badges. */
export async function recalcUserFromSources(userId: string): Promise<number> {
  await prisma.$transaction(async (tx) => {
    const [approvedReviews, helpful, notHelpful, approvedSubs, validReports] = await Promise.all([
      tx.review.count({ where: { user_id: userId, status: "approved", deleted_at: null } }),
      tx.reviewVote.count({ where: { vote_type: "helpful", review: { user_id: userId } } }),
      tx.reviewVote.count({ where: { vote_type: "not_helpful", review: { user_id: userId } } }),
      tx.vendorSubmission.count({ where: { submitted_by: userId, status: "approved" } }),
      tx.report.count({ where: { reporter_id: userId, status: "resolved", is_valid: true } }),
    ]);
    await tx.user.update({
      where: { id: userId },
      data: {
        approved_reviews_count: approvedReviews,
        helpful_votes_received: helpful,
        not_helpful_votes_received: notHelpful,
        approved_submissions_count: approvedSubs,
        valid_reports_count: validReports,
      },
    });
    await recomputeUserScore(tx, userId);
  });
  await evaluateBadges(userId);
  return recomputeRanks().then(() => prisma.user.findUnique({ where: { id: userId } }).then((u) => u?.reputation_score ?? 0));
}

/** Recompute every user's score from sources (admin "recalculate all"). */
export async function recalcAll(): Promise<number> {
  const users = await prisma.user.findMany({ where: { deleted_at: null }, select: { id: true } });
  for (const u of users) {
    await recalcUserFromSources(u.id);
  }
  await recomputeRanks();
  return users.length;
}

/** Dense rank by reputation_score (desc). 1 = top. */
export async function recomputeRanks(): Promise<void> {
  // Simple approach for MVP scale: pull ids ordered, assign sequential rank.
  const users = await prisma.user.findMany({
    where: { deleted_at: null, status: "active" },
    orderBy: [{ reputation_score: "desc" }, { created_at: "asc" }],
    select: { id: true },
  });
  // Batch updates
  await prisma.$transaction(
    users.map((u, i) => prisma.user.update({ where: { id: u.id }, data: { reputation_rank: i + 1 } })),
  );
}

/** Evaluate all active badges for a user and award any newly-earned ones. */
export async function evaluateBadges(userId: string): Promise<string[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      approved_reviews_count: true,
      helpful_votes_received: true,
      approved_submissions_count: true,
      reputation_score: true,
      profile_completion: true,
      display_name: true,
    },
  });
  if (!user) return [];

  const badges = await prisma.badge.findMany({ where: { is_active: true } });
  const owned = await prisma.userBadge.findMany({ where: { user_id: userId }, select: { badge_id: true } });
  const ownedSet = new Set(owned.map((o) => o.badge_id));

  const awarded: string[] = [];
  for (const badge of badges) {
    if (ownedSet.has(badge.id)) continue;
    const value = await resolveCondition(userId, badge.condition_type, user);
    if (value >= badge.condition_value) {
      try {
        await prisma.userBadge.create({ data: { user_id: userId, badge_id: badge.id } });
        awarded.push(badge.slug);
      } catch {
        // unique race — ignore
      }
    }
  }
  return awarded;
}

async function resolveCondition(
  userId: string,
  conditionType: string,
  user: { approved_reviews_count: number; helpful_votes_received: number; approved_submissions_count: number; reputation_score: number; profile_completion: number; display_name: string | null },
): Promise<number> {
  // parametrized conditions: "<base>:<param>"
  const [base, param] = conditionType.split(":");
  switch (base) {
    case "profile_completed":
      return user.display_name && user.profile_completion >= 50 ? 1 : 0;
    case "approved_reviews_count":
      return user.approved_reviews_count;
    case "helpful_votes_received":
      return user.helpful_votes_received;
    case "approved_submissions_count":
      return user.approved_submissions_count;
    case "reputation_score":
      return user.reputation_score;
    case "events_attended_count":
      return prisma.eventUserAction.count({ where: { user_id: userId, action_type: { in: ["going", "went"] } } });
    case "approved_reviews_on_type":
      return prisma.review.count({
        where: { user_id: userId, status: "approved", deleted_at: null, vendor: { vendor_type: param as never } },
      });
    case "approved_reviews_with_tag":
      return prisma.review.count({
        where: {
          user_id: userId,
          status: "approved",
          deleted_at: null,
          vendor: { tags: { some: { tag: { slug: param } } } },
        },
      });
    default:
      return 0;
  }
}
