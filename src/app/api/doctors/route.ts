import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_CHAMBER_ID,
  ensureDoctors,
  getQueueState,
} from "@/lib/queue";
import { errorResponse, parseDoctorFields, readJson } from "@/lib/api";
import {
  assertRole,
  CHAMBER_MANAGE_ROLES,
  resolveActor,
} from "@/lib/session";
import { assertChamberSubscriptionActive } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/** Add a new doctor to the chamber, with their own empty queue. */
export async function POST(request: Request) {
  try {
    // RBAC: managing doctors is chamber management — OWNER /
    // SUPER_ADMIN only, and the new doctor lands in the actor's chamber.
    const actor = await resolveActor(request);
    assertRole(actor, CHAMBER_MANAGE_ROLES);
    await assertChamberSubscriptionActive(actor);
    const body = await readJson(request);
    const fields = parseDoctorFields(body, true);
    const chamberId =
      actor.kind === "user" && actor.user.role !== "SUPER_ADMIN"
        ? actor.user.chamberId ?? DEFAULT_CHAMBER_ID
        : DEFAULT_CHAMBER_ID;
    await ensureDoctors(chamberId); // first-run migration of the legacy profile
    const count = await prisma.doctor.count({
      where: { chamberId },
    });
    await prisma.doctor.create({
      data: {
        name: fields.name ?? "",
        avgMinutesPerPatient: fields.avgMinutesPerPatient ?? 10,
        degrees: fields.degrees ?? null,
        specialty: fields.specialty ?? null,
        experience: fields.experience ?? null,
        photoUrl: fields.photoUrl ?? null,
        sortOrder: count,
        chamberId,
      },
    });
    return NextResponse.json(await getQueueState(chamberId), {
      status: 201,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
