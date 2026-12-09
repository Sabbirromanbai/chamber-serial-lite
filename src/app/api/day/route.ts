import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_CHAMBER_ID,
  getQueueState,
  getTodayDay,
} from "@/lib/queue";
import { errorResponse, readJson } from "@/lib/api";
import {
  assertRole,
  CHAMBER_MANAGE_ROLES,
  resolveActor,
} from "@/lib/session";
import {
  actorChamberId,
  assertChamberSubscriptionActive,
} from "@/lib/subscription";

export const dynamic = "force-dynamic";

const ACTIONS = ["pause", "resume", "end", "reopen"] as const;
type Action = (typeof ACTIONS)[number];

/**
 * Day controls: pause / resume the chamber, or end / reopen the day —
 * for the ACTOR'S OWN chamber only (F1: the Day is per-chamber, so one
 * chamber pausing or ending its day never touches another chamber).
 */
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

    const chamberId = actorChamberId(actor) ?? DEFAULT_CHAMBER_ID;
    const day = await getTodayDay(chamberId);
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
    return NextResponse.json(await getQueueState(chamberId));
  } catch (err) {
    return errorResponse(err);
  }
}
