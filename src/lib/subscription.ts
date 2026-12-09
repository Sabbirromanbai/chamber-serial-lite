import type { Chamber } from "@prisma/client";
import { prisma } from "./prisma";
import { HttpError } from "./api";
import { DEFAULT_CHAMBER_ID } from "./queue";
import type { Actor } from "./session";

/**
 * Subscription expiry — the single source of truth.
 *
 * A chamber's subscription lives on its Chamber row: `plan`
 * ("FREE" = the free first month, "SINGLE", "MULTI") and `subEndsAt`
 * (when the current free/paid period runs out). The rule used
 * everywhere (Super Admin panel, owner billing, and now enforcement):
 *
 *   active  ⟺  subEndsAt is null (never set) OR subEndsAt > now
 *   expired ⟺  subEndsAt is set AND subEndsAt <= now
 *
 * null means "not set" — the legacy default chamber was created
 * before subscriptions existed and carries no end date; it must keep
 * working exactly as before. New chambers always get an end date
 * (the admin panel sets the 30-day free trial on creation, and every
 * recorded payment extends it — see src/app/api/admin/payments).
 *
 * When a chamber IS expired the service switches off automatically:
 *  - every dashboard API route for that chamber's accounts answers
 *    403 with code "SUBSCRIPTION_EXPIRED" (assertChamberSubscriptionActive),
 *  - the dashboard shows a renewal screen instead of the queue,
 *  - the public patient page shows a polite "service off" notice
 *    (the state API stops serving that chamber's queue).
 * SUPER_ADMIN is never blocked — he is the one who renews.
 */

export const SUBSCRIPTION_EXPIRED_CODE = "SUBSCRIPTION_EXPIRED";

export const SUBSCRIPTION_EXPIRED_MESSAGE =
  "এই চেম্বারের সাবস্ক্রিপশনের মেয়াদ শেষ হয়ে গেছে — renew করতে Super Admin-এর সাথে যোগাযোগ করুন।";

/** The one expiry test — same comparison the admin panel uses. */
export function subscriptionExpired(
  subEndsAt: Date | null,
  now: Date = new Date(),
): boolean {
  return subEndsAt !== null && subEndsAt.getTime() <= now.getTime();
}

export interface ChamberSubscription {
  chamberId: string;
  plan: string;
  subEndsAt: Date | null;
  expired: boolean;
  /** Whole days left (ceil) — the same formula /api/subscription shows. */
  daysLeft: number | null;
}

/** Normalise a Chamber row into the shared subscription view. */
export function toChamberSubscription(
  chamber: Pick<Chamber, "id" | "plan" | "subEndsAt">,
  now: Date = new Date(),
): ChamberSubscription {
  const subEndsAt = chamber.subEndsAt;
  return {
    chamberId: chamber.id,
    plan: chamber.plan,
    subEndsAt,
    expired: subscriptionExpired(subEndsAt, now),
    daysLeft: subEndsAt
      ? Math.ceil((subEndsAt.getTime() - now.getTime()) / 86_400_000)
      : null,
  };
}

/** One chamber's subscription view, or null when the chamber is gone. */
export async function getChamberSubscription(
  chamberId: string,
): Promise<ChamberSubscription | null> {
  const chamber = await prisma.chamber.findUnique({
    where: { id: chamberId },
    select: { id: true, plan: true, subEndsAt: true },
  });
  return chamber ? toChamberSubscription(chamber) : null;
}

/** The 403 thrown when an expired chamber's account tries to work. */
export class SubscriptionExpiredError extends HttpError {
  constructor(subEndsAt: Date | null) {
    super(403, SUBSCRIPTION_EXPIRED_MESSAGE);
    this.code = SUBSCRIPTION_EXPIRED_CODE;
    this.subEndsAt = subEndsAt ? subEndsAt.toISOString() : null;
  }
}

/**
 * The chamber whose subscription governs this actor — or null when
 * the actor can never be blocked (SUPER_ADMIN). Chamber accounts use
 * their own chamber; legacy/open actors run the default chamber.
 */
export function actorChamberId(actor: Actor): string | null {
  if (actor.kind === "user") {
    if (actor.user.role === "SUPER_ADMIN") return null;
    return actor.user.chamberId ?? DEFAULT_CHAMBER_ID;
  }
  return DEFAULT_CHAMBER_ID;
}

/**
 * Throw SubscriptionExpiredError when the actor's chamber subscription
 * has run out. Call this in every dashboard API route right after the
 * role check — enforcement is server-side on each call, never just a
 * hidden button. SUPER_ADMIN passes unconditionally.
 */
export async function assertChamberSubscriptionActive(
  actor: Actor,
): Promise<void> {
  const chamberId = actorChamberId(actor);
  if (!chamberId) return;
  const sub = await getChamberSubscription(chamberId);
  if (sub?.expired) throw new SubscriptionExpiredError(sub.subEndsAt);
}
