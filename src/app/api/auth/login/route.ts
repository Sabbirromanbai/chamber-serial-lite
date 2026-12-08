import { NextResponse } from "next/server";
import {
  checkCredentials,
  createSessionToken,
  isAuthEnabled,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";
import { asString, errorResponse, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Staff login: verify env credentials, set the httpOnly session cookie. */
export async function POST(request: Request) {
  try {
    if (!isAuthEnabled()) {
      // Fail-safe mode: no password configured yet — the dashboard is
      // open anyway, so a "login" simply succeeds without a cookie.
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
