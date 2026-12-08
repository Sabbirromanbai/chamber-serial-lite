import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import {
  isBetterAuthEnabled,
  isLegacyAuthEnabled,
} from "@/lib/auth-config";
import {
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/legacy-auth";

/**
 * Login gate for the dashboard, the QR poster, and every MUTATING API
 * route. The patient page, homepage and the read-only state API stay
 * public, always.
 *
 * Modes (see auth-config.ts):
 *  - Better Auth mode: an optimistic session-cookie check here (fast,
 *    no database hit in middleware); every API route then verifies the
 *    real session + role + chamber on the server (src/lib/session.ts).
 *  - Legacy mode: the original STAFF_PASSWORD HMAC cookie, verified
 *    fully here (Web Crypto, Edge-safe).
 *  - Open mode: pass-through, so a fresh deploy never locks anyone out.
 */

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const PROTECTED_API_PREFIXES = [
  "/api/settings",
  "/api/doctors",
  "/api/patients",
  "/api/call-next",
  "/api/notice",
  "/api/day",
  "/api/accounts",
  // /api/setup is deliberately NOT gated here: the first-run setup must
  // be reachable without a session. Its route enforces the real rule
  // (it only works while zero user accounts exist).
];

function isProtectedApi(pathname: string): boolean {
  return PROTECTED_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function loginRedirect(request: NextRequest, pathname: string) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPageGate =
    pathname.startsWith("/dashboard") || pathname.startsWith("/poster");
  const isApiGate =
    pathname.startsWith("/api/") &&
    !pathname.startsWith("/api/auth/") &&
    MUTATING_METHODS.has(request.method) &&
    isProtectedApi(pathname);

  // ── Better Auth mode ────────────────────────────────────────────
  if (isBetterAuthEnabled()) {
    const sessionCookie = getSessionCookie(request);

    if (pathname === "/login") {
      if (sessionCookie)
        return NextResponse.redirect(new URL("/dashboard", request.url));
      return NextResponse.next();
    }
    if (isPageGate) {
      if (sessionCookie) return NextResponse.next();
      return loginRedirect(request, pathname);
    }
    if (isApiGate) {
      if (sessionCookie) return NextResponse.next();
      return NextResponse.json(
        { error: "লগইন করা নেই — আগে লগইন করুন।" },
        { status: 401 },
      );
    }
    return NextResponse.next();
  }

  // ── Legacy mode (shared staff password) ─────────────────────────
  if (isLegacyAuthEnabled()) {
    const authed = await verifySessionToken(
      request.cookies.get(SESSION_COOKIE)?.value,
    );

    if (pathname === "/login") {
      if (authed)
        return NextResponse.redirect(new URL("/dashboard", request.url));
      return NextResponse.next();
    }
    if (isPageGate) {
      if (authed) return NextResponse.next();
      return loginRedirect(request, pathname);
    }
    if (isApiGate) {
      if (authed) return NextResponse.next();
      return NextResponse.json(
        { error: "লগইন করা নেই — আগে স্টাফ লগইন করুন।" },
        { status: 401 },
      );
    }
    return NextResponse.next();
  }

  // ── Open mode ───────────────────────────────────────────────────
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/poster", "/login", "/api/:path*"],
};
