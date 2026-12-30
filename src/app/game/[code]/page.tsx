import { getCurrentUser } from "@/lib/auth";
import { sanitizeRoomForViewer } from "@/lib/game/engine";
import { getRoom } from "@/lib/storage";
import { GameRoomClient } from "@/components/game/GameRoomClient";

export const dynamic = "force-dynamic";

export default async function GameRoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const upperCode = code.trim().toUpperCase();
  const [user, room] = await Promise.all([getCurrentUser(), getRoom(upperCode)]);
  const initialState = room
    ? sanitizeRoomForViewer(room, user?.id ?? null)
    : null;

  return (
    <GameRoomClient
      code={upperCode}
      initialUser={user}
      initialState={initialState}
    />
  );
}
