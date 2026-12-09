import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  assertDayOpen,
  DEFAULT_CHAMBER_ID,
  getQueueState,
  getTodayDay,
} from "@/lib/queue";
import { asInt, asString, errorResponse, readJson } from "@/lib/api";
import {
  assertDoctorInChamber,
  assertRole,
  QUEUE_WORK_ROLES,
  resolveActor,
} from "@/lib/session";
import { assertChamberSubscriptionActive } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Add a patient to one doctor's queue for today; the serial number is
 * automatic and counts only within that doctor's own queue.
 */
export async function POST(request: Request) {
  try {
    // RBAC: daily queue work — SUPER_ADMIN / OWNER / STAFF of the
    // doctor's own chamber (DOCTOR accounts are view-only).
    const actor = await resolveActor(request);
    assertRole(actor, QUEUE_WORK_ROLES);
    await assertChamberSubscriptionActive(actor);
    const body = await readJson(request);
    const name = asString(body.name);
    const phone = asString(body.phone);
    const reason = asString(body.reason);
    const age = asInt(body.age);
    const doctorId = asString(body.doctorId);

    if (!name || name.length > 80)
      throw new Error("রোগীর নাম ঠিক করে লিখুন।");
    // Name AND phone are both mandatory (owner's rule, 2026-12-08):
    // the phone's last digits tell same-name patients apart.
    if (!phone) throw new Error("রোগীর ফোন নম্বর দিন — এটি অবশ্যই লাগবে।");
    if (phone.length > 25) throw new Error("ফোন নম্বরটি বেশি বড়।");
    if (reason.length > 120) throw new Error("সমস্যার বর্ণনা বেশি বড়।");
    if (age !== null && (age < 0 || age > 130))
      throw new Error("বয়স ঠিক করে লিখুন।");
    if (!doctorId) throw new Error("আগে একজন ডাক্তার বেছে নিন।");
    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
    });
    if (!doctor) throw new Error("ডাক্তারকে পাওয়া যায়নি।");
    await assertDoctorInChamber(actor, doctorId);

    // The patient lands in the DOCTOR'S chamber's day (F1) — the day
    // is per-chamber, so serials never mix across chambers.
    const chamberId = doctor.chamberId ?? DEFAULT_CHAMBER_ID;
    const day = await getTodayDay(chamberId);
    assertDayOpen(day);

    // Next serial = highest serial in this doctor's queue today + 1.
    const max = await prisma.patient.aggregate({
      where: { dayId: day.id, doctorId },
      _max: { serial: true, sortOrder: true },
    });
    const serial = (max._max.serial ?? 0) + 1;

    await prisma.patient.create({
      data: {
        dayId: day.id,
        doctorId,
        serial,
        sortOrder: (max._max.sortOrder ?? 0) + 1,
        name,
        phone: phone || null,
        reason: reason || null,
        age,
      },
    });
    return NextResponse.json(await getQueueState(chamberId), {
      status: 201,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
