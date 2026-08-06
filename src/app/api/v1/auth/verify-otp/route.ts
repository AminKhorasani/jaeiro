import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { verifyOtpSchema } from "@/lib/validation";
import { verifyOtp } from "@/lib/otp";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";
import { toSelfUser } from "@/lib/serializers";
import { isOnboarded } from "@/lib/auth";
import { track } from "@/lib/analytics";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const body = verifyOtpSchema.parse(await req.json());
    const phone = await verifyOtp(body.phone, body.code);

    let user = await prisma.user.findUnique({ where: { phone_number: phone } });
    const isNew = !user;

    if (!user) {
      user = await prisma.user.create({ data: { phone_number: phone, phone_verified_at: new Date(), last_login_at: new Date() } });
      await track("user_signed_up", { userId: user.id });
    } else {
      if (user.status === "banned" || user.status === "deleted") throw Errors.forbidden("این حساب مسدود شده است.");
      user = await prisma.user.update({
        where: { id: user.id },
        data: { phone_verified_at: user.phone_verified_at ?? new Date(), last_login_at: new Date() },
      });
    }

    await createSession(user.id, user.role);
    await track("otp_verified", { userId: user.id });

    return ok({
      user: toSelfUser(user),
      is_new: isNew,
      needs_onboarding: !isOnboarded(user),
    });
  });
}
