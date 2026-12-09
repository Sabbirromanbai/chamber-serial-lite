import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertDayOpen, getQueueState, getTodayDay, STATUS } from "@/lib/queue";
import { asString, errorResponse, readJson } from "@/lib/api";
import {
  assertDoctorInChamber,
  assertRole,
  QUEUE_WORK_ROLES,
  resolveActor,
} from "@/lib/session";
import { assertChamberSubscriptionActive } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Call the next patient of ONE doctor into the room.
 * If that doctor already has someone in the room, they are finished
 * (DONE) first, then the doctor's first waiting patient is called.
 */
export async function POST(request: Request) {
  try {
    // RBAC: daily queue work, own chamber only.
    const actor = await resolveActor(request);
    assertRole(actor, QUEUE_WORK_ROLES);
    await assertChamberSubscriptionActive(actor);
    const body = await readJson(request);
    const doctorId = asString(body.doctorId);
    if (!doctorId) throw new Error("আগে একজন ডাক্তার বেছে নিন।");
    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
    });
    if (!doctor) throw new Error("ডাক্তারকে পাওয়া যায়নি।");
    await assertDoctorInChamber(actor, doctorId);

    const day = await getTodayDay();
    assertDayOpen(day);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      const inRoom = await tx.patient.findFirst({
        where: { dayId: day.id, doctorId, status: STATUS.IN_ROOM },
        orderBy: { sortOrder: "asc" },
      });
      const next = await tx.patient.findFirst({
        where: { dayId: day.id, doctorId, status: STATUS.WAITING },
        orderBy: { sortOrder: "asc" },
      });
      if (!inRoom && !next) throw new Error("অপেক্ষায় কোনো রোগী নেই।");

      if (inRoom) {
        await tx.patient.update({
          where: { id: inRoom.id },
          data: { status: STATUS.DONE, finishedAt: now },
        });
      }
      if (next) {
        await tx.patient.update({
          where: { id: next.id },
          data: { status: STATUS.IN_ROOM, calledAt: now, finishedAt: null },
        });
      }
    });

    return NextResponse.json(await getQueueState());
  } catch (err) {
    return errorResponse(err);
  }
}
