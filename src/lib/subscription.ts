import type { Chamber } from "@prisma/client";
import { prisma } from "./prisma";
import { HttpError } from "./api";
import { DEFAULT_CHAMBER_ID } from "./queue";
import type { PackageOption } from "./pricing";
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

export interface RecordSubscriptionPaymentInput {
  chamberId: string;
  /** Locked package from src/lib/pricing.ts — plan + months come from it. */
  pkg: PackageOption;
  amount: number;
  method: string;
  note?: string | null;
  /**
   * When set, this payment settles that Owner payment claim: inside
   * the same transaction the claim flips PENDING → APPROVED and links
   * to the new Payment. A claim that is no longer pending aborts the
   * whole transaction, so a claim can never be approved (and paid)
   * twice.
   */
  claimId?: string;
}

export interface RecordSubscriptionPaymentResult {
  paymentId: string;
  subEndsAt: Date;
}

/**
 * Record a completed subscription payment and extend the chamber —
 * THE one place this happens. Both the Super Admin's manual
 * record-payment route (/api/admin/payments) and the approval of an
 * Owner's payment claim (/api/admin/claims) go through here, so the
 * two paths can never drift apart:
 *
 *  - a Payment row is created,
 *  - the chamber's plan becomes the package's plan,
 *  - subEndsAt extends by the package's months, counting from
 *    whichever is later: today or the current end date.
 *
 * All of it runs in one transaction.
 */
export async function recordSubscriptionPayment(
  input: RecordSubscriptionPaymentInput,
): Promise<RecordSubscriptionPaymentResult> {
  return prisma.$transaction(async (tx) => {
    const chamber = await tx.chamber.findUnique({
      where: { id: input.chamberId },
    });
    if (!chamber) throw new HttpError(404, "Chamber পাওয়া যায়নি।");

    const now = new Date();
    const base =
      chamber.subEndsAt && chamber.subEndsAt > now ? chamber.subEndsAt : now;
    const subEndsAt = new Date(base);
    subEndsAt.setMonth(subEndsAt.getMonth() + input.pkg.months);

    const payment = await tx.payment.create({
      data: {
        chamberId: chamber.id,
        amount: input.amount,
        package: input.pkg.key,
        months: input.pkg.months,
        method: input.method,
        note: input.note ?? null,
      },
    });
    await tx.chamber.update({
      where: { id: chamber.id },
      data: { plan: input.pkg.plan, subEndsAt },
    });

    if (input.claimId) {
      const settled = await tx.paymentClaim.updateMany({
        where: { id: input.claimId, status: "PENDING" },
        data: {
          status: "APPROVED",
          paymentId: payment.id,
          decidedAt: now,
        },
      });
      if (settled.count === 0) {
        throw new HttpError(409, "এই claim-এর সিদ্ধান্ত আগেই হয়ে গেছে।");
      }
    }

    return { paymentId: payment.id, subEndsAt };
  });
}
