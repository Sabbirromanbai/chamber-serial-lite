import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { asString, errorResponse, HttpError, readJson } from "@/lib/api";
import { resolveActor, type Actor } from "@/lib/session";
import { findPackage, PAYMENT_METHODS } from "@/lib/pricing";

export const dynamic = "force-dynamic";

/**
 * Subscription payments (Super Admin only).
 *
 *  - GET: the latest payments across all chambers, newest first.
 *  - POST: record a payment the Super Admin received by hand (bKash /
 *    Nagad / cash / bank — sales are demo-led, no gateway yet). The
 *    package comes from the locked price table; recording a payment
 *    sets the chamber's plan and extends its subscription end date by
 *    the package months, counting from whichever is later: today or
 *    the current end date.
 */

async function assertAdmin(request: Request): Promise<Actor> {
  const actor = await resolveActor(request);
  if (actor.kind === "user" && actor.user.role !== "SUPER_ADMIN") {
    throw new HttpError(403, "শুধু Super Admin এই কাজ করতে পারবেন।");
  }
  return actor;
}

export async function GET(request: Request) {
  try {
    await assertAdmin(request);
    const payments = await prisma.payment.findMany({
      orderBy: { paidAt: "desc" },
      take: 50,
      include: { chamber: { select: { name: true } } },
    });
    const total = await prisma.payment.aggregate({ _sum: { amount: true } });
    return NextResponse.json({
      totalRevenue: total._sum.amount ?? 0,
      payments: payments.map((p) => ({
        id: p.id,
        chamberId: p.chamberId,
        chamberName: p.chamber.name,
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

export async function POST(request: Request) {
  try {
    await assertAdmin(request);
    const body = await readJson(request);
    const chamberId = asString(body.chamberId);
    const pkg = findPackage(asString(body.package));
    const method = asString(body.method);
    const note = asString(body.note);
    const amountRaw =
      typeof body.amount === "number"
        ? body.amount
        : Number(asString(body.amount));

    const chamber = await prisma.chamber.findUnique({
      where: { id: chamberId },
    });
    if (!chamber) throw new HttpError(404, "Chamber পাওয়া যায়নি।");
    if (!pkg) throw new HttpError(400, "ঠিকমতো প্যাকেজ বেছে নিন।");
    if (!(PAYMENT_METHODS as readonly string[]).includes(method)) {
      throw new HttpError(400, "পেমেন্টের মাধ্যম বেছে নিন।");
    }
    const amount =
      Number.isInteger(amountRaw) && amountRaw > 0 ? amountRaw : pkg.price;
    if (amount > 1_000_000) {
      throw new HttpError(400, "টাকার পরিমাণ ঠিক করে লিখুন।");
    }

    const now = new Date();
    const base =
      chamber.subEndsAt && chamber.subEndsAt > now ? chamber.subEndsAt : now;
    const subEndsAt = new Date(base);
    subEndsAt.setMonth(subEndsAt.getMonth() + pkg.months);

    const payment = await prisma.payment.create({
      data: {
        chamberId: chamber.id,
        amount,
        package: pkg.key,
        months: pkg.months,
        method,
        note: note || null,
      },
    });
    await prisma.chamber.update({
      where: { id: chamber.id },
      data: { plan: pkg.plan, subEndsAt },
    });
    return NextResponse.json(
      { ok: true, paymentId: payment.id, subEndsAt: subEndsAt.toISOString() },
      { status: 201 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
