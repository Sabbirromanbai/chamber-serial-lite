import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getQueueState, getTodayDay } from "@/lib/queue";
import { asInt, asString, errorResponse, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Publish (or update) today's delay notice — patients' estimates grow. */
export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const delayMinutes = asInt(body.delayMinutes);
    const message = asString(body.message);

    if (delayMinutes === null || delayMinutes < 5 || delayMinutes > 180)
      throw new Error("দেরির সময় ৫–১৮০ মিনিটের মধ্যে হতে হবে।");
    if (!message || message.length > 200)
      throw new Error("ঘোষণার বার্তা লিখুন (সর্বোচ্চ ২০০ অক্ষর)।");

    const day = await getTodayDay();
    await prisma.notice.upsert({
      where: { dayId: day.id },
      update: { delayMinutes, message },
      create: { dayId: day.id, delayMinutes, message },
    });
    return NextResponse.json(await getQueueState());
  } catch (err) {
    return errorResponse(err);
  }
}

/** Remove today's delay notice. */
export async function DELETE() {
  try {
    const day = await getTodayDay();
    await prisma.notice.deleteMany({ where: { dayId: day.id } });
    return NextResponse.json(await getQueueState());
  } catch (err) {
    return errorResponse(err);
  }
}
