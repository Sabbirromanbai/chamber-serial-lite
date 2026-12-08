import { NextResponse } from "next/server";
import { getQueueState } from "@/lib/queue";
import { errorResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Full queue state for every doctor.
 * Optional ?doctor=<id>&serial=12 adds that patient's own position.
 */
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const rawSerial = params.get("serial");
    const doctorId = params.get("doctor");
    const serial = rawSerial ? Number(rawSerial) : undefined;
    const own =
      doctorId && serial !== undefined && Number.isInteger(serial)
        ? { doctorId, serial }
        : undefined;
    const state = await getQueueState(own);
    return NextResponse.json(state);
  } catch (err) {
    return errorResponse(err, 500);
  }
}
