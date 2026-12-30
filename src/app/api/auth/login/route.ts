import { NextResponse } from "next/server";
import { setSessionCookie, toPublicUser, verifyPassword } from "@/lib/auth";
import { getUserByIdentifier } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      identifier?: string;
      password?: string;
    };
    const identifier = (body.identifier ?? "").trim();
    const password = body.password ?? "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Please enter both your email/username and password." },
        { status: 400 }
      );
    }

    const account = await getUserByIdentifier(identifier);
    if (!account || account.isGuest || !verifyPassword(password, account.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email/username or password." },
        { status: 401 }
      );
    }

    const pub = toPublicUser(account);
    await setSessionCookie(pub);
    return NextResponse.json({ user: pub });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sign-in failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
