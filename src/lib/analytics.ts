import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * MVP analytics sink. Persists events to `analytics_events` (no PII).
 * Event names mirror docs/09-analytics-tracking.md. Never store phone/raw text.
 */
export type AnalyticsEventName =
  | "user_signed_up"
  | "otp_verified"
  | "onboarding_completed"
  | "vendor_viewed"
  | "vendor_saved"
  | "vendor_want_to_go"
  | "vendor_visited_clicked"
  | "review_started"
  | "review_submitted"
  | "review_approved"
  | "review_voted_helpful"
  | "review_voted_not_helpful"
  | "map_opened"
  | "map_filter_applied"
  | "event_viewed"
  | "event_interested"
  | "event_going"
  | "collection_viewed"
  | "collection_saved"
  | "vendor_submission_started"
  | "vendor_submission_submitted"
  | "vendor_submission_approved"
  | "chatbot_prompt_submitted"
  | "report_submitted";

const PII_KEYS = /phone|otp|password|token|email|text|prompt/i;

function sanitize(props?: Record<string, unknown>): Record<string, unknown> {
  if (!props) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) {
    if (PII_KEYS.test(k)) continue; // drop potential PII
    if (typeof v === "string" && v.length > 120) continue;
    out[k] = v;
  }
  return out;
}

export async function track(
  name: AnalyticsEventName,
  opts: { userId?: string | null; anonymousId?: string | null; properties?: Record<string, unknown> } = {},
): Promise<void> {
  try {
    await prisma.analyticsEvent.create({
      data: {
        event_name: name,
        user_id: opts.userId ?? null,
        anonymous_id: opts.anonymousId ?? null,
        properties: sanitize(opts.properties) as Prisma.InputJsonValue,
      },
    });
  } catch (e) {
    // analytics must never break the request
    console.warn("[analytics] failed:", (e as Error).message);
  }
}
