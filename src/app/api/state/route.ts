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
 * Full queue state for ONE chamber's doctors.
 * Optional ?doctor=<id>&serial=12 adds that patient's own position.
 *
 * Chamber scoping (A-to-Z test finding F1): a signed-in chamber
 * account (OWNER / STAFF / DOCTOR) always gets ITS OWN chamber's
 * state — never another chamber's doctors or queue. Anonymous
 * visitors get the default chamber (the public patient page / QR),
 * unless the link names a chamber with ?chamber=<id> (a per-chamber
 * QR) — a chamber id that does not exist falls back to the default
 * chamber, so a stale QR never hard-errors. SUPER_ADMIN sees the
 * default chamber, or the ?chamber= one when named.
 *
 * A signed-in chamber account whose subscription has expired gets
 * the 403 SUBSCRIPTION_EXPIRED block instead: the dashboard must not
 * keep working off this feed. SUPER_ADMIN is never blocked. For
 * anonymous visitors the state itself carries the chamber's
 * subscription flag, and an expired chamber's queue is not served
 * (see getQueueState).
 */
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const user = await getSessionUser(request);

    let chamberId = DEFAULT_CHAMBER_ID;
    if (user && user.role !== "SUPER_ADMIN") {
      chamberId = user.chamberId ?? DEFAULT_CHAMBER_ID;
    } else {
      const requested = params.get("chamber");
      if (requested && requested !== DEFAULT_CHAMBER_ID) {
        // Same cold-start ride-through as the state itself
        // (withDbRetry): a waking database must not turn this check
        // into a 500 either.
        const exists = await withDbRetry(() =>
          getChamberSubscription(requested),
        );
        if (exists) chamberId = requested;
      }
    }

    const rawSerial = params.get("serial");
    const doctorId = params.get("doctor");
    const serial = rawSerial ? Number(rawSerial) : undefined;
    const own =
      doctorId && serial !== undefined && Number.isInteger(serial)
        ? { doctorId, serial }
        : undefined;

    if (user && user.role !== "SUPER_ADMIN") {
      // The expiry gate and the state load are independent — run
      // them together (F3) instead of one after the other.
      const [sub, state] = await Promise.all([
        withDbRetry(() => getChamberSubscription(chamberId)),
        getQueueState(chamberId, own),
      ]);
      if (sub?.expired) throw new SubscriptionExpiredError(sub.subEndsAt);
      return NextResponse.json(state);
    }

    const state = await getQueueState(chamberId, own);
    // Anonymous (patient-page) readers get masked phone numbers;
    // signed-in chamber accounts get the full state.
    return NextResponse.json(user ? state : maskStatePhones(state));
  } catch (err) {
    return errorResponse(err, 500);
  }
}
