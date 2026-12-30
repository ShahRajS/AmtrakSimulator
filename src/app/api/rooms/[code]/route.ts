import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeRoomForViewer } from "@/lib/game/engine";
import { getRoom } from "@/lib/storage";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = await getRoom(code);
  if (!room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  const user = await getCurrentUser();
  const url = new URL(request.url);
  const explicitPlayerId = url.searchParams.get("playerId");

  const state = sanitizeRoomForViewer(
    room,
    user?.id ?? null,
    explicitPlayerId
  );
  return NextResponse.json({ state });
}
