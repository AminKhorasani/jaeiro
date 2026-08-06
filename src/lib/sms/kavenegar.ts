import "server-only";
import { env } from "@/lib/env";
import { SmsSendError } from "./errors";
import type { SmsProvider } from "./index";

/**
 * Kavenegar OTP delivery via the "verify/lookup" endpoint.
 *
 * Lookup (rather than plain send) is the correct call for one-time codes: it uses a
 * pre-approved template registered in the Kavenegar panel, is delivered on the
 * dedicated OTP route, and is not subject to the marketing-SMS restrictions.
 *
 * Configuration (never committed — see .env.example):
 *   KAVENEGAR_API_KEY       — panel API key
 *   KAVENEGAR_OTP_TEMPLATE  — approved template name, e.g. "jaeiro-otp"
 *
 * The template must contain a single %token placeholder, which receives the code.
 */

const API_BASE = "https://api.kavenegar.com/v1";
const TIMEOUT_MS = 10_000;

/** Kavenegar expects a local-format receptor (09xxxxxxxxx), not E.164. */
function toLocalFormat(phone: string): string {
  return phone.replace(/^\+98/, "0").replace(/^98/, "0");
}

type KavenegarResponse = {
  return?: { status?: number; message?: string };
  entries?: unknown;
};

export const kavenegarSmsProvider: SmsProvider = {
  name: "kavenegar",

  async sendOtp(phone, code) {
    const apiKey = env.sms.kavenegar.apiKey;
    const template = env.sms.kavenegar.template;

    if (!apiKey || !template) {
      throw new SmsSendError("kavenegar", "missing API key or OTP template configuration");
    }

    const url = new URL(`${API_BASE}/${apiKey}/verify/lookup.json`);
    url.searchParams.set("receptor", toLocalFormat(phone));
    url.searchParams.set("token", code);
    url.searchParams.set("template", template);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(url, { method: "GET", signal: controller.signal, cache: "no-store" });
    } catch (e) {
      const reason = (e as Error).name === "AbortError" ? `timed out after ${TIMEOUT_MS}ms` : (e as Error).message;
      throw new SmsSendError("kavenegar", `request failed: ${reason}`);
    } finally {
      clearTimeout(timeout);
    }

    let body: KavenegarResponse | null = null;
    try {
      body = (await response.json()) as KavenegarResponse;
    } catch {
      /* non-JSON body — fall through to the status check below */
    }

    const status = body?.return?.status;
    if (!response.ok || (status !== undefined && status !== 200)) {
      // Kavenegar's message is safe to log (no code, no PII beyond the masked receptor).
      throw new SmsSendError(
        "kavenegar",
        `delivery rejected (http ${response.status}, api ${status ?? "?"}): ${body?.return?.message ?? "unknown error"}`,
        response.status,
      );
    }
  },
};
