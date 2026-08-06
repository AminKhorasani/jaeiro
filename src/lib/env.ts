/**
 * Centralized environment access.
 *
 * Design rule: **fail closed in production, convenient in development.**
 *
 * Previously this module silently fell back to a hardcoded auth secret and left the
 * OTP mock provider enabled by default. A production deploy that forgot to set the
 * env vars would therefore boot happily while (a) signing sessions with a public,
 * well-known secret and (b) accepting the fixed dev code `123456` for *every* phone
 * number. Both are now impossible: in production the secret is required and the OTP
 * mock cannot be switched on at all.
 *
 * Values are read through getters so a missing variable throws when it is *used*,
 * not when this module is imported. That keeps `next build` working in environments
 * that legitimately have no runtime secrets, while still refusing to serve traffic.
 */

const isProduction = process.env.NODE_ENV === "production";

/** The placeholder shipped in .env.example. Must never reach production. */
const DEV_AUTH_SECRET = "dev-only-change-me-please-32bytes-minimum-secret";

function fail(message: string): never {
  throw new Error(`[env] ${message}`);
}

function readAuthSecret(): string {
  const value = process.env.AUTH_SECRET?.trim();

  if (isProduction) {
    if (!value) {
      fail("AUTH_SECRET is required in production. Generate one with: openssl rand -base64 48");
    }
    if (value === DEV_AUTH_SECRET) {
      fail("AUTH_SECRET is still the development placeholder from .env.example. Generate a real one.");
    }
    if (value.length < 32) {
      fail(`AUTH_SECRET must be at least 32 characters in production (got ${value.length}).`);
    }
    return value;
  }

  return value || DEV_AUTH_SECRET;
}

/**
 * The OTP mock provider is **hard-disabled in production**, regardless of what
 * OTP_MOCK_ENABLED says. It is not a configuration choice; it is a dev-only affordance.
 */
function readOtpMockEnabled(): boolean {
  if (isProduction) return false;
  return (process.env.OTP_MOCK_ENABLED ?? "true") === "true";
}

function readSmsProvider(): "mock" | "kavenegar" {
  const configured = process.env.SMS_PROVIDER?.trim().toLowerCase();
  if (configured === "kavenegar") return "kavenegar";
  if (configured === "mock") {
    if (isProduction) fail("SMS_PROVIDER=mock is not allowed in production. Use 'kavenegar'.");
    return "mock";
  }
  // Default: real provider in production, mock everywhere else.
  return isProduction ? "kavenegar" : "mock";
}

function requiredInProduction(name: string, value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed && isProduction) fail(`${name} is required in production.`);
  return trimmed ?? "";
}

function num(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  get isProduction() {
    return isProduction;
  },
  get authSecret() {
    return readAuthSecret();
  },
  get sessionTtlHours() {
    return num(process.env.SESSION_TTL_HOURS, 168);
  },

  otp: {
    get mockEnabled() {
      return readOtpMockEnabled();
    },
    /** Only ever used when mockEnabled is true (i.e. never in production). */
    get devCode() {
      return process.env.OTP_DEV_CODE || "123456";
    },
    get ttlSeconds() {
      return num(process.env.OTP_TTL_SECONDS, 120);
    },
    get maxAttempts() {
      return num(process.env.OTP_MAX_ATTEMPTS, 5);
    },
    get resendWindowSeconds() {
      return num(process.env.OTP_RESEND_WINDOW_SECONDS, 60);
    },
    get maxPerPhonePerHour() {
      return num(process.env.OTP_MAX_PER_PHONE_PER_HOUR, 5);
    },
    get maxPerPhonePerDay() {
      return num(process.env.OTP_MAX_PER_PHONE_PER_DAY, 10);
    },
    get maxPerIpPerHour() {
      return num(process.env.OTP_MAX_PER_IP_PER_HOUR, 20);
    },
  },

  sms: {
    get provider() {
      return readSmsProvider();
    },
    kavenegar: {
      get apiKey() {
        return requiredInProduction("KAVENEGAR_API_KEY", process.env.KAVENEGAR_API_KEY);
      },
      /** Kavenegar "lookup" template name configured in their panel. */
      get template() {
        return requiredInProduction("KAVENEGAR_OTP_TEMPLATE", process.env.KAVENEGAR_OTP_TEMPLATE);
      },
    },
  },

  get seedAdminPhone() {
    return process.env.SEED_ADMIN_PHONE || "+989120000000";
  },
  get seedAdminName() {
    return process.env.SEED_ADMIN_NAME || "مدیر جایی‌رو";
  },
  get appUrl() {
    return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  },
};

/**
 * Optional explicit startup check. Call from a health endpoint or a deploy smoke test
 * to surface misconfiguration immediately instead of on the first login attempt.
 * Returns the list of problems; empty means the environment is production-safe.
 */
export function checkProductionEnv(): string[] {
  const problems: string[] = [];
  const probe = (label: string, read: () => unknown) => {
    try {
      read();
    } catch (e) {
      problems.push(`${label}: ${(e as Error).message}`);
    }
  };

  probe("auth", () => env.authSecret);
  probe("sms", () => {
    if (env.sms.provider === "kavenegar") {
      void env.sms.kavenegar.apiKey;
      void env.sms.kavenegar.template;
    }
  });
  if (isProduction && env.otp.mockEnabled) problems.push("otp: mock provider is enabled in production");
  if (!process.env.DATABASE_URL) problems.push("db: DATABASE_URL is not set");

  return problems;
}
