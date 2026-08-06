import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "./prisma";
import { env } from "./env";
import { ApiError, Errors } from "./api";
import { getSmsProvider } from "./sms";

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

/**
 * Codes are stored as HMAC-SHA256(phone:code) keyed with AUTH_SECRET — never in plaintext
 * (docs/10 D-17). A 6-digit code has only 10^6 possible values, so a plain digest would be
 * trivially reversible from a database dump; keying with the server secret means an attacker
 * who reads the database still cannot recover or forge codes without also holding the secret.
 * Binding the phone number into the input stops a hash from being replayed for another number.
 */
function hashCode(phone: string, code: string): string {
  return createHmac("sha256", env.authSecret).update(`${phone}:${code}`).digest("hex");
}

/** Constant-time comparison so verification does not leak the code through timing. */
function hashesMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** Cryptographically secure 6-digit code. In dev-mock mode, the fixed dev code instead. */
function generateCode(): string {
  if (env.otp.mockEnabled) return env.otp.devCode;
  return String(randomInt(100000, 1000000));
}

/**
 * Create an OTP request with layered rate limits:
 *   - one per RESEND_WINDOW seconds per phone (anti double-tap / SMS cost)
 *   - MAX_PER_PHONE_PER_HOUR and MAX_PER_PHONE_PER_DAY (anti SMS-bombing a victim)
 *   - MAX_PER_IP_PER_HOUR (anti enumeration / bulk abuse from one source)
 *
 * Returns { devCode } only when the mock provider is active, which production forbids.
 */
export async function requestOtp(rawPhone: string, ip?: string | null): Promise<{ devCode?: string }> {
  const phone = normalizePhone(rawPhone);
  if (!isValidIranMobile(phone)) throw Errors.badRequest("شماره موبایل معتبر نیست.");

  const now = Date.now();
  const hourAgo = new Date(now - 3600_000);
  const dayAgo = new Date(now - 24 * 3600_000);

  const [recent, dayCount, ipCount] = await Promise.all([
    prisma.otpRequest.findMany({
      where: { phone_number: phone, created_at: { gte: hourAgo } },
      orderBy: { created_at: "desc" },
    }),
    prisma.otpRequest.count({ where: { phone_number: phone, created_at: { gte: dayAgo } } }),
    ip
      ? prisma.otpRequest.count({ where: { ip_address: ip, created_at: { gte: hourAgo } } })
      : Promise.resolve(0),
  ]);

  if (recent[0] && now - recent[0].created_at.getTime() < env.otp.resendWindowSeconds * 1000) {
    throw Errors.rateLimited(`برای ارسال مجدد کد ${env.otp.resendWindowSeconds} ثانیه صبر کن.`);
  }
  if (recent.length >= env.otp.maxPerPhonePerHour) {
    throw Errors.rateLimited("تعداد درخواست کد برای این شماره زیاد شده. یک ساعت دیگر دوباره امتحان کن.");
  }
  if (dayCount >= env.otp.maxPerPhonePerDay) {
    throw Errors.rateLimited("تعداد درخواست کد برای این شماره در ۲۴ ساعت گذشته زیاد شده. فردا دوباره امتحان کن.");
  }
  if (ipCount >= env.otp.maxPerIpPerHour) {
    throw Errors.rateLimited("تعداد درخواست‌ها از این دستگاه زیاد شده. کمی بعد دوباره امتحان کن.");
  }

  const code = generateCode();

  // Invalidate any still-valid earlier codes for this phone: only the newest one should work.
  await prisma.otpRequest.updateMany({
    where: { phone_number: phone, consumed_at: null, expires_at: { gte: new Date() } },
    data: { consumed_at: new Date() },
  });

  await prisma.otpRequest.create({
    data: {
      phone_number: phone,
      code_hash: hashCode(phone, code),
      ip_address: ip ?? null,
      expires_at: new Date(now + env.otp.ttlSeconds * 1000),
    },
  });

  // Delivery failures must not leave the user staring at a success screen.
  try {
    await getSmsProvider().sendOtp(phone, code);
  } catch (e) {
    console.error("[otp] SMS delivery failed:", (e as Error).message);
    throw new ApiError("SMS_DELIVERY_FAILED", "ارسال پیامک با مشکل روبه‌رو شد. کمی بعد دوباره امتحان کن.", 502);
  }

  return env.otp.mockEnabled ? { devCode: code } : {};
}

/** Verify a code. Throws on failure; returns the normalized phone on success. */
export async function verifyOtp(rawPhone: string, code: string): Promise<string> {
  const phone = normalizePhone(rawPhone);

  const request = await prisma.otpRequest.findFirst({
    where: { phone_number: phone, consumed_at: null, expires_at: { gte: new Date() } },
    orderBy: { created_at: "desc" },
  });
  if (!request) throw Errors.badRequest("کدی یافت نشد یا منقضی شده. دوباره کد بگیر.");

  if (request.attempts >= env.otp.maxAttempts) {
    // Burn the code so further guessing is pointless even before it expires.
    await prisma.otpRequest.update({ where: { id: request.id }, data: { consumed_at: new Date() } });
    throw Errors.rateLimited("تعداد تلاش‌های اشتباه زیاد شد. کد جدید بگیر.");
  }

  // No mock bypass here: in mock mode the stored hash is already the dev code's hash,
  // so a separate "accept the dev code" branch would only be a fail-open path.
  if (!hashesMatch(hashCode(phone, code), request.code_hash)) {
    await prisma.otpRequest.update({ where: { id: request.id }, data: { attempts: { increment: 1 } } });
    throw Errors.badRequest("کد واردشده درست نیست.");
  }

  await prisma.otpRequest.update({ where: { id: request.id }, data: { consumed_at: new Date() } });
  return phone;
}
