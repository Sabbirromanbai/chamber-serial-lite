import { NextResponse } from "next/server";
import { auth, isBetterAuthEnabled } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Better Auth's own endpoints (sign-in, sign-out, session, …) live
 * under /api/auth/*. They stay CLOSED (404) until BETTER_AUTH_SECRET
 * is configured — before that the placeholder secret must never sign
 * a real session, and the app runs in legacy/open mode instead.
 */
async function handler(request: Request): Promise<Response> {
  if (!isBetterAuthEnabled()) {
    return NextResponse.json(
      { error: "লগইন সিস্টেম এখনো চালু হয়নি।" },
      { status: 404 },
    );
  }
  return auth.handler(request);
}

export { handler as GET, handler as POST };
