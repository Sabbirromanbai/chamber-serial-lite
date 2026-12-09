import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_CHAMBER_ID,
  getQueueState,
  getSettings,
} from "@/lib/queue";
import { asString, errorResponse, optionalText, readJson } from "@/lib/api";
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

/**
 * Save chamber-level settings: the chamber name and address — of the
 * ACTOR'S OWN chamber only (F1: settings are per-chamber now, never
 * one platform-wide row). SUPER_ADMIN and legacy/open actors run the
 * default chamber, as before.
 * Doctor profiles live on the Doctor records now (see /api/doctors).
 */
export async function PUT(request: Request) {
  try {
    // RBAC: settings are chamber management — OWNER / SUPER_ADMIN only.
    const actor = await resolveActor(request);
    assertRole(actor, CHAMBER_MANAGE_ROLES);
    await assertChamberSubscriptionActive(actor);
    const body = await readJson(request);
    const chamberName = asString(body.chamberName);
    if (!chamberName || chamberName.length > 80)
      throw new Error("চেম্বারের নাম ঠিক করে লিখুন।");
    const chamberAddress = optionalText(body, "chamberAddress", 200, "ঠিকানা");

    const chamberId = actorChamberId(actor) ?? DEFAULT_CHAMBER_ID;
    const settings = await getSettings(chamberId); // make sure the row exists
    await prisma.settings.update({
      where: { id: settings.id },
      data: { chamberName, chamberAddress },
    });
    return NextResponse.json(await getQueueState(chamberId));
  } catch (err) {
    return errorResponse(err);
  }
}
