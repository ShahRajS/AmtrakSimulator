import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { runBotTurnsIfNeeded } from "@/lib/game/bot";
import { addBot, createRoom, startGame } from "@/lib/game/engine";
import type { PlayerColor } from "@/lib/game/types";
import { getRoom, listRecentRooms, saveRoom } from "@/lib/storage";

export async function GET() {
  const user = await getCurrentUser();
  const rooms = await listRecentRooms(25);
  const summaries = rooms.map((r) => ({
    code: r.code,
    phase: r.phase,
    playerCount: r.players.length,
    players: r.players.map((p) => ({
      name: p.name,
      color: p.color,
      isBot: p.isBot,
    })),
    isMember: user
      ? r.players.some((p) => !p.isBot && p.userId === user.id)
      : false,
    updatedAt: r.updatedAt,
  }));
  return NextResponse.json({ rooms: summaries });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in or start a guest session first." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      preferredColor?: PlayerColor;
      quickSoloBots?: number;
      autoStart?: boolean;
      isHotseat?: boolean;
    };

    // Ensure unique room code
    let room = createRoom({
      hostUserId: user.id,
      hostName: user.displayName,
      preferredColor: body.preferredColor,
      isHotseat: body.isHotseat,
    });
    for (let attempt = 0; attempt < 5; attempt++) {
      const existing = await getRoom(room.code);
      if (!existing) break;
      room = createRoom({
        hostUserId: user.id,
        hostName: user.displayName,
        preferredColor: body.preferredColor,
        isHotseat: body.isHotseat,
      });
    }

    const botCount = Math.max(0, Math.min(4, Number(body.quickSoloBots ?? 0)));
    for (let i = 0; i < botCount; i++) {
      addBot(room);
    }

    if (body.autoStart && room.players.length >= 2) {
      startGame(room);
      runBotTurnsIfNeeded(room);
    }

    await saveRoom(room);
    return NextResponse.json({ code: room.code }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not create room.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
