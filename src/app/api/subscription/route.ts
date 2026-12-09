import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/api";
import { DEFAULT_CHAMBER_ID, ensureDefaultChamber } from "@/lib/queue";
import {
  assertRole,
  CHAMBER_MANAGE_ROLES,
  resolveActor,
} from "@/lib/session";
import { toChamberSubscription } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * The signed-in chamber's own subscription + billing view.
 *
 * OWNER (and SUPER_ADMIN) only — Staff and Doctor accounts get a 403,
 * matching the RBAC rule that billing is the owner's business. Returns
 * the chamber's plan, subscription end date, days left, its own
 * payment history, and its own payment claims with their statuses
 * (never another chamber's). Reachable even when the subscription
 * has expired — this is the billing view an expired Owner renews
 * from.
 */
export async function GET(request: Request) {
  try {
    const actor = await resolveActor(request);
    assertRole(actor, CHAMBER_MANAGE_ROLES);
    const chamberId =
      actor.kind === "user"
        ? (actor.user.chamberId ?? DEFAULT_CHAMBER_ID)
        : DEFAULT_CHAMBER_ID;
    await ensureDefaultChamber();
    const chamber = await prisma.chamber.findUnique({
      where: { id: chamberId },
      include: {
        payments: { orderBy: { paidAt: "desc" }, take: 20 },
        claims: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });
    if (!chamber) {
      return NextResponse.json({
        plan: "FREE",
        subEndsAt: null,
        daysLeft: null,
        totalPaid: 0,
        payments: [],
        claims: [],
      });
    }
    const subEndsAt = chamber.subEndsAt;
    // Same shared computation the expiry enforcement uses
    // (src/lib/subscription.ts), so the two can never disagree.
    const daysLeft = toChamberSubscription(chamber).daysLeft;
    return NextResponse.json({
      chamberName: chamber.name,
      plan: chamber.plan,
      subEndsAt: subEndsAt ? subEndsAt.toISOString() : null,
      daysLeft,
      totalPaid: chamber.payments.reduce((sum, p) => sum + p.amount, 0),
      payments: chamber.payments.map((p) => ({
        id: p.id,
        amount: p.amount,
        package: p.package,
        months: p.months,
        method: p.method,
        note: p.note,
        paidAt: p.paidAt.toISOString(),
      })),
      claims: chamber.claims.map((c) => ({
        id: c.id,
        package: c.package,
        plan: c.plan,
        months: c.months,
        amount: c.amount,
        method: c.method,
        trxId: c.trxId,
        senderNumber: c.senderNumber,
        payerName: c.payerName,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
        decidedAt: c.decidedAt ? c.decidedAt.toISOString() : null,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
