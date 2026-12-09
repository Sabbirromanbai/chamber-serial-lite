import type { QueueState } from "./queue";

/** An API error that keeps the server's machine-readable code. */
export interface ApiError extends Error {
  code?: string;
  subEndsAt?: string | null;
}

function toApiError(data: unknown, fallback: string): ApiError {
  const body = data as {
    error?: string;
    code?: string;
    subEndsAt?: string | null;
  } | null;
  const err: ApiError = new Error(body?.error ?? fallback);
  if (body?.code) err.code = body.code;
  if (body && "subEndsAt" in body) err.subEndsAt = body.subEndsAt ?? null;
  return err;
}

/** SWR fetcher for the queue-state API. */
export async function fetcher(url: string): Promise<QueueState> {
  const res = await fetch(url);
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw toApiError(data, "লোড করা যায়নি।");
  }
  return data as QueueState;
}

/** POST/PUT/DELETE helper — every action returns the fresh queue state. */
export async function sendJson(
  url: string,
  method: "POST" | "PUT" | "DELETE",
  body?: Record<string, unknown>,
): Promise<QueueState> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw toApiError(data, "কাজটি করা যায়নি।");
  }
  return data as QueueState;
}
