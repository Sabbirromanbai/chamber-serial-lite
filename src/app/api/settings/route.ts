import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getQueueState, getSettings } from "@/lib/queue";
import { asInt, asString, errorResponse, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Save chamber settings: doctor name, chamber name, minutes per patient. */
export async function PUT(request: Request) {
  try {
    const body = await readJson(request);
    const doctorName = asString(body.doctorName);
    const chamberName = asString(body.chamberName);
    const avg = asInt(body.avgMinutesPerPatient);

    if (!doctorName || doctorName.length > 80)
      throw new Error("ডাক্তারের নাম ঠিক করে লিখুন।");
    if (!chamberName || chamberName.length > 80)
      throw new Error("চেম্বারের নাম ঠিক করে লিখুন।");
    if (avg === null || avg < 1 || avg > 120)
      throw new Error("প্রতি রোগীর সময় ১–১২০ মিনিটের মধ্যে হতে হবে।");

    await getSettings(); // make sure the singleton row exists
    await prisma.settings.update({
      where: { id: 1 },
      data: { doctorName, chamberName, avgMinutesPerPatient: avg },
    });
    return NextResponse.json(await getQueueState());
  } catch (err) {
    return errorResponse(err);
  }
}
