import "server-only";
import type { SmsProvider } from "./index";

/**
 * Development-only provider: logs the code to the server console instead of sending it.
 * Cannot be selected in production — src/lib/env.ts rejects SMS_PROVIDER=mock there.
 */
export const mockSmsProvider: SmsProvider = {
  name: "mock",
  async sendOtp(phone, code) {
    console.log(`\n[sms:mock] کد تأیید برای ${phone}: ${code}\n`);
  },
};
