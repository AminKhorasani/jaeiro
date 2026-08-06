/** Centralized env access with MVP-friendly defaults. */
export const env = {
  authSecret: process.env.AUTH_SECRET || "dev-only-change-me-please-32bytes-minimum-secret",
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 168),
  otp: {
    mockEnabled: (process.env.OTP_MOCK_ENABLED ?? "true") === "true",
    devCode: process.env.OTP_DEV_CODE || "123456",
    ttlSeconds: Number(process.env.OTP_TTL_SECONDS || 120),
    maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 5),
    resendWindowSeconds: Number(process.env.OTP_RESEND_WINDOW_SECONDS || 60),
    maxPerPhonePerHour: Number(process.env.OTP_MAX_PER_PHONE_PER_HOUR || 5),
  },
  seedAdminPhone: process.env.SEED_ADMIN_PHONE || "+989120000000",
  seedAdminName: process.env.SEED_ADMIN_NAME || "مدیر جایی‌رو",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  neshanMapKey: process.env.NEXT_PUBLIC_NESHAN_MAP_KEY || "",
};
