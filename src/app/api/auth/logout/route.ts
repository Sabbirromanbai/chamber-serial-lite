import { NextResponse } from "next/server";
import { auth, isBetterAuthEnabled } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/legacy-auth";

export const dynamic = "force-dynamic";

/**
 * Logout for every mode. Better Auth sign-out deletes the session
 * row; on top of that this route ALWAYS expires every auth cookie
 * explicitly (both the plain and __Secure- prefixed names), plus
 * the legacy gate cookie — so no stale cookie can survive a logout
 * and bounce the user straight back in from the login page.
 */

const BETTER_AUTH_COOKIES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
  "better-auth.session_data",
  "__Secure-better-auth.session_data",
  "better-auth.dont_remember",
  "__Secure-better-auth.dont_remember",
];

function expireCookie(response: NextResponse, name: string, secure: boolean) {
  response.cookies.set(name, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure,
  });
}

export async function POST(request: Request) {
  if (isBetterAuthEnabled()) {
    try {
      await auth.api.signOut({ headers: request.headers });
    } catch {
      // Fall through — the cookies are still expired below.
    }
  }
  const response = NextResponse.json({ ok: true });
  for (const name of BETTER_AUTH_COOKIES) {
    expireCookie(response, name, name.startsWith("__Secure-"));
  }
  expireCookie(response, SESSION_COOKIE, process.env.NODE_ENV === "production");
  return response;
}
