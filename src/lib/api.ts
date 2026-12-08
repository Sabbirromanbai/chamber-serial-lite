import { NextResponse } from "next/server";

/** Uniform JSON error for API routes: { error: "বাংলা বার্তা" } */
export function errorResponse(err: unknown, status = 400): NextResponse {
  const message =
    err instanceof Error ? err.message : "কিছু একটা সমস্যা হয়েছে।";
  return NextResponse.json({ error: message }, { status });
}

/** Parse a JSON request body, or throw a friendly Bengali error. */
export async function readJson(
  request: Request,
): Promise<Record<string, unknown>> {
  try {
    const data: unknown = await request.json();
    if (typeof data !== "object" || data === null) throw new Error("bad body");
    return data as Record<string, unknown>;
  } catch {
    throw new Error("সঠিক তথ্য পাঠানো হয়নি।");
  }
}

export function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Integer from a JSON number/numeric string, else null. */
export function asInt(value: unknown): number | null {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : NaN;
  return Number.isInteger(n) ? n : null;
}
