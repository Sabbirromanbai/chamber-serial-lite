import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getQueueState, getSettings } from "@/lib/queue";
import { asString, errorResponse, optionalText, readJson } from "@/lib/api";
import {
  assertRole,
  CHAMBER_MANAGE_ROLES,
  resolveActor,
} from "@/lib/session";
import { assertChamberSubscriptionActive } from "@/lib/subscription";

export const dynamic = "force-dynamic";

/**
 * Save chamber-level settings: the chamber name and address.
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

    await getSettings(); // make sure the singleton row exists
    await prisma.settings.update({
      where: { id: 1 },
      data: { chamberName, chamberAddress },
    });
    return NextResponse.json(await getQueueState());
  } catch (err) {
    return errorResponse(err);
  }
}
