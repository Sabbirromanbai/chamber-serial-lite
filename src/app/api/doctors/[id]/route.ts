import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_CHAMBER_ID,
  ensureDoctors,
  getQueueState,
  getTodayDay,
} from "@/lib/queue";
import { errorResponse, parseDoctorFields, readJson } from "@/lib/api";
import {
  assertDoctorInChamber,
  assertRole,
  CHAMBER_MANAGE_ROLES,
  resolveActor,
} from "@/lib/session";
import { assertChamberSubscriptionActive } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/** Edit one doctor's profile. */
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // RBAC: chamber management, own chamber only.
    const actor = await resolveActor(request);
    assertRole(actor, CHAMBER_MANAGE_ROLES);
    await assertChamberSubscriptionActive(actor);
    const { id } = await context.params;
    const body = await readJson(request);
    const fields = parseDoctorFields(body, false);
    const doctor = await prisma.doctor.findUnique({ where: { id } });
    if (!doctor) throw new Error("ডাক্তারকে পাওয়া যায়নি।");
    await assertDoctorInChamber(actor, id);
    await prisma.doctor.update({ where: { id }, data: fields });
    return NextResponse.json(
      await getQueueState(doctor.chamberId ?? DEFAULT_CHAMBER_ID),
    );
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * Remove a doctor. Blocked while they are the chamber's only doctor or
 * still have patients today; past days keep their history (the doctor
 * link on old patients is cleared by the schema's SetNull rule).
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // RBAC: chamber management, own chamber only.
    const actor = await resolveActor(request);
    assertRole(actor, CHAMBER_MANAGE_ROLES);
    await assertChamberSubscriptionActive(actor);
    const { id } = await context.params;
    const doctor = await prisma.doctor.findUnique({ where: { id } });
    if (!doctor) throw new Error("ডাক্তারকে পাওয়া যায়নি।");
    await assertDoctorInChamber(actor, id);
    // The "at least one doctor" rule and the today check are scoped
    // to the doctor's OWN chamber (F1) — other chambers' doctors and
    // days must not block or be counted here.
    const chamberId = doctor.chamberId ?? DEFAULT_CHAMBER_ID;
    const chamberDoctors = await ensureDoctors(chamberId);
    if (chamberDoctors.length <= 1)
      throw new Error("কমপক্ষে একজন ডাক্তার থাকতেই হবে।");
    const today = await getTodayDay(chamberId);
    const todaysPatients = await prisma.patient.count({
      where: { dayId: today.id, doctorId: id },
    });
    if (todaysPatients > 0)
      throw new Error("আজ এই ডাক্তারের রোগী আছে — আজ তাকে মোছা যাবে না।");
    await prisma.doctor.delete({ where: { id } });
    return NextResponse.json(await getQueueState(chamberId));
  } catch (err) {
    return errorResponse(err);
  }
}
