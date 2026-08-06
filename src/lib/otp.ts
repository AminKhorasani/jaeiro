import "server-only";
import { prisma } from "./prisma";
import { env } from "./env";
import { Errors } from "./api";

/** Normalize Iranian phone numbers to E.164 (+98...). Accepts 09xxxxxxxxx, 9xxxxxxxxx, +989xxxxxxxxx. */
export function normalizePhone(raw: string): string {
  let p = raw.trim().replace(/[\s-()]/g, "");
  p = p.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))); // fa digits -> en
  if (p.startsWith("0098")) p = "+98" + p.slice(4);
  else if (p.startsWith("0")) p = "+98" + p.slice(1);
  else if (p.startsWith("98")) p = "+" + p;
  else if (p.startsWith("9") && p.length === 10) p = "+98" + p;
  else if (!p.startsWith("+")) p = "+98" + p;
  return p;
}

export function isValidIranMobile(phone: string): boolean {
  return /^\+989\d{9}$/.test(phone);
}

function genCode(): string {
  return env.otp.mockEnabled ? env.otp.devCode : String(Math.floor(100000 + Math.random() * 900000));
}

/** Create an OTP request with rate-limiting. Returns { devCode } in mock mode. */
export async function requestOtp(rawPhone: string, ip?: string | null): Promise<{ devCode?: string }> {
  const phone = normalizePhone(rawPhone);
  if (!isValidIranMobile(phone)) throw Errors.badRequest("شماره موبایل معتبر نیست.");

  const hourAgo = new Date(Date.now() - 3600_000);
  const recent = await prisma.otpRequest.findMany({
    where: { phone_number: phone, created_at: { gte: hourAgo } },
    orderBy: { created_at: "desc" },
  });

  if (recent.length >= env.otp.maxPerPhonePerHour) {
    throw Errors.rateLimited("تعداد درخواست کد برای این شماره زیاد شده. یک ساعت دیگر دوباره امتحان کن.");
  }
  if (recent[0] && Date.now() - recent[0].created_at.getTime() < env.otp.resendWindowSeconds * 1000) {
    throw Errors.rateLimited(`برای ارسال مجدد کد ${env.otp.resendWindowSeconds} ثانیه صبر کن.`);
  }

  const code = genCode();
  await prisma.otpRequest.create({
    data: {
      phone_number: phone,
      code,
      ip_address: ip ?? null,
      expires_at: new Date(Date.now() + env.otp.ttlSeconds * 1000),
    },
  });

  // Mock provider: log instead of sending SMS.
  console.log(`\n[OTP] کد تأیید برای ${phone}: ${code}  (mock — در حالت توسعه همان ${env.otp.devCode})\n`);
  return env.otp.mockEnabled ? { devCode: code } : {};
}

/** Verify a code. Throws on failure; returns the normalized phone on success. */
export async function verifyOtp(rawPhone: string, code: string): Promise<string> {
  const phone = normalizePhone(rawPhone);
  const req = await prisma.otpRequest.findFirst({
    where: { phone_number: phone, consumed_at: null, expires_at: { gte: new Date() } },
    orderBy: { created_at: "desc" },
  });
  if (!req) throw Errors.badRequest("کدی یافت نشد یا منقضی شده. دوباره کد بگیر.");
  if (req.attempts >= env.otp.maxAttempts) throw Errors.rateLimited("تعداد تلاش‌های اشتباه زیاد شد. کد جدید بگیر.");

  const accepted = code === req.code || (env.otp.mockEnabled && code === env.otp.devCode);
  if (!accepted) {
    await prisma.otpRequest.update({ where: { id: req.id }, data: { attempts: { increment: 1 } } });
    throw Errors.badRequest("کد واردشده درست نیست.");
  }

  await prisma.otpRequest.update({ where: { id: req.id }, data: { consumed_at: new Date() } });
  return phone;
}
