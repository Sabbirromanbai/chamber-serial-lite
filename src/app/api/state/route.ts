import { NextResponse } from "next/server";
import {
  getQueueState,
  withDbRetry,
  DEFAULT_CHAMBER_ID,
} from "@/lib/queue";
import { errorResponse } from "@/lib/api";
import { getSessionUser } from "@/lib/session";
import {
  getChamberSubscription,
  SubscriptionExpiredError,
} from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Full queue state for every doctor.
 * Optional ?doctor=<id>&serial=12 adds that patient's own position.
 *
 * Public for patients (no login) — but a signed-in chamber account
 * (OWNER / STAFF / DOCTOR) whose subscription has expired gets the
 * 403 SUBSCRIPTION_EXPIRED block instead: the dashboard must not
 * keep working off this feed. SUPER_ADMIN is never blocked. For
 * anonymous visitors the state itself carries the default chamber's
 * subscription flag, and an expired chamber's queue is not served
 * (see getQueueState).
 */
export async function GET(request: Request) {
  try {
    const user = await getSessionUser(request);
    if (user && user.role !== "SUPER_ADMIN") {
      // Same cold-start ride-through as the state itself (withDbRetry):
      // a waking database must not turn this check into a 500 either.
      const sub = await withDbRetry(() =>
        getChamberSubscription(user.chamberId ?? DEFAULT_CHAMBER_ID),
      );
      if (sub?.expired) throw new SubscriptionExpiredError(sub.subEndsAt);
    }
    const params = new URL(request.url).searchParams;
    const rawSerial = params.get("serial");
    const doctorId = params.get("doctor");
    const serial = rawSerial ? Number(rawSerial) : undefined;
    const own =
      doctorId && serial !== undefined && Number.isInteger(serial)
        ? { doctorId, serial }
        : undefined;
    const state = await getQueueState(own);
    return NextResponse.json(state);
  } catch (err) {
    return errorResponse(err, 500);
  }
}
