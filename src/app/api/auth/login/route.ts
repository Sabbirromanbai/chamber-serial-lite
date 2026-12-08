import { NextResponse } from "next/server";
import {
  checkCredentials,
  createSessionToken,
  isLegacyAuthEnabled,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/legacy-auth";
import { isBetterAuthEnabled } from "@/lib/auth-config";
import { asString, errorResponse, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Legacy shared-staff-login endpoint. It only serves while the app is
 * in legacy mode (STAFF_PASSWORD set, BETTER_AUTH_SECRET not set).
 * In Better Auth mode, sign-in goes through /api/auth/sign-in/email —
 * this endpoint answers 410 so old clients fail loudly, not silently.
 * In open mode (no auth configured) a "login" simply succeeds, as
 * before, because the dashboard is open anyway.
 */
export async function POST(request: Request) {
  try {
    if (isBetterAuthEnabled()) {
      return NextResponse.json(
        { error: "পুরনো লগইন বন্ধ — নতুন লগইন পেজ ব্যবহার করুন।" },
        { status: 410 },
      );
    }
    if (!isLegacyAuthEnabled()) {
      return NextResponse.json({ ok: true, authEnabled: false });
    }
    const body = await readJson(request);
    const username = asString(body.username);
    const password = typeof body.password === "string" ? body.password : "";

    if (!(await checkCredentials(username, password))) {
      return NextResponse.json(
        { error: "নাম বা পাসওয়ার্ড ভুল হয়েছে — আবার চেষ্টা করুন।" },
        { status: 401 },
      );
    }

    const response = NextResponse.json({ ok: true, authEnabled: true });
    response.cookies.set(SESSION_COOKIE, await createSessionToken(), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
      secure: process.env.NODE_ENV === "production",
    });
    return response;
  } catch (err) {
    return errorResponse(err);
  }
}
