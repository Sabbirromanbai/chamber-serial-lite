import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getQueueState, getTodayDay } from "@/lib/queue";
import { errorResponse, readJson } from "@/lib/api";
import {
  assertRole,
  CHAMBER_MANAGE_ROLES,
  resolveActor,
} from "@/lib/session";
import { assertChamberSubscriptionActive } from "@/lib/subscription";

export const dynamic = "force-dynamic";

const ACTIONS = ["pause", "resume", "end", "reopen"] as const;
type Action = (typeof ACTIONS)[number];

/** Day controls: pause / resume the chamber, or end / reopen the day. */
export async function POST(request: Request) {
  try {
    // RBAC: pausing/ending the day is chamber management, not daily
    // queue work — OWNER / SUPER_ADMIN only (locked role rules).
    const actor = await resolveActor(request);
    assertRole(actor, CHAMBER_MANAGE_ROLES);
    await assertChamberSubscriptionActive(actor);
    const body = await readJson(request);
    const action = body.action as Action;
    if (!ACTIONS.includes(action)) throw new Error("সঠিক কাজটি বেছে নিন।");

    const day = await getTodayDay();
    if (action === "pause") {
      if (day.endedAt) throw new Error("আজকের চেম্বার শেষ হয়ে গেছে।");
      await prisma.day.update({
        where: { id: day.id },
        data: { isPaused: true },
      });
    } else if (action === "resume") {
      await prisma.day.update({
        where: { id: day.id },
        data: { isPaused: false },
      });
    } else if (action === "end") {
      await prisma.day.update({
        where: { id: day.id },
        data: { endedAt: new Date(), isPaused: false },
      });
    } else {
      await prisma.day.update({
        where: { id: day.id },
        data: { endedAt: null, isPaused: false },
      });
    }
    return NextResponse.json(await getQueueState());
  } catch (err) {
    return errorResponse(err);
  }
}
