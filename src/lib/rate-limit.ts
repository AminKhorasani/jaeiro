import "server-only";
import { Errors } from "./api";

/**
 * Minimal rolling-window rate limiter.
 *
 * The MVP has no Redis (see IMPLEMENTATION_NOTES §1), so limits are enforced by
 * counting existing rows in the table being written to. That is exact, survives
 * restarts and deploys, needs no extra infrastructure, and costs one indexed COUNT.
 *
 * Trade-off: it only works for actions that leave a row behind. That covers every
 * write we care about (reviews, reports, votes, chatbot prompts, submissions).
 * If a hot path ever needs sub-second limiting, move it to Redis behind this
 * same function signature.
 */

export type WindowLimit = {
  /** Rows already created by this actor inside the window. */
  count: () => Promise<number>;
  /** Maximum allowed in the window. */
  max: number;
  /** Persian message shown when the limit is hit. */
  message: string;
};

/** Throws RATE_LIMITED when the actor is at or over the limit. */
export async function enforceLimit({ count, max, message }: WindowLimit): Promise<void> {
  const used = await count();
  if (used >= max) throw Errors.rateLimited(message);
}

/** Enforce several windows (e.g. per-hour and per-day) — the tightest one wins. */
export async function enforceLimits(limits: WindowLimit[]): Promise<void> {
  const counts = await Promise.all(limits.map((l) => l.count()));
  for (let i = 0; i < limits.length; i++) {
    if (counts[i] >= limits[i].max) throw Errors.rateLimited(limits[i].message);
  }
}

/** Timestamp `minutes` ago — for building rolling windows. */
export function minutesAgo(minutes: number): Date {
  return new Date(Date.now() - minutes * 60_000);
}

/** Timestamp `hours` ago. */
export function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 3600_000);
}

/**
 * Per-action limits, centralized so the policy is reviewable in one place
 * rather than scattered across route handlers.
 */
export const LIMITS = {
  /** Writing experiences. Generous — a genuine power user reviews a few places a day. */
  reviewsPerDay: 15,
  /** Reports. High enough for a diligent user, low enough to blunt report-bombing. */
  reportsPerDay: 20,
  /** Votes. Very generous — voting is the cheapest healthy action in the product. */
  votesPerHour: 120,
  /** Chatbot waitlist prompts. */
  chatbotPromptsPerDay: 30,
} as const;
