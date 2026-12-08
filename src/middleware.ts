import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAuthEnabled, SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

/**
 * Staff-login gate. When STAFF_PASSWORD is not configured this is a
 * pass-through (fail-safe: a fresh deploy never locks the owner out).
 * Once configured it protects the dashboard, the QR poster, and every
 * MUTATING API route — while the patient page, homepage and the read-only
 * state API stay public, always.
 */

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const PROTECTED_API_PREFIXES = [
  "/api/settings",
  "/api/doctors",
  "/api/patients",
  "/api/call-next",
  "/api/notice",
  "/api/day",
];

function isProtectedApi(pathname: string): boolean {
  return PROTECTED_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function middleware(request: NextRequest) {
  if (!isAuthEnabled()) return NextResponse.next();

  const { pathname } = request.nextUrl;
  const authed = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE)?.value,
  );

  if (pathname === "/login") {
    if (authed)
      return NextResponse.redirect(new URL("/dashboard", request.url));
    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard") || pathname.startsWith("/poster")) {
    if (authed) return NextResponse.next();
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (
    pathname.startsWith("/api/") &&
    !pathname.startsWith("/api/auth/") &&
    MUTATING_METHODS.has(request.method) &&
    isProtectedApi(pathname)
  ) {
    if (authed) return NextResponse.next();
    return NextResponse.json(
      { error: "লগইন করা নেই — আগে স্টাফ লগইন করুন।" },
      { status: 401 },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/poster", "/login", "/api/:path*"],
};
