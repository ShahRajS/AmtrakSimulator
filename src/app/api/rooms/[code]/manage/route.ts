import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { runBotTurnsIfNeeded } from "@/lib/game/bot";
import {
  addBot,
  addLocalPlayer,
  removePlayer,
  sanitizeRoomForViewer,
  startGame,
  updatePlayerColor,
} from "@/lib/game/engine";
import type { PlayerColor } from "@/lib/game/types";
import { getRoom, saveRoom } from "@/lib/storage";

type ManagePayload =
  | { op: "add_bot" }
  | { op: "add_local_player"; name: string; color?: PlayerColor }
  | { op: "remove_player"; playerId: string }
  | { op: "change_color"; playerId: string; color: PlayerColor }
  | { op: "start_game" }
  | { op: "rematch" };

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { code } = await context.params;
  const room = await getRoom(code);
  if (!room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  try {
    const body = (await request.json()) as ManagePayload;
    const isHost = room.hostUserId === user.id;

    switch (body.op) {
      case "add_bot":
        if (!isHost) throw new Error("Only the room host can add bots.");
        addBot(room);
        break;
      case "add_local_player":
        if (!isHost) throw new Error("Only the room host can add local seats.");
        addLocalPlayer(room, body.name, body.color);
        break;
      case "remove_player":
        if (!isHost) throw new Error("Only the room host can remove players.");
        removePlayer(room, body.playerId);
        break;
      case "change_color": {
        const target = room.players.find((p) => p.id === body.playerId);
        if (!target) throw new Error("Player not found.");
        if (!isHost && target.userId !== user.id) {
          throw new Error("You can only change your own train color.");
        }
        updatePlayerColor(room, body.playerId, body.color);
        break;
      }
      case "start_game":
      case "rematch":
        if (!isHost) throw new Error("Only the room host can start the game.");
        startGame(room);
        runBotTurnsIfNeeded(room);
        break;
      default:
        throw new Error("Unknown lobby operation.");
    }

    await saveRoom(room);
    return NextResponse.json({
      state: sanitizeRoomForViewer(room, user.id),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Operation failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
