import { NextResponse } from "next/server";

/** An error with an HTTP status — thrown by the auth/RBAC guards. */
export class HttpError extends Error {
  status: number;
  /** Optional machine-readable code (e.g. "SUBSCRIPTION_EXPIRED"). */
  code?: string;
  /** Subscription end date (ISO) — set on subscription-block errors. */
  subEndsAt?: string | null;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Uniform JSON error for API routes: { error: "বাংলা বার্তা" } */
export function errorResponse(err: unknown, status = 400): NextResponse {
  const message =
    err instanceof Error ? err.message : "কিছু একটা সমস্যা হয়েছে।";
  const code = err instanceof HttpError ? err.status : status;
  const body: { error: string; code?: string; subEndsAt?: string | null } = {
    error: message,
  };
  if (err instanceof HttpError) {
    if (err.code) body.code = err.code;
    if (err.subEndsAt !== undefined) body.subEndsAt = err.subEndsAt;
  }
  return NextResponse.json(body, { status: code });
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

/**
 * Optional profile text: a missing key keeps the stored value
 * (undefined), an empty string clears it (null), otherwise the
 * trimmed text is kept.
 */
export function optionalText(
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

export interface DoctorFields {
  name?: string;
  avgMinutesPerPatient?: number;
  degrees?: string | null;
  specialty?: string | null;
  experience?: string | null;
  photoUrl?: string | null;
}

/** Validate doctor profile fields from a request body. */
export function parseDoctorFields(
  body: Record<string, unknown>,
  requireCore: boolean,
): DoctorFields {
  const out: DoctorFields = {};
  if ("name" in body || requireCore) {
    const name = asString(body.name);
    if (!name || name.length > 80)
      throw new Error("ডাক্তারের নাম ঠিক করে লিখুন।");
    out.name = name;
  }
  if ("avgMinutesPerPatient" in body || requireCore) {
    const avg = asInt(body.avgMinutesPerPatient);
    if (avg === null || avg < 1 || avg > 120)
      throw new Error("প্রতি রোগীর সময় ১–১২০ মিনিটের মধ্যে হতে হবে।");
    out.avgMinutesPerPatient = avg;
  }
  if ("photoUrl" in body) {
    const raw = asString(body.photoUrl);
    if (raw === "") {
      out.photoUrl = null;
    } else if (raw.startsWith("data:image/")) {
      // Uploaded from a file: the browser shrinks it to a small square
      // data URL (see src/lib/image.ts), stored as-is.
      if (
        raw.length > 600_000 ||
        !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw)
      )
        throw new Error("ছবিটা ঠিকমতো আপলোড হয়নি — আবার চেষ্টা করুন।");
      out.photoUrl = raw;
    } else {
      if (raw.length > 500)
        throw new Error("ছবির লিংক সর্বোচ্চ 500 অক্ষরের হতে পারবে।");
      if (!/^https?:\/\/.+/i.test(raw))
        throw new Error("ছবির লিংকটি http:// বা https:// দিয়ে শুরু হতে হবে।");
      out.photoUrl = raw;
    }
  }
  const degrees = optionalText(body, "degrees", 160, "ডিগ্রি");
  if (degrees !== undefined) out.degrees = degrees;
  const specialty = optionalText(body, "specialty", 120, "বিশেষজ্ঞতা");
  if (specialty !== undefined) out.specialty = specialty;
  const experience = optionalText(body, "experience", 80, "অভিজ্ঞতা");
  if (experience !== undefined) out.experience = experience;
  return out;
}
