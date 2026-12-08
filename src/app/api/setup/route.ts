import { NextResponse } from "next/server";
import { isBetterAuthEnabled } from "@/lib/auth-config";
import { createUserAccount } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { asString, errorResponse, HttpError, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * First-run setup: create the very first account (SUPER_ADMIN, the
 * platform owner). Works ONLY while zero user accounts exist — the
 * moment one account is created this endpoint closes itself forever.
 * Afterwards, accounts are made from the dashboard (/api/accounts).
 */

async function setupNeeded(): Promise<boolean> {
  if (!isBetterAuthEnabled()) return false;
  const count = await prisma.user.count();
  return count === 0;
}

export async function GET() {
  try {
    return NextResponse.json({
      authConfigured: isBetterAuthEnabled(),
      needed: await setupNeeded(),
    });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export async function POST(request: Request) {
  try {
    if (!isBetterAuthEnabled()) {
      throw new HttpError(
        404,
        "লগইন সিস্টেম এখনো চালু হয়নি — আগে সার্ভারে BETTER_AUTH_SECRET সেট করতে হবে।",
      );
    }
    if (!(await setupNeeded())) {
      throw new HttpError(
        403,
        "সেটআপ আগেই হয়ে গেছে — লগইন পেজ থেকে লগইন করুন।",
      );
    }
    const body = await readJson(request);
    const name = asString(body.name);
    const email = asString(body.email);
    const password =
      typeof body.password === "string" ? body.password : "";
    const created = await createUserAccount({
      name,
      email,
      password,
      role: "SUPER_ADMIN",
      chamberId: null,
      doctorId: null,
    });
    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
