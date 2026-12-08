import { NextResponse } from "next/server";
import { getQueueState } from "@/lib/queue";
import { errorResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Full queue state. Optional ?serial=12 adds the caller's own position. */
export async function GET(request: Request) {
  try {
    const raw = new URL(request.url).searchParams.get("serial");
    const serial = raw ? Number(raw) : undefined;
    const state = await getQueueState(
      serial !== undefined && Number.isInteger(serial) ? serial : undefined,
    );
    return NextResponse.json(state);
  } catch (err) {
    return errorResponse(err, 500);
  }
}
