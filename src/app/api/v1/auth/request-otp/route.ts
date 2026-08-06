import { NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requestOtpSchema } from "@/lib/validation";
import { requestOtp } from "@/lib/otp";
import { env } from "@/lib/env";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const body = requestOtpSchema.parse(await req.json());
    const ip = req.headers.get("x-forwarded-for") ?? null;
    const result = await requestOtp(body.phone, ip);
    // In mock/dev mode we return the code so the UI can show it; never in production.
    return ok({ sent: true, ...(env.otp.mockEnabled ? { dev_code: result.devCode } : {}) });
  });
}
