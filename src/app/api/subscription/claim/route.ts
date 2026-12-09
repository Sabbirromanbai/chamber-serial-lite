import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { asString, errorResponse, HttpError, readJson } from "@/lib/api";
import { DEFAULT_CHAMBER_ID, ensureDefaultChamber } from "@/lib/queue";
import { resolveActor } from "@/lib/session";
import { CLAIM_METHODS, findPackage } from "@/lib/pricing";
import { normalizeDigits } from "@/lib/search";

export const dynamic = "force-dynamic";

/**
 * Submit a subscription payment CLAIM (Owner only, own chamber).
 *
 * GasHisab-style manual payment: the Owner has already sent money to
 * the platform's one bKash / Nagad / Rocket number (see PAYMENT_NUMBER
 * in src/lib/pricing.ts) and now reports it here — package, method,
 * transaction id, the number the money came from, and the payer's
 * name. The claim lands PENDING in the Super Admin panel; only an
 * approval records a real Payment and extends the subscription
 * (see /api/admin/claims).
 *
 * The amount, plan and months ALWAYS come from the locked price
 * table — a client-sent amount is ignored entirely.
 *
 * This route deliberately does NOT call
 * assertChamberSubscriptionActive: an expired chamber's Owner must
 * still be able to pay — paying is how they renew. Every other
 * chamber route stays blocked for them.
 */

/** Transaction ids are compared (and stored) upper-cased, space-free. */
function normalizeTrxId(raw: string): string {
  return normalizeDigits(raw).replace(/\s+/g, "").toUpperCase();
}

/** "8801712…" / "+880 1712…" / "০১৭১২…" → "01712…" (BD mobile). */
function normalizeSenderNumber(raw: string): string | null {
  let digits = normalizeDigits(raw).replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("880")) digits = `0${digits.slice(3)}`;
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

export async function POST(request: Request) {
  try {
    const actor = await resolveActor(request);
    // Owner only — billing is the owner's business. Legacy/open
    // actors are the (default) chamber's own people by definition,
    // matching the rest of the app's fail-safe pattern.
    let chamberId = DEFAULT_CHAMBER_ID;
    if (actor.kind === "user") {
      if (actor.user.role !== "OWNER") {
        throw new HttpError(
          403,
          "শুধু Chamber-এর Owner payment claim পাঠাতে পারবেন।",
        );
      }
      chamberId = actor.user.chamberId ?? DEFAULT_CHAMBER_ID;
    }
    await ensureDefaultChamber();
    const chamber = await prisma.chamber.findUnique({
      where: { id: chamberId },
      select: { id: true },
    });
    if (!chamber) throw new HttpError(404, "Chamber পাওয়া যায়নি।");

    const body = await readJson(request);
    const pkg = findPackage(asString(body.package));
    if (!pkg) throw new HttpError(400, "ঠিকমতো প্যাকেজ বেছে নিন।");
    const method = asString(body.method);
    if (!(CLAIM_METHODS as readonly string[]).includes(method)) {
      throw new HttpError(400, "পেমেন্টের মাধ্যম (bKash / Nagad / Rocket) বেছে নিন।");
    }
    const trxId = normalizeTrxId(asString(body.trxId));
    if (!/^[A-Z0-9]{6,32}$/.test(trxId)) {
      throw new HttpError(
        400,
        "সঠিক Transaction ID দিন (কমপক্ষে ৬ অক্ষর/সংখ্যা)।",
      );
    }
    const senderNumber = normalizeSenderNumber(asString(body.senderNumber));
    if (!senderNumber) {
      throw new HttpError(
        400,
        "যে নম্বর থেকে টাকা পাঠিয়েছেন, সেটি সঠিকভাবে লিখুন (01 দিয়ে শুরু ১১ সংখ্যা)।",
      );
    }
    const payerName = asString(body.payerName);
    if (payerName.length < 2 || payerName.length > 80) {
      throw new HttpError(400, "টাকা পাঠানো ব্যক্তির নাম লিখুন।");
    }

    // One real money transfer = one claim, platform-wide. A claim
    // that the Super Admin already rejected frees the id again (the
    // payer may have simply picked the wrong package); a pending or
    // approved one blocks any second use of the same transaction.
    const duplicate = await prisma.paymentClaim.findFirst({
      where: { trxId, status: { in: ["PENDING", "APPROVED"] } },
      select: { id: true },
    });
    if (duplicate) {
      throw new HttpError(
        409,
        "এই Transaction ID দিয়ে আগেই একটি claim পাঠানো হয়েছে — একই লেনদেন দুইবার claim করা যাবে না।",
      );
    }

    const claim = await prisma.paymentClaim.create({
      data: {
        chamberId,
        package: pkg.key,
        plan: pkg.plan,
        months: pkg.months,
        amount: pkg.price,
        method,
        trxId,
        senderNumber,
        payerName,
      },
    });
    return NextResponse.json(
      {
        ok: true,
        claim: {
          id: claim.id,
          package: claim.package,
          plan: claim.plan,
          months: claim.months,
          amount: claim.amount,
          method: claim.method,
          trxId: claim.trxId,
          senderNumber: claim.senderNumber,
          payerName: claim.payerName,
          status: claim.status,
          createdAt: claim.createdAt.toISOString(),
          decidedAt: null,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
