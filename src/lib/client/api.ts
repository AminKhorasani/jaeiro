"use client";

/** Error thrown by the API client, carrying the server's error envelope fields. */
export type ApiClientError = Error & { code?: string; status?: number; details?: unknown };

/** Client-side fetch wrapper for /api/v1. Returns `data` or throws an Error with the API message. */
export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const { json, headers, ...rest } = options;
  const res = await fetch(path.startsWith("/api") ? path : `/api/v1${path}`, {
    ...rest,
    headers: {
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    credentials: "same-origin",
  });

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    /* empty body */
  }

  const body = payload as
    | { ok?: boolean; data?: T; error?: { message?: string; code?: string; details?: unknown } }
    | null;
  if (!res.ok || !body || body.ok === false) {
    const message = body?.error?.message || "خطایی رخ داد. دوباره تلاش کن.";
    const err = new Error(message) as ApiClientError;
    err.code = body?.error?.code;
    err.status = res.status;
    err.details = body?.error?.details;
    throw err;
  }
  return body.data as T;
}

export const api = {
  get: <T>(p: string) => apiFetch<T>(p),
  post: <T>(p: string, json?: unknown) => apiFetch<T>(p, { method: "POST", json }),
  patch: <T>(p: string, json?: unknown) => apiFetch<T>(p, { method: "PATCH", json }),
  put: <T>(p: string, json?: unknown) => apiFetch<T>(p, { method: "PUT", json }),
  del: <T>(p: string, json?: unknown) => apiFetch<T>(p, { method: "DELETE", json }),
};
