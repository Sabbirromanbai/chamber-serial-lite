import type { SWRConfiguration } from "swr";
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

/**
 * Retry policy for the /api/state feed (patient page, homepage,
 * dashboard, poster).
 *
 * Production's database sleeps when idle and can take seconds — or
 * one outright failure — to wake. Without this, a single failed first
 * fetch left the page sitting on an error until a manual refresh.
 * SWR now retries a few times with growing backoff (the regular
 * refresh interval keeps polling after that, and any data already on
 * screen stays on screen while retries run). A SUBSCRIPTION_EXPIRED
 * block is never retried — it will still be blocked, and the pages
 * show the renewal notice from it immediately.
 */
export const stateSwrConfig: SWRConfiguration<QueueState> = {
  onErrorRetry(error, _key, _config, revalidate, { retryCount }) {
    if ((error as ApiError | undefined)?.code === "SUBSCRIPTION_EXPIRED") {
      return;
    }
    if (retryCount > 5) return;
    const delay = Math.min(1200 * 2 ** (retryCount - 1), 10_000);
    setTimeout(revalidate, delay, { retryCount, dedupe: true });
  },
};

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
