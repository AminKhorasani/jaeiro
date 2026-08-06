import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { voteSchema } from "@/lib/validation";
import { recomputeUserScore, evaluateBadges } from "@/lib/reputation";
import { track } from "@/lib/analytics";
import { enforceLimit, hoursAgo, LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const { vote_type } = voteSchema.parse(await req.json());

    await enforceLimit({
      count: () =>
        prisma.reviewVote.count({ where: { user_id: user.id, created_at: { gte: hoursAgo(1) } } }),
      max: LIMITS.votesPerHour,
      message: "تعداد رأی‌هات در این ساعت زیاد شده. کمی بعد دوباره امتحان کن.",
    });

    const review = await prisma.review.findUnique({
      where: { id },
      select: { id: true, user_id: true, status: true },
    });
    if (!review || review.status !== "approved") throw Errors.notFound("این ریویو پیدا نشد.");
    if (review.user_id === user.id) throw Errors.forbidden("نمی‌تونی به ریویوی خودت رأی بدی.");

    const authorId = review.user_id;

    const { helpful_votes_count, not_helpful_votes_count, my_vote } = await prisma.$transaction(async (tx) => {
      const existing = await tx.reviewVote.findUnique({
        where: { review_id_user_id: { review_id: id, user_id: user.id } },
      });

      let myVote: "helpful" | "not_helpful" | null;
      if (existing && existing.vote_type === vote_type) {
        await tx.reviewVote.delete({ where: { id: existing.id } });
        myVote = null;
      } else if (existing) {
        await tx.reviewVote.update({ where: { id: existing.id }, data: { vote_type } });
        myVote = vote_type;
      } else {
        await tx.reviewVote.create({ data: { review_id: id, user_id: user.id, vote_type } });
        myVote = vote_type;
      }

      // Recompute the review's vote counters from DB.
      const [helpful, notHelpful] = await Promise.all([
        tx.reviewVote.count({ where: { review_id: id, vote_type: "helpful" } }),
        tx.reviewVote.count({ where: { review_id: id, vote_type: "not_helpful" } }),
      ]);
      await tx.review.update({
        where: { id },
        data: { helpful_votes_count: helpful, not_helpful_votes_count: notHelpful },
      });

      // Recompute the review AUTHOR's received-vote counters from DB.
      const [authorHelpful, authorNotHelpful] = await Promise.all([
        tx.reviewVote.count({ where: { vote_type: "helpful", review: { user_id: authorId } } }),
        tx.reviewVote.count({ where: { vote_type: "not_helpful", review: { user_id: authorId } } }),
      ]);
      await tx.user.update({
        where: { id: authorId },
        data: { helpful_votes_received: authorHelpful, not_helpful_votes_received: authorNotHelpful },
      });

      await recomputeUserScore(tx, authorId);

      return { helpful_votes_count: helpful, not_helpful_votes_count: notHelpful, my_vote: myVote };
    });

    await evaluateBadges(authorId);

    await track(vote_type === "helpful" ? "review_voted_helpful" : "review_voted_not_helpful", {
      userId: user.id,
      properties: { review_id: id, my_vote },
    });

    return ok({ helpful_votes_count, not_helpful_votes_count, my_vote });
  });
}
