import { promises as fs } from "node:fs";
import path from "node:path";
import type { GameRoom } from "./game/types";

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  email: string;
  passwordHash: string;
  isGuest: boolean;
  createdAt: number;
}

interface LocalStoreData {
  users: Record<string, UserAccount>;
  rooms: Record<string, GameRoom>;
}

const KV_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const KV_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const USE_KV = Boolean(KV_URL && KV_TOKEN);

const DATA_FILE = process.env.VERCEL
  ? "/tmp/ttr-online-store.json"
  : path.join(process.cwd(), ".data", "store.json");

// Global singleton cache for hot-reload / single-process speed
const globalStore = globalThis as unknown as {
  __ttrStoreCache?: LocalStoreData;
  __ttrWriteLock?: Promise<void>;
};

async function kvCommand<T = unknown>(command: (string | number)[]): Promise<T> {
  const res = await fetch(KV_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`KV request failed (${res.status})`);
  }
  const json = (await res.json()) as { result: T; error?: string };
  if (json.error) {
    throw new Error(`KV error: ${json.error}`);
  }
  return json.result;
}

async function readLocalStore(): Promise<LocalStoreData> {
  if (globalStore.__ttrStoreCache) {
    return globalStore.__ttrStoreCache;
  }
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalStoreData;
    const data: LocalStoreData = {
      users: parsed.users ?? {},
      rooms: parsed.rooms ?? {},
    };
    globalStore.__ttrStoreCache = data;
    return data;
  } catch {
    const empty: LocalStoreData = { users: {}, rooms: {} };
    globalStore.__ttrStoreCache = empty;
    return empty;
  }
}

async function writeLocalStore(data: LocalStoreData): Promise<void> {
  globalStore.__ttrStoreCache = data;
  const doWrite = async () => {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
  };
  const prev = globalStore.__ttrWriteLock ?? Promise.resolve();
  globalStore.__ttrWriteLock = prev.then(doWrite, doWrite);
  await globalStore.__ttrWriteLock;
}

// --- User Accounts ---

export async function getUserById(id: string): Promise<UserAccount | null> {
  if (USE_KV) {
    const raw = await kvCommand<string | null>(["GET", `ttr:user:${id}`]);
    return raw ? (JSON.parse(raw) as UserAccount) : null;
  }
  const store = await readLocalStore();
  return store.users[id] ?? null;
}

export async function getUserByIdentifier(
  identifier: string
): Promise<UserAccount | null> {
  const norm = identifier.trim().toLowerCase();
  if (!norm) return null;

  if (USE_KV) {
    const userId =
      (await kvCommand<string | null>(["GET", `ttr:user:email:${norm}`])) ??
      (await kvCommand<string | null>(["GET", `ttr:user:username:${norm}`]));
    if (!userId) return null;
    return getUserById(userId);
  }

  const store = await readLocalStore();
  for (const u of Object.values(store.users)) {
    if (
      u.email.toLowerCase() === norm ||
      u.username.toLowerCase() === norm
    ) {
      return u;
    }
  }
  return null;
}

export async function saveUser(user: UserAccount): Promise<void> {
  if (USE_KV) {
    await kvCommand(["SET", `ttr:user:${user.id}`, JSON.stringify(user)]);
    await kvCommand([
      "SET",
      `ttr:user:username:${user.username.toLowerCase()}`,
      user.id,
    ]);
    if (user.email) {
      await kvCommand([
        "SET",
        `ttr:user:email:${user.email.toLowerCase()}`,
        user.id,
      ]);
    }
    return;
  }
  const store = await readLocalStore();
  store.users[user.id] = user;
  await writeLocalStore(store);
}

// --- Game Rooms ---

export async function getRoom(code: string): Promise<GameRoom | null> {
  const norm = code.trim().toUpperCase();
  if (!norm) return null;

  if (USE_KV) {
    const raw = await kvCommand<string | null>(["GET", `ttr:room:${norm}`]);
    return raw ? (JSON.parse(raw) as GameRoom) : null;
  }
  const store = await readLocalStore();
  return store.rooms[norm] ?? null;
}

export async function saveRoom(room: GameRoom): Promise<void> {
  const norm = room.code.toUpperCase();
  if (USE_KV) {
    // 7-day TTL on rooms in KV
    await kvCommand([
      "SET",
      `ttr:room:${norm}`,
      JSON.stringify(room),
      "EX",
      60 * 60 * 24 * 7,
    ]);
    await kvCommand(["ZADD", "ttr:rooms:recent", room.updatedAt, norm]);
    return;
  }
  const store = await readLocalStore();
  store.rooms[norm] = room;
  await writeLocalStore(store);
}

export async function listRecentRooms(limit = 20): Promise<GameRoom[]> {
  if (USE_KV) {
    const codes = await kvCommand<string[]>([
      "ZREVRANGE",
      "ttr:rooms:recent",
      0,
      limit - 1,
    ]);
    if (!codes || codes.length === 0) return [];
    const rooms = await Promise.all(codes.map((c) => getRoom(c)));
    return rooms.filter((r): r is GameRoom => r !== null);
  }
  const store = await readLocalStore();
  return Object.values(store.rooms)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, limit);
}

export function getStorageMode(): "kv" | "local" {
  return USE_KV ? "kv" : "local";
}
