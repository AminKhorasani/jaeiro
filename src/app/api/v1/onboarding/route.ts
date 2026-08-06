import { NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toSelfUser } from "@/lib/serializers";
import { onboardingSchema } from "@/lib/validation";
import { computeProfileCompletion } from "@/server/profile";
import { track } from "@/lib/analytics";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const user = await requireUser();
    const body = onboardingSchema.parse(await req.json());

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          display_name: body.display_name,
          age_range: body.age_range ?? undefined,
          city: body.city,
          neighborhood: body.neighborhood ?? undefined,
          occupation: body.occupation ?? undefined,
        },
      });
      await tx.userInterest.deleteMany({ where: { user_id: user.id } });
      await tx.userInterest.createMany({
        data: body.interest_ids.map((interest_id) => ({ user_id: user.id, interest_id })),
        skipDuplicates: true,
      });
    });

    await computeProfileCompletion(user.id);
    await track("onboarding_completed", { userId: user.id });

    const fresh = await prisma.user.findUnique({ where: { id: user.id } });
    return ok({ user: toSelfUser(fresh!) });
  });
}
