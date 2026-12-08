import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getQueueState, getSettings } from "@/lib/queue";
import { asInt, asString, errorResponse, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Optional profile text: a missing key keeps the stored value, an empty
 * string clears it (stored as null), otherwise the trimmed text is kept.
 */
function optionalText(
  body: Record<string, unknown>,
  key: string,
  maxLength: number,
  label: string,
): string | null | undefined {
  if (!(key in body)) return undefined;
  const value = asString(body[key]);
  if (value.length > maxLength)
    throw new Error(`${label} সর্বোচ্চ ${maxLength} অক্ষরের হতে পারবে।`);
  return value === "" ? null : value;
}

/** Save chamber settings: names, minutes per patient, doctor profile. */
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

    // Doctor profile (photo URL, degrees, specialty, experience, address).
    const doctorPhotoUrl = optionalText(
      body,
      "doctorPhotoUrl",
      500,
      "ছবির লিংক",
    );
    if (
      doctorPhotoUrl !== undefined &&
      doctorPhotoUrl !== null &&
      !/^https?:\/\/.+/i.test(doctorPhotoUrl)
    )
      throw new Error("ছবির লিংকটি http:// বা https:// দিয়ে শুরু হতে হবে।");
    const doctorDegrees = optionalText(body, "doctorDegrees", 160, "ডিগ্রি");
    const doctorSpecialty = optionalText(
      body,
      "doctorSpecialty",
      120,
      "বিশেষজ্ঞতা",
    );
    const doctorExperience = optionalText(
      body,
      "doctorExperience",
      80,
      "অভিজ্ঞতা",
    );
    const chamberAddress = optionalText(body, "chamberAddress", 200, "ঠিকানা");

    await getSettings(); // make sure the singleton row exists
    await prisma.settings.update({
      where: { id: 1 },
      data: {
        doctorName,
        chamberName,
        avgMinutesPerPatient: avg,
        doctorPhotoUrl,
        doctorDegrees,
        doctorSpecialty,
        doctorExperience,
        chamberAddress,
      },
    });
    return NextResponse.json(await getQueueState());
  } catch (err) {
    return errorResponse(err);
  }
}
