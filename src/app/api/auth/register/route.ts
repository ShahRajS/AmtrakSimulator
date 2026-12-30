import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie, toPublicUser } from "@/lib/auth";
import { getUserByIdentifier, saveUser } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: string;
      displayName?: string;
      email?: string;
      password?: string;
    };

    const username = (body.username ?? "").trim();
    const displayName = (body.displayName ?? username).trim();
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(username)) {
      return NextResponse.json(
        {
          error:
            "Username must be 3–20 characters (letters, numbers, _ or -).",
        },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const existingUsername = await getUserByIdentifier(username);
    if (existingUsername) {
      return NextResponse.json(
        { error: "That username is already taken." },
        { status: 409 }
      );
    }
    const existingEmail = await getUserByIdentifier(email);
    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }

    const user = {
      id: `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
      username,
      displayName: displayName.slice(0, 32) || username,
      email,
      passwordHash: hashPassword(password),
      isGuest: false,
      createdAt: Date.now(),
    };

    await saveUser(user);
    const pub = toPublicUser(user);
    await setSessionCookie(pub);

    return NextResponse.json({ user: pub }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not create account.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
