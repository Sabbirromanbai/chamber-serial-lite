import { NextResponse } from "next/server";
import { isBetterAuthEnabled, isLegacyAuthEnabled } from "@/lib/auth-config";
import { getSessionUser } from "@/lib/session";
import { errorResponse } from "@/lib/api";
import { DEFAULT_CHAMBER_ID } from "@/lib/queue";
import { getChamberSubscription } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Who is looking at the dashboard right now? The dashboard uses this
 * to show/hide what each role may do (the API routes enforce the same
 * rules on the server — this endpoint is only for display).
 *
 * user is null in legacy/open mode, where the dashboard keeps its
 * historical full-access behaviour.
 */
export async function GET(request: Request) {
  try {
    const user = await getSessionUser(request);
    // The viewer's own chamber subscription — the dashboard renders
    // its renewal screen from this when the period has run out.
    // SUPER_ADMIN has no chamber and is never blocked (null).
    const sub =
      user && user.role !== "SUPER_ADMIN"
        ? await getChamberSubscription(user.chamberId ?? DEFAULT_CHAMBER_ID)
        : null;
    return NextResponse.json({
      authConfigured: isBetterAuthEnabled(),
      legacyMode: !isBetterAuthEnabled() && isLegacyAuthEnabled(),
      subscription: sub
        ? {
            plan: sub.plan,
            subEndsAt: sub.subEndsAt ? sub.subEndsAt.toISOString() : null,
            daysLeft: sub.daysLeft,
            expired: sub.expired,
          }
        : null,
      user: user
        ? {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            role: user.role,
            chamberId: user.chamberId,
            doctorId: user.doctorId,
          }
        : null,
    });
  } catch (err) {
    return errorResponse(err, 500);
  }
}
