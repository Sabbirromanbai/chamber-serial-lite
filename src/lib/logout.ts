"use client";

import { authClient } from "./auth-client";

/**
 * Sign out through BOTH paths — the Better Auth client AND the
 * server logout route (which expires every auth cookie explicitly).
 * A stale session cookie must never survive a logout: while one is
 * alive, the login page has no chance to offer a different account,
 * which is exactly the "automatic login" trap this helper exists to
 * prevent. Errors are swallowed on purpose; the caller navigates
 * away either way.
 */
export async function logoutEverywhere(): Promise<void> {
  try {
    await authClient.signOut();
  } catch {
    // Keep going — the server route below is the reliable path.
  }
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch {
    // Nothing more to do from the browser.
  }
}
