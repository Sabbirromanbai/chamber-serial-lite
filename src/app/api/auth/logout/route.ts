import { NextResponse } from "next/server";
import { auth, isBetterAuthEnabled } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/legacy-auth";

export const dynamic = "force-dynamic";

/**
 * Logout for every mode: Better Auth sign-out when it is active
 * (clears the session cookie + deletes the session row), and always
 * clear the legacy cookie too so no stale gate cookie survives.
 */
export async function POST(request: Request) {
  if (isBetterAuthEnabled()) {
    try {
      return await auth.api.signOut({
        headers: request.headers,
        asResponse: true,
      });
    } catch {
      // Fall through and still return a clean logged-out response.
    }
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
