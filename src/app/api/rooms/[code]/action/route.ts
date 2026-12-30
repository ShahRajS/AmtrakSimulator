import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { runBotTurnsIfNeeded } from "@/lib/game/bot";
import {
  applyGameAction,
  resolveViewerPlayerId,
  sanitizeRoomForViewer,
} from "@/lib/game/engine";
import type { GameAction } from "@/lib/game/types";
import { getRoom, saveRoom } from "@/lib/storage";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { code } = await context.params;
  const room = await getRoom(code);
  if (!room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  try {
    const body = (await request.json()) as {
      action: GameAction;
      playerId?: string;
    };

    const actingPlayerId = resolveViewerPlayerId(room, user.id, body.playerId);
    if (!actingPlayerId) {
      return NextResponse.json(
        { error: "You are not seated in this game." },
        { status: 403 }
      );
    }

    applyGameAction(room, actingPlayerId, body.action);
    runBotTurnsIfNeeded(room);

    await saveRoom(room);
    return NextResponse.json({
      state: sanitizeRoomForViewer(room, user.id, body.playerId),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid action.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
