import { hashPassword } from "better-auth/crypto";
import { auth } from "./auth";
import { isBetterAuthEnabled, isLegacyAuthEnabled } from "./auth-config";
import { HttpError } from "./api";
import { prisma } from "./prisma";
import { DEFAULT_CHAMBER_ID } from "./queue";

/**
 * Server-side session + RBAC guards (Step 4 of the roadmap).
 *
 * Roles (locked by the owner — do not change):
 *  - SUPER_ADMIN: the platform owner. All chambers, subscriptions.
 *  - OWNER: one chamber — doctors, staff accounts, settings, reports.
 *  - STAFF: daily serial work only (add patient, call next,
 *    done/no-show/requeue, delay notice). No settings/accounts/delete.
 *  - DOCTOR: view-only — sees their own queue and how many are waiting.
 * Patients never log in (QR only) and have no role.
 *
 * Every mutating API route resolves the Actor first and checks both
 * the role AND the chamber scope here on the server — hiding buttons
 * in the UI is never the only protection.
 */

export const ROLES = ["SUPER_ADMIN", "OWNER", "STAFF", "DOCTOR"] as const;
export type Role = (typeof ROLES)[number];

/** Roles allowed to run the daily queue. */
export const QUEUE_WORK_ROLES: Role[] = ["SUPER_ADMIN", "OWNER", "STAFF"];
/** Roles allowed to manage a chamber (settings, doctors, accounts, day). */
export const CHAMBER_MANAGE_ROLES: Role[] = ["SUPER_ADMIN", "OWNER"];

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  chamberId: string | null;
  doctorId: string | null;
}

/**
 * Who is calling an API route:
 *  - "user": a real Better Auth session (role + chamber enforced).
 *  - "legacy": the old shared staff login. The middleware already
 *    verified its cookie, and that login historically could do
 *    everything, so routes treat it as the chamber owner.
 *  - "open": no auth configured yet — allowed, so a fresh deploy can
 *    never lock the owner out (pre-auth rollout state).
 */
export type Actor =
  | { kind: "user"; user: SessionUser }
  | { kind: "legacy" }
  | { kind: "open" };

function asRole(value: unknown): Role {
  return typeof value === "string" &&
    (ROLES as readonly string[]).includes(value)
    ? (value as Role)
    : "STAFF";
}

/** The signed-in Better Auth user for this request, or null. */
export async function getSessionUser(
  request: Request,
): Promise<SessionUser | null> {
  if (!isBetterAuthEnabled()) return null;
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return null;
  const u = session.user;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image ?? null,
    role: asRole(u.role),
    chamberId: u.chamberId ?? null,
    doctorId: u.doctorId ?? null,
  };
}

/**
 * Resolve the actor for a protected route. In Better Auth mode an
 * unauthenticated call is rejected here (401) — this is the real
 * server-side gate behind the middleware's optimistic cookie check.
 */
export async function resolveActor(request: Request): Promise<Actor> {
  if (isBetterAuthEnabled()) {
    const user = await getSessionUser(request);
    if (!user) {
      throw new HttpError(401, "লগইন করা নেই — আগে লগইন করুন।");
    }
    return { kind: "user", user };
  }
  if (isLegacyAuthEnabled()) return { kind: "legacy" };
  return { kind: "open" };
}

/** Throw 403 unless the actor's role is in the allowed list. */
export function assertRole(actor: Actor, allowed: Role[]): void {
  if (actor.kind !== "user") return;
  if (!allowed.includes(actor.user.role)) {
    throw new HttpError(403, "আপনার এই কাজের অনুমতি নেই।");
  }
}

/**
 * Throw 403 unless the doctor belongs to the actor's chamber.
 * SUPER_ADMIN may act on any chamber; open/legacy actors are the
 * chamber's own people by definition.
 */
export async function assertDoctorInChamber(
  actor: Actor,
  doctorId: string | null,
): Promise<void> {
  if (actor.kind !== "user") return;
  const user = actor.user;
  if (user.role === "SUPER_ADMIN") return;
  // A patient recorded before doctors existed belongs to the default
  // chamber (ensureDoctors attaches them to Doctor #1 of "main").
  const effectiveDoctorId = doctorId;
  if (!effectiveDoctorId) {
    if (user.chamberId !== DEFAULT_CHAMBER_ID) {
      throw new HttpError(403, "এই রোগী আপনার চেম্বারের নন।");
    }
    return;
  }
  const doctor = await prisma.doctor.findUnique({
    where: { id: effectiveDoctorId },
    select: { chamberId: true },
  });
  if (!doctor) throw new HttpError(404, "ডাক্তারকে পাওয়া যায়নি।");
  const doctorChamber = doctor.chamberId ?? DEFAULT_CHAMBER_ID;
  if (doctorChamber !== user.chamberId) {
    throw new HttpError(403, "এই ডাক্তার আপনার চেম্বারের নন।");
  }
}

export interface NewAccountInput {
  name: string;
  email: string;
  password: string;
  role: Role;
  chamberId: string | null;
  doctorId: string | null;
}

/**
 * Create a login account directly (public sign-up is disabled).
 * Writes the User row plus the credential Account row exactly the way
 * Better Auth's own sign-up does (providerId "credential", accountId =
 * user id, scrypt password hash), so the normal sign-in flow finds it.
 */
export async function createUserAccount(
  input: NewAccountInput,
): Promise<{ id: string }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name || name.length > 80) throw new Error("নাম ঠিক করে লিখুন।");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160)
    throw new Error("সঠিক ইমেইল ঠিকানা লিখুন।");
  if (input.password.length < 8)
    throw new Error("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
  if (input.password.length > 128)
    throw new Error("পাসওয়ার্ড বেশি বড় হয়ে গেছে।");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("এই ইমেইলে আগেই একটি অ্যাকাউন্ট আছে।");

  if (input.role === "DOCTOR") {
    if (!input.doctorId)
      throw new Error("ডাক্তার অ্যাকাউন্টের জন্য ডাক্তার বেছে নিন।");
    const doctor = await prisma.doctor.findUnique({
      where: { id: input.doctorId },
    });
    if (!doctor) throw new Error("ডাক্তারকে পাওয়া যায়নি।");
    const linked = await prisma.user.findUnique({
      where: { doctorId: input.doctorId },
    });
    if (linked)
      throw new Error("এই ডাক্তারের জন্য আগেই একটি অ্যাকাউন্ট আছে।");
  }

  const hashed = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      emailVerified: true,
      role: input.role,
      chamberId: input.chamberId,
      doctorId: input.role === "DOCTOR" ? input.doctorId : null,
    },
  });
  await prisma.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: hashed,
    },
  });
  return { id: user.id };
}
