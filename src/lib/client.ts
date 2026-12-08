import type { QueueState } from "./queue";

/** SWR fetcher for the queue-state API. */
export async function fetcher(url: string): Promise<QueueState> {
  const res = await fetch(url);
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      (data as { error?: string } | null)?.error ?? "লোড করা যায়নি।",
    );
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
    throw new Error(
      (data as { error?: string } | null)?.error ?? "কাজটি করা যায়নি।",
    );
  }
  return data as QueueState;
}
