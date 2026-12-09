import { NextResponse } from "next/server";
import { isBetterAuthEnabled } from "@/lib/auth-config";
import { DEFAULT_CHAMBER_ID } from "@/lib/queue";
import { prisma } from "@/lib/prisma";
import {
  asString,
  errorResponse,
  HttpError,
  readJson,
} from "@/lib/api";
import {
  assertRole,
  CHAMBER_MANAGE_ROLES,
  createUserAccount,
  resolveActor,
  ROLES,
  type Role,
} from "@/lib/session";
import { assertChamberSubscriptionActive } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Login-account management (dashboard "অ্যাকাউন্ট" section).
 *
 *  - SUPER_ADMIN: sees and manages accounts of every chamber, and may
 *    create any role.
 *  - OWNER: sees only their own chamber's accounts; may create STAFF
 *    and DOCTOR accounts for their chamber.
 * Nobody can delete their own account, and the last SUPER_ADMIN can
 * never be deleted. Passwords are never returned.
 */

interface AccountDTO {
  id: string;
  name: string;
  email: string;
  role: string;
  chamberId: string | null;
  doctorId: string | null;
  createdAt: string;
}

function toDTO(u: {
  id: string;
  name: string;
  email: string;
  role: string;
  chamberId: string | null;
  doctorId: string | null;
  createdAt: Date;
}): AccountDTO {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    chamberId: u.chamberId,
    doctorId: u.doctorId,
    createdAt: u.createdAt.toISOString(),
  };
}

export async function GET(request: Request) {
  try {
    if (!isBetterAuthEnabled()) {
      return NextResponse.json({ authConfigured: false, accounts: [] });
    }
    const actor = await resolveActor(request);
    assertRole(actor, CHAMBER_MANAGE_ROLES);
    await assertChamberSubscriptionActive(actor);
    const where =
      actor.kind === "user" && actor.user.role !== "SUPER_ADMIN"
        ? { chamberId: actor.user.chamberId ?? DEFAULT_CHAMBER_ID }
        : {};
    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({
      authConfigured: true,
      accounts: users.map(toDTO),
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
    const actor = await resolveActor(request);
    assertRole(actor, CHAMBER_MANAGE_ROLES);
    await assertChamberSubscriptionActive(actor);

    const body = await readJson(request);
    const name = asString(body.name);
    const email = asString(body.email);
    const password =
      typeof body.password === "string" ? body.password : "";
    const roleRaw = asString(body.role);
    const role: Role = (ROLES as readonly string[]).includes(roleRaw)
      ? (roleRaw as Role)
      : "STAFF";
    const doctorId = asString(body.doctorId) || null;

    let chamberId: string | null = DEFAULT_CHAMBER_ID;
    if (actor.kind === "user") {
      if (actor.user.role === "SUPER_ADMIN") {
        // May create for any chamber (defaults to the main chamber);
        // a SUPER_ADMIN account itself belongs to no chamber.
        chamberId =
          role === "SUPER_ADMIN"
            ? null
            : asString(body.chamberId) || DEFAULT_CHAMBER_ID;
      } else {
        // OWNER: own chamber only, and never a new admin/owner.
        if (role === "SUPER_ADMIN" || role === "OWNER") {
          throw new HttpError(
            403,
            "Owner শুধু Staff আর Doctor অ্যাকাউন্ট তৈরি করতে পারবেন।",
          );
        }
        chamberId = actor.user.chamberId ?? DEFAULT_CHAMBER_ID;
      }
    }

    if (role === "DOCTOR" && doctorId) {
      const doctor = await prisma.doctor.findUnique({
        where: { id: doctorId },
        select: { chamberId: true },
      });
      if (!doctor) throw new HttpError(404, "ডাক্তারকে পাওয়া যায়নি।");
      const doctorChamber = doctor.chamberId ?? DEFAULT_CHAMBER_ID;
      if (chamberId !== null && doctorChamber !== chamberId) {
        throw new HttpError(403, "এই ডাক্তার আপনার চেম্বারের নন।");
      }
    }

    const created = await createUserAccount({
      name,
      email,
      password,
      role,
      chamberId,
      doctorId,
    });
    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request) {
  try {
    if (!isBetterAuthEnabled()) {
      throw new HttpError(404, "লগইন সিস্টেম এখনো চালু হয়নি।");
    }
    const actor = await resolveActor(request);
    assertRole(actor, CHAMBER_MANAGE_ROLES);
    await assertChamberSubscriptionActive(actor);

    const id = new URL(request.url).searchParams.get("id") ?? "";
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new HttpError(404, "অ্যাকাউন্টটি পাওয়া যায়নি।");

    if (actor.kind === "user") {
      if (actor.user.id === target.id) {
        throw new HttpError(400, "নিজের অ্যাকাউন্ট নিজে মোছা যাবে না।");
      }
      if (
        actor.user.role !== "SUPER_ADMIN" &&
        target.chamberId !== actor.user.chamberId
      ) {
        throw new HttpError(403, "এই অ্যাকাউন্ট আপনার চেম্বারের নয়।");
      }
    }
    if (target.role === "SUPER_ADMIN") {
      const admins = await prisma.user.count({
        where: { role: "SUPER_ADMIN" },
      });
      if (admins <= 1) {
        throw new HttpError(
          400,
          "একমাত্র Super Admin অ্যাকাউন্ট মোছা যাবে না।",
        );
      }
    }

    await prisma.user.delete({ where: { id: target.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
