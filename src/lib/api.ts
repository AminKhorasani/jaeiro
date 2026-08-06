import { NextResponse } from "next/server";
import { ZodError } from "zod";

/**
 * Standard API response envelope (docs/06 §3).
 *  success: { ok: true, data, meta? }
 *  error:   { ok: false, error: { code, message, details? } }
 */
export type ApiMeta = { page?: number; pageSize?: number; total?: number };

export function ok<T>(data: T, meta?: ApiMeta, status = 200) {
  return NextResponse.json({ ok: true, data, ...(meta ? { meta } : {}) }, { status });
}

export function fail(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json({ ok: false, error: { code, message, details } }, { status });
}

/** Domain error that route handlers translate into the error envelope. */
export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const Errors = {
  unauthorized: (m = "برای این کار باید وارد شوی.") => new ApiError("UNAUTHORIZED", m, 401),
  forbidden: (m = "دسترسی نداری.") => new ApiError("FORBIDDEN", m, 403),
  notFound: (m = "پیدا نشد.") => new ApiError("NOT_FOUND", m, 404),
  conflict: (m = "تکراری است.") => new ApiError("CONFLICT", m, 409),
  rateLimited: (m = "تعداد درخواست‌ها زیاد است. کمی صبر کن.") => new ApiError("RATE_LIMITED", m, 429),
  validation: (details: unknown, m = "اطلاعات واردشده معتبر نیست.") => new ApiError("VALIDATION", m, 422, details),
  badRequest: (m: string) => new ApiError("BAD_REQUEST", m, 400),
};

/** Wrap a route handler so thrown ApiError / ZodError become the standard envelope. */
export function handle(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  return fn().catch((e: unknown) => {
    if (e instanceof ApiError) return fail(e.code, e.message, e.status, e.details);
    if (e instanceof ZodError) return fail("VALIDATION", "اطلاعات واردشده معتبر نیست.", 422, e.flatten());
    console.error("[api] unhandled error:", e);
    return fail("INTERNAL", "خطای داخلی سرور.", 500);
  });
}

/**
 * Best-effort client IP for rate limiting.
 * `x-forwarded-for` is a comma-separated chain; the first entry is the original client.
 * Truncated to fit the 64-char column and to bound header-stuffing abuse.
 */
export function clientIp(req: { headers: Headers }): string | null {
  const raw = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip");
  if (!raw) return null;
  const first = raw.split(",")[0]?.trim();
  return first ? first.slice(0, 64) : null;
}

/** Parse `?page=&pageSize=` with sane bounds. */
export function parsePagination(searchParams: URLSearchParams, defaultSize = 20, maxSize = 50) {
  const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
  const pageSize = Math.min(maxSize, Math.max(1, Number(searchParams.get("pageSize") || defaultSize) || defaultSize));
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}
