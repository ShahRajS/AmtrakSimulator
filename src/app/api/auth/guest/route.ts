import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { setSessionCookie, toPublicUser } from "@/lib/auth";
import { saveUser } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      displayName?: string;
    };
    const suffix = crypto.randomBytes(3).toString("hex");
    const cleanName = (body.displayName ?? "").trim().slice(0, 28);
    const displayName = cleanName || `Conductor ${suffix.slice(0, 4).toUpperCase()}`;

    const user = {
      id: `gst_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`,
      username: `guest_${suffix}`,
      displayName,
      email: "",
      passwordHash: "",
      isGuest: true,
      createdAt: Date.now(),
    };

    await saveUser(user);
    const pub = toPublicUser(user);
    await setSessionCookie(pub);
    return NextResponse.json({ user: pub }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not start guest session.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
