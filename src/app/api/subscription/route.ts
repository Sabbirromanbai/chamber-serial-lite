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
 * the chamber's plan, subscription end date, days left, and its own
 * payment history (never another chamber's).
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
      },
    });
    if (!chamber) {
      return NextResponse.json({
        plan: "FREE",
        subEndsAt: null,
        daysLeft: null,
        totalPaid: 0,
        payments: [],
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
    });
  } catch (err) {
    return errorResponse(err);
  }
}
