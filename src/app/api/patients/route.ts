import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertDayOpen, getQueueState, getTodayDay } from "@/lib/queue";
import { asInt, asString, errorResponse, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Add a patient to today's queue; the serial number is automatic. */
export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const name = asString(body.name);
    const phone = asString(body.phone);
    const reason = asString(body.reason);
    const age = asInt(body.age);

    if (!name || name.length > 80)
      throw new Error("রোগীর নাম ঠিক করে লিখুন।");
    if (phone.length > 25) throw new Error("ফোন নম্বরটি বেশি বড়।");
    if (reason.length > 120) throw new Error("সমস্যার বর্ণনা বেশি বড়।");
    if (age !== null && (age < 0 || age > 130))
      throw new Error("বয়স ঠিক করে লিখুন।");

    const day = await getTodayDay();
    assertDayOpen(day);

    // Next serial = highest serial today + 1 (first patient gets 1).
    const max = await prisma.patient.aggregate({
      where: { dayId: day.id },
      _max: { serial: true, sortOrder: true },
    });
    const serial = (max._max.serial ?? 0) + 1;

    await prisma.patient.create({
      data: {
        dayId: day.id,
        serial,
        sortOrder: (max._max.sortOrder ?? 0) + 1,
        name,
        phone: phone || null,
        reason: reason || null,
        age,
      },
    });
    return NextResponse.json(await getQueueState(), { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
