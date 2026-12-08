import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { errorResponse, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * The signed-in user's OWN profile (name + profile picture).
 * Any signed-in account may update only itself — the user id comes
 * from the server session, never from the request body.
 *
 * The picture is stored on the user row: either an https URL or a
 * small data URL the browser produced by shrinking the picked file
 * (see ProfileMenu), so no external file storage is needed.
 */

const MAX_IMAGE_LENGTH = 400_000; // ~300 KB of base64 — plenty for an avatar

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "লগইন করা নেই — আগে লগইন করুন।" },
        { status: 401 },
      );
    }
    const body = await readJson(request);
    const data: { name?: string; image?: string | null } = {};

    if (typeof body.name === "string") {
      const name = body.name.trim();
      if (name.length < 2 || name.length > 80) {
        return NextResponse.json(
          { error: "নাম ঠিকমতো দিন (২–৮০ অক্ষর)।" },
          { status: 400 },
        );
      }
      data.name = name;
    }

    if ("image" in body) {
      const image = body.image;
      if (image === null) {
        data.image = null;
      } else if (
        typeof image === "string" &&
        image.length <= MAX_IMAGE_LENGTH &&
        (image.startsWith("data:image/") || image.startsWith("https://"))
      ) {
        data.image = image;
      } else {
        return NextResponse.json(
          { error: "ছবিটা বেশি বড় বা সঠিক ফরম্যাটে নেই।" },
          { status: 400 },
        );
      }
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "বদলানোর মতো কিছু পাঠানো হয়নি।" },
        { status: 400 },
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: { id: true, name: true, email: true, image: true, role: true },
    });
    return NextResponse.json({ ok: true, user: updated });
  } catch (err) {
    return errorResponse(err, 500);
  }
}
