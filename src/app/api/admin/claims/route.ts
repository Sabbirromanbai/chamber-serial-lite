import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { asString, errorResponse, HttpError, readJson } from "@/lib/api";
import { resolveActor, type Actor } from "@/lib/session";
import { findPackage } from "@/lib/pricing";
import { recordSubscriptionPayment } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Owner payment claims (Super Admin only).
 *
 *  - GET: every chamber's claims — PENDING ones first (oldest first,
 *    so the longest-waiting Owner is served first), then the most
 *    recently decided ones.
 *  - POST { claimId, action: "APPROVE" | "REJECT" }: decide a claim.
 *    APPROVE records the Payment and extends the chamber through the
 *    shared helper (src/lib/subscription.ts) — the exact same code
 *    path as a manually recorded payment. REJECT only marks the
 *    claim; no payment, no extension. A claim that has already been
 *    decided can never be decided again.
 */

async function assertAdmin(request: Request): Promise<Actor> {
  const actor = await resolveActor(request);
  if (actor.kind === "user" && actor.user.role !== "SUPER_ADMIN") {
    throw new HttpError(403, "শুধু Super Admin এই কাজ করতে পারবেন।");
  }
  return actor;
}

interface ClaimDTO {
  id: string;
  chamberId: string;
  chamberName: string;
  package: string;
  plan: string;
  months: number;
  amount: number;
  method: string;
  trxId: string;
  senderNumber: string;
  payerName: string;
  status: string;
  paymentId: string | null;
  createdAt: string;
  decidedAt: string | null;
}

type ClaimRow = {
  id: string;
  chamberId: string;
  package: string;
  plan: string;
  months: number;
  amount: number;
  method: string;
  trxId: string;
  senderNumber: string;
  payerName: string;
  status: string;
  paymentId: string | null;
  createdAt: Date;
  decidedAt: Date | null;
  chamber: { name: string };
};

function toDTO(c: ClaimRow): ClaimDTO {
  return {
    id: c.id,
    chamberId: c.chamberId,
    chamberName: c.chamber.name,
    package: c.package,
    plan: c.plan,
    months: c.months,
    amount: c.amount,
    method: c.method,
    trxId: c.trxId,
    senderNumber: c.senderNumber,
    payerName: c.payerName,
    status: c.status,
    paymentId: c.paymentId,
    createdAt: c.createdAt.toISOString(),
    decidedAt: c.decidedAt ? c.decidedAt.toISOString() : null,
  };
}

export async function GET(request: Request) {
  try {
    await assertAdmin(request);
    const [pending, decided] = await Promise.all([
      prisma.paymentClaim.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        take: 50,
        include: { chamber: { select: { name: true } } },
      }),
      prisma.paymentClaim.findMany({
        where: { status: { not: "PENDING" } },
        orderBy: { decidedAt: "desc" },
        take: 30,
        include: { chamber: { select: { name: true } } },
      }),
    ]);
    return NextResponse.json({
      pendingCount: pending.length,
      claims: [...pending, ...decided].map(toDTO),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    await assertAdmin(request);
    const body = await readJson(request);
    const claimId = asString(body.claimId);
    const action = asString(body.action);
    if (action !== "APPROVE" && action !== "REJECT") {
      throw new HttpError(400, "সিদ্ধান্ত (Approve / Reject) বেছে নিন।");
    }
    const claim = await prisma.paymentClaim.findUnique({
      where: { id: claimId },
    });
    if (!claim) throw new HttpError(404, "Claim পাওয়া যায়নি।");
    if (claim.status !== "PENDING") {
      throw new HttpError(409, "এই claim-এর সিদ্ধান্ত আগেই হয়ে গেছে।");
    }

    if (action === "REJECT") {
      // Mark only — no Payment row, no extension. updateMany with the
      // PENDING condition keeps a double-decide race harmless.
      const updated = await prisma.paymentClaim.updateMany({
        where: { id: claim.id, status: "PENDING" },
        data: { status: "REJECTED", decidedAt: new Date() },
      });
      if (updated.count === 0) {
        throw new HttpError(409, "এই claim-এর সিদ্ধান্ত আগেই হয়ে গেছে।");
      }
      return NextResponse.json({ ok: true, status: "REJECTED" });
    }

    const pkg = findPackage(claim.package);
    if (!pkg) {
      throw new HttpError(400, "Claim-এর প্যাকেজটি price table-এ নেই।");
    }
    // Approve = record the payment + extend the chamber + settle the
    // claim, atomically, through the shared helper — the same code
    // path as /api/admin/payments.
    const recorded = await recordSubscriptionPayment({
      chamberId: claim.chamberId,
      pkg,
      amount: claim.amount,
      method: claim.method,
      note: `Claim অনুমোদিত — TrxID ${claim.trxId}, ${claim.senderNumber} (${claim.payerName})`,
      claimId: claim.id,
    });
    return NextResponse.json({
      ok: true,
      status: "APPROVED",
      paymentId: recorded.paymentId,
      subEndsAt: recorded.subEndsAt.toISOString(),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
