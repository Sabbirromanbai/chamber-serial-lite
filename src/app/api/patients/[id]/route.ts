import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getQueueState, STATUS } from "@/lib/queue";
import { errorResponse, readJson } from "@/lib/api";
import {
  assertDoctorInChamber,
  assertRole,
  QUEUE_WORK_ROLES,
  resolveActor,
} from "@/lib/session";
import { assertChamberSubscriptionActive } from "@/lib/subscription";

export const dynamic = "force-dynamic";

const ACTIONS = ["done", "no-show", "requeue"] as const;
type Action = (typeof ACTIONS)[number];

/** Per-patient actions: done / no-show / requeue (back of the queue). */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // RBAC: daily queue work, own chamber only.
    const actor = await resolveActor(request);
    assertRole(actor, QUEUE_WORK_ROLES);
    await assertChamberSubscriptionActive(actor);
    const { id } = await context.params;
    const body = await readJson(request);
    const action = body.action as Action;
    if (!ACTIONS.includes(action)) throw new Error("সঠিক কাজটি বেছে নিন।");

    const patient = await prisma.patient.findUnique({
      where: { id },
      include: { day: true },
    });
    if (!patient) throw new Error("রোগীকে পাওয়া যায়নি।");
    await assertDoctorInChamber(actor, patient.doctorId);
    if (patient.day.endedAt) throw new Error("আজকের চেম্বার শেষ হয়ে গেছে।");
    // The response state is the chamber this patient belongs to (F1).
    const chamberId = patient.day.chamberId;

    const now = new Date();
    if (action === "done") {
      await prisma.patient.update({
        where: { id },
        data: { status: STATUS.DONE, finishedAt: now },
      });
    } else if (action === "no-show") {
      await prisma.patient.update({
        where: { id },
        data: { status: STATUS.NO_SHOW, finishedAt: now },
      });
    } else {
      // Requeue: keep the serial, move to the back of their doctor's line.
      const max = await prisma.patient.aggregate({
        where: { dayId: patient.dayId, doctorId: patient.doctorId },
        _max: { sortOrder: true },
      });
      await prisma.patient.update({
        where: { id },
        data: {
          status: STATUS.WAITING,
          calledAt: null,
          finishedAt: null,
          sortOrder: (max._max.sortOrder ?? 0) + 1,
        },
      });
    }
    return NextResponse.json(await getQueueState(chamberId));
  } catch (err) {
    return errorResponse(err);
  }
}
