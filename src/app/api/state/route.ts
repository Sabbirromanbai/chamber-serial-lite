import { NextResponse } from "next/server";
import {
  getQueueState,
  withDbRetry,
  DEFAULT_CHAMBER_ID,
  type PatientDTO,
  type QueueState,
} from "@/lib/queue";
import { errorResponse } from "@/lib/api";
import { getSessionUser } from "@/lib/session";
import {
  getChamberSubscription,
  SubscriptionExpiredError,
} from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Privacy guard for anonymous readers (A-to-Z test finding, 2026-12-09):
 * the patient page only ever needs the last 4 digits of a phone number
 * (same-name disambiguation — the UI masks for display, but the raw
 * JSON used to carry every patient's full number to anyone on the
 * internet). Signed-in chamber accounts keep the full number — the
 * desk needs it to call patients. The masked form keeps the real
 * last-4 digits, so the client-side maskPhone() renders it unchanged.
 */
function maskPhoneForPublic(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return null;
  return `•••• ${digits.slice(-4)}`;
}

function maskStatePhones(state: QueueState): QueueState {
  const mask = (p: PatientDTO | null): PatientDTO | null =>
    p ? { ...p, phone: maskPhoneForPublic(p.phone) } : p;
  return {
    ...state,
    own: mask(state.own),
    doctors: state.doctors.map((d) => ({
      ...d,
      nowServing: mask(d.nowServing),
      waiting: d.waiting.map((p) => mask(p) as PatientDTO),
      finished: d.finished.map((p) => mask(p) as PatientDTO),
    })),
  };
}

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
    // Anonymous (patient-page) readers get masked phone numbers;
    // signed-in chamber accounts get the full state.
    return NextResponse.json(user ? state : maskStatePhones(state));
  } catch (err) {
    return errorResponse(err, 500);
  }
}
