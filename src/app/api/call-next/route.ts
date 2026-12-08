import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertDayOpen, getQueueState, getTodayDay, STATUS } from "@/lib/queue";
import { errorResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Call the next patient into the room.
 * If someone is in the room, they are finished (DONE) first,
 * then the first waiting patient is called.
 */
export async function POST() {
  try {
    const day = await getTodayDay();
    assertDayOpen(day);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      const inRoom = await tx.patient.findFirst({
        where: { dayId: day.id, status: STATUS.IN_ROOM },
        orderBy: { sortOrder: "asc" },
      });
      const next = await tx.patient.findFirst({
        where: { dayId: day.id, status: STATUS.WAITING },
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
