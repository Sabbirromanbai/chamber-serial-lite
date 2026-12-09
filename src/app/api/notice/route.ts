import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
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
import {
  actorChamberId,
  assertChamberSubscriptionActive,
} from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Publish (or update) a delay notice for today. The body may carry a
 * doctorId: that notice then belongs to that doctor only. Without a
 * doctorId the notice is chamber-wide (all doctors). One notice per
 * scope — publishing again updates it (find-then-write, because the
 * doctorId column is nullable and cannot carry a unique upsert key).
 */
export async function POST(request: Request) {
  try {
    // RBAC: the delay notice is daily queue work (staff included).
    const actor = await resolveActor(request);
    assertRole(actor, QUEUE_WORK_ROLES);
    await assertChamberSubscriptionActive(actor);
    const body = await readJson(request);
    const delayMinutes = asInt(body.delayMinutes);
    const message = asString(body.message);
    const doctorId = asString(body.doctorId) || null;

    if (delayMinutes === null || delayMinutes < 5 || delayMinutes > 180)
      throw new Error("দেরির সময় ৫–১৮০ মিনিটের মধ্যে হতে হবে।");
    if (!message || message.length > 200)
      throw new Error("ঘোষণার বার্তা লিখুন (সর্বোচ্চ ২০০ অক্ষর)।");
    // The notice lands on ONE chamber's day (F1): the doctor's
    // chamber for a doctor notice, the actor's own chamber for a
    // chamber-wide one.
    let chamberId = actorChamberId(actor) ?? DEFAULT_CHAMBER_ID;
    if (doctorId) {
      const doctor = await prisma.doctor.findUnique({
        where: { id: doctorId },
      });
      if (!doctor) throw new Error("ডাক্তারকে পাওয়া যায়নি।");
      await assertDoctorInChamber(actor, doctorId);
      chamberId = doctor.chamberId ?? DEFAULT_CHAMBER_ID;
    }

    const day = await getTodayDay(chamberId);
    const existing = await prisma.notice.findFirst({
      where: { dayId: day.id, doctorId },
    });
    if (existing) {
      await prisma.notice.update({
        where: { id: existing.id },
        data: { delayMinutes, message },
      });
    } else {
      await prisma.notice.create({
        data: { dayId: day.id, doctorId, delayMinutes, message },
      });
    }
    return NextResponse.json(await getQueueState(chamberId));
  } catch (err) {
    return errorResponse(err);
  }
}

/**
 * Remove a delay notice. ?doctorId=<id> removes that doctor's notice;
 * no doctorId removes the chamber-wide one.
 */
export async function DELETE(request: Request) {
  try {
    const actor = await resolveActor(request);
    assertRole(actor, QUEUE_WORK_ROLES);
    await assertChamberSubscriptionActive(actor);
    const doctorId =
      new URL(request.url).searchParams.get("doctorId") || null;
    let chamberId = actorChamberId(actor) ?? DEFAULT_CHAMBER_ID;
    if (doctorId) {
      await assertDoctorInChamber(actor, doctorId);
      const doctor = await prisma.doctor.findUnique({
        where: { id: doctorId },
        select: { chamberId: true },
      });
      chamberId = doctor?.chamberId ?? DEFAULT_CHAMBER_ID;
    }
    const day = await getTodayDay(chamberId);
    await prisma.notice.deleteMany({ where: { dayId: day.id, doctorId } });
    return NextResponse.json(await getQueueState(chamberId));
  } catch (err) {
    return errorResponse(err);
  }
}
