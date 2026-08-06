import "server-only";
import { prisma } from "@/lib/prisma";
import { evaluateBadges } from "@/lib/reputation";

/** Profile completion % (docs/00 §4). Verified phone is the prerequisite (not counted). */
export async function computeProfileCompletion(userId: string): Promise<number> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { interests: { select: { id: true } } },
  });
  if (!user) return 0;

  let score = 0;
  if (user.display_name) score += 20;
  if (user.age_range) score += 10;
  if (user.city) score += 10;
  if (user.interests.length >= 3) score += 30;
  if (user.interests.length >= 5) score += 20; // food + vibe interests
  if (user.occupation || user.neighborhood) score += 10;

  const completion = Math.min(100, score);
  await prisma.user.update({ where: { id: userId }, data: { profile_completion: completion } });

  // Award the "newcomer" badge once onboarded.
  await evaluateBadges(userId);
  return completion;
}
