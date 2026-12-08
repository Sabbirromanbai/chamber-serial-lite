import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDoctors, getQueueState } from "@/lib/queue";
import { errorResponse, parseDoctorFields, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Add a new doctor to the chamber, with their own empty queue. */
export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const fields = parseDoctorFields(body, true);
    await ensureDoctors(); // first-run migration of the legacy profile
    const count = await prisma.doctor.count();
    await prisma.doctor.create({
      data: {
        name: fields.name ?? "",
        avgMinutesPerPatient: fields.avgMinutesPerPatient ?? 10,
        degrees: fields.degrees ?? null,
        specialty: fields.specialty ?? null,
        experience: fields.experience ?? null,
        photoUrl: fields.photoUrl ?? null,
        sortOrder: count,
      },
    });
    return NextResponse.json(await getQueueState(), { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
