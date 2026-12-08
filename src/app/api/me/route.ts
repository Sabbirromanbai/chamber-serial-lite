import { NextResponse } from "next/server";
import { isBetterAuthEnabled, isLegacyAuthEnabled } from "@/lib/auth-config";
import { getSessionUser } from "@/lib/session";
import { errorResponse } from "@/lib/api";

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
    return NextResponse.json({
      authConfigured: isBetterAuthEnabled(),
      legacyMode: !isBetterAuthEnabled() && isLegacyAuthEnabled(),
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
