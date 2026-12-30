import { getCurrentUser } from "@/lib/auth";
import { getStorageMode } from "@/lib/storage";
import { LobbyClient } from "@/components/LobbyClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const storageMode = getStorageMode();
  return <LobbyClient initialUser={user} storageMode={storageMode} />;
}
