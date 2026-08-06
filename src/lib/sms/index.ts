import "server-only";
import { env } from "@/lib/env";
import { mockSmsProvider } from "./mock";
import { kavenegarSmsProvider } from "./kavenegar";

/**
 * SMS provider seam.
 *
 * Everything OTP-related talks to this interface, never to a vendor SDK directly.
 * Swapping Kavenegar for SMS.ir (or adding a fallback chain) means adding one file
 * here and one value to SMS_PROVIDER — no changes anywhere else.
 */
export interface SmsProvider {
  /** Stable identifier used in logs. */
  readonly name: string;
  /** Deliver a one-time code. Must throw on delivery failure. */
  sendOtp(phone: string, code: string): Promise<void>;
}

export type { SmsSendError } from "./errors";

/**
 * Resolve the configured provider. In production `env.sms.provider` can never be
 * "mock" (see src/lib/env.ts), so this cannot silently degrade to a no-op sender.
 */
export function getSmsProvider(): SmsProvider {
  switch (env.sms.provider) {
    case "kavenegar":
      return kavenegarSmsProvider;
    case "mock":
      return mockSmsProvider;
  }
}
