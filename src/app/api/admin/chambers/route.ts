import { NextResponse } from "next/server";
import { isBetterAuthEnabled } from "@/lib/auth-config";
import { DEFAULT_CHAMBER_ID, ensureDefaultChamber } from "@/lib/queue";
import { prisma } from "@/lib/prisma";
import { asString, errorResponse, HttpError, readJson } from "@/lib/api";
import {
  createUserAccount,
  resolveActor,
  type Actor,
} from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Super Admin chamber management (the /admin panel's backend).
 *
 *  - GET: every chamber with its doctors and account/doctor counts.
 *  - POST: create a chamber AND its Owner (admin) account in one go —
 *    this is the Super Admin "access দেওয়া" step: after this, the
 *    chamber's Owner signs in at /login and runs their own chamber.
 *
 * Only a SUPER_ADMIN session may use this in Better Auth mode. In
 * open/legacy mode the actor is the owner himself (pre-account
 * rollout), matching the rest of the app's fail-safe behaviour — but
 * creating accounts still needs Better Auth to be configured.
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
    await ensureDefaultChamber();
    const chambers = await prisma.chamber.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        doctors: {
          select: {
            id: true,
            name: true,
            degrees: true,
            specialty: true,
            experience: true,
            photoUrl: true,
            avgMinutesPerPatient: true,
          },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
        payments: { select: { amount: true } },
        _count: { select: { users: true, doctors: true } },
      },
    });
    return NextResponse.json({
      chambers: chambers.map((c) => ({
        id: c.id,
        name: c.name,
        isDefault: c.id === DEFAULT_CHAMBER_ID,
        createdAt: c.createdAt.toISOString(),
        plan: c.plan,
        subEndsAt: c.subEndsAt ? c.subEndsAt.toISOString() : null,
        totalPaid: c.payments.reduce((sum, p) => sum + p.amount, 0),
        doctors: c.doctors,
        userCount: c._count.users,
        doctorCount: c._count.doctors,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    if (!isBetterAuthEnabled()) {
      throw new HttpError(
        404,
        "লগইন সিস্টেম এখনো চালু হয়নি — আগে সার্ভারে BETTER_AUTH_SECRET সেট করতে হবে।",
      );
    }
    await assertAdmin(request);

    const body = await readJson(request);
    const chamberName = asString(body.chamberName);
    const ownerName = asString(body.ownerName);
    const ownerEmail = asString(body.ownerEmail);
    const ownerPassword =
      typeof body.ownerPassword === "string" ? body.ownerPassword : "";
    if (!chamberName || chamberName.length > 120) {
      throw new HttpError(400, "Chamber-এর নাম ঠিক করে লিখুন।");
    }

    // New chambers start on the free first month (locked pricing).
    const trialEnds = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const chamber = await prisma.chamber.create({
      data: { name: chamberName, plan: "FREE", subEndsAt: trialEnds },
    });
    try {
      const owner = await createUserAccount({
        name: ownerName,
        email: ownerEmail,
        password: ownerPassword,
        role: "OWNER",
        chamberId: chamber.id,
        doctorId: null,
      });
      return NextResponse.json(
        { ok: true, chamberId: chamber.id, ownerId: owner.id },
        { status: 201 },
      );
    } catch (err) {
      // Roll the empty chamber back so a failed owner (e.g. duplicate
      // email) never leaves an orphan chamber behind.
      await prisma.chamber
        .delete({ where: { id: chamber.id } })
        .catch(() => undefined);
      throw err;
    }
  } catch (err) {
    return errorResponse(err);
  }
}
