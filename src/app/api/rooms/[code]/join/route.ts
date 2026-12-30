import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { joinRoom, sanitizeRoomForViewer } from "@/lib/game/engine";
import type { PlayerColor } from "@/lib/game/types";
import { getRoom, saveRoom } from "@/lib/storage";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to join this room." },
      { status: 401 }
    );
  }

  const { code } = await context.params;
  const room = await getRoom(code);
  if (!room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      preferredColor?: PlayerColor;
    };
    joinRoom(room, {
      userId: user.id,
      name: user.displayName,
      preferredColor: body.preferredColor,
    });
    await saveRoom(room);
    return NextResponse.json({
      state: sanitizeRoomForViewer(room, user.id),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not join room.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
