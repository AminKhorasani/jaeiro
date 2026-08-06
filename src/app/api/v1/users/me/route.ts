import { NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toSelfUser } from "@/lib/serializers";
import { updateProfileSchema } from "@/lib/validation";
import { computeProfileCompletion } from "@/server/profile";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return ok({ user: toSelfUser(user) });
  });
}

export async function PATCH(req: NextRequest) {
  return handle(async () => {
    const user = await requireUser();
    const body = updateProfileSchema.parse(await req.json());

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          display_name: body.display_name ?? undefined,
          age_range: body.age_range ?? undefined,
          city: body.city ?? undefined,
          neighborhood: body.neighborhood ?? undefined,
          occupation: body.occupation ?? undefined,
          bio: body.bio ?? undefined,
        },
      });
      if (body.interest_ids) {
        await tx.userInterest.deleteMany({ where: { user_id: user.id } });
        if (body.interest_ids.length) {
          await tx.userInterest.createMany({
            data: body.interest_ids.map((interest_id) => ({ user_id: user.id, interest_id })),
            skipDuplicates: true,
          });
        }
      }
    });

    await computeProfileCompletion(user.id);
    const fresh = await prisma.user.findUnique({ where: { id: user.id } });
    return ok({ user: toSelfUser(fresh!) });
  });
}
