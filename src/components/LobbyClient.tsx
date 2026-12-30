"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Compass,
  Plus,
  RefreshCw,
  Ticket,
  Users,
} from "lucide-react";
import type { PublicUser } from "@/lib/auth";
import {
  NON_WILD_COLORS,
  PLAYER_COLOR_META,
  PLAYER_COLORS,
  TRAIN_CARD_META,
} from "@/lib/game/data";
import type { GamePhase, PlayerColor } from "@/lib/game/types";
import { AppHeader } from "./AppHeader";
import { AuthPanel } from "./AuthPanel";

interface RoomSummary {
  code: string;
  phase: GamePhase;
  playerCount: number;
  players: { name: string; color: PlayerColor; isBot: boolean }[];
  isMember: boolean;
  updatedAt: number;
}

interface LobbyClientProps {
  initialUser: PublicUser | null;
  storageMode: "kv" | "local";
}

export function LobbyClient({ initialUser, storageMode }: LobbyClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(initialUser);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [preferredColor, setPreferredColor] = useState<PlayerColor>("blue");
  const [joinCode, setJoinCode] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function fetchRooms() {
    try {
      const res = await fetch("/api/rooms", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { rooms: RoomSummary[] };
      setRooms(data.rooms ?? []);
    } catch {
      // ignore transient errors
    }
  }

  useEffect(() => {
    fetchRooms();
    const timer = setInterval(fetchRooms, 6000);
    return () => clearInterval(timer);
  }, [user]);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  async function createNewRoom(opts: {
    quickSoloBots?: number;
    autoStart?: boolean;
    isHotseat?: boolean;
  }) {
    setError(null);
    setBusyAction(opts.autoStart ? "solo" : "create");
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredColor,
          ...opts,
        }),
      });
      const data = (await res.json()) as { code?: string; error?: string };
      if (!res.ok || !data.code) {
        setError(data.error ?? "Failed to create room.");
        return;
      }
      router.push(`/game/${data.code}`);
    } catch {
      setError("Network error while creating room.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleJoinByCode(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    setError(null);
    setBusyAction("join");
    try {
      const res = await fetch(`/api/rooms/${cleaned}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredColor }),
      });
      if (!res.ok) {
        if (res.status === 404) {
          setError(`Room "${cleaned}" not found.`);
          return;
        }
        router.push(`/game/${cleaned}`);
        return;
      }
      router.push(`/game/${cleaned}`);
    } catch {
      setError("Could not join room.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <AppHeader user={user} onSignOut={handleSignOut} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-8 sm:px-6 lg:py-10"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Broadsheet Prospectus (styled after RailGameArt.html) */}
          <section className="frontier-plaque space-y-6 rounded-xl p-6 sm:p-8 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#8a6424] bg-[#f4ebd2] px-3.5 py-1 font-display text-sm italic text-[#7a2a1e]">
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Brass &amp; Soot Master Board · 2–5 Players</span>
            </div>

            <div>
              <h1 className="font-display text-4xl leading-tight text-[#2a1d10] sm:text-5xl">
                The Iron Frontier
              </h1>
              <p className="mt-1 font-display text-xl italic text-[#7a2a1e]">
                Ticket to Ride (USA Edition) — Railways of the United States
              </p>
            </div>

            <p className="text-base leading-relaxed text-[#3f2e1c]">
              Lay iron across the hand-engraved continent of{" "}
              <strong className="text-[#2a1d10]">The Iron Frontier</strong>.
              Complete official USA Edition gameplay with all 36 stations, 100
              railways, 110 freight car cards, 30 destination tickets, Longest
              Continuous Path scoring, online rooms, and AI conductors.
            </p>

            {/* Freight & Fare Miniature Swatch Preview directly echoing RailGameArt.html */}
            <div className="frontier-inset rounded-lg p-4">
              <div className="flex items-center justify-between border-b border-[#8a6424]/40 pb-2">
                <span className="font-display text-lg text-[#2a1d10]">
                  Freight and Fare
                </span>
                <span className="font-display text-sm text-[#7a2a1e]">
                  1·1 &nbsp; 2·2 &nbsp; 3·4 &nbsp; 4·7 &nbsp; 5·10 &nbsp; 6·15
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                {NON_WILD_COLORS.map((c) => {
                  const meta = TRAIN_CARD_META[c];
                  return (
                    <div key={c} className="flex items-center gap-2 text-xs">
                      <span
                        className="h-3.5 w-6 shrink-0 rounded-[2px] border border-[#2a1d10]"
                        style={{ backgroundColor: meta.hex }}
                        aria-hidden="true"
                      />
                      <span className="font-display text-sm text-[#2a1d10]">
                        {meta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="frontier-inset rounded-lg p-3">
                <div className="font-display text-2xl text-[#7a2a1e] tabular-nums">
                  100
                </div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#59442b]">
                  Routes
                </div>
              </div>
              <div className="frontier-inset rounded-lg p-3">
                <div className="font-display text-2xl text-[#7a2a1e] tabular-nums">
                  110
                </div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#59442b]">
                  Freight Cards
                </div>
              </div>
              <div className="frontier-inset rounded-lg p-3">
                <div className="font-display text-2xl text-[#7a2a1e] tabular-nums">
                  30
                </div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#59442b]">
                  Tickets
                </div>
              </div>
            </div>

            <div className="border-t border-[#8a6424]/45 pt-4 text-xs text-[#59442b]">
              <div className="flex items-center gap-1.5 font-display text-base text-[#2a1d10]">
                <Ticket className="h-4 w-4 text-[#7a2a1e]" aria-hidden="true" />
                <span>Official USA Edition Ruleset</span>
              </div>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                <li>• 3-Locomotive face-up wipe &amp; refill</li>
                <li>• Blind Locomotive retains 2nd draw</li>
                <li>• 2–3p vs 4–5p double-route locks</li>
                <li>• Final whistle trigger at ≤ 2 cars</li>
                <li>• Exact Longest Path solver (+10 pts)</li>
                <li>• Private hands &amp; official tiebreakers</li>
              </ul>
              {storageMode === "local" && (
                <p className="mt-3 italic text-[#6d5538]">
                  Local JSON store active (attach Upstash Redis / Vercel KV env
                  vars on Vercel for multi-region persistent multiplayer).
                </p>
              )}
            </div>
          </section>

          {/* Right Auth or Depot Lobby Controls */}
          <section className="space-y-6 lg:col-span-6">
            {!user ? (
              <AuthPanel onAuthenticated={(u) => setUser(u)} />
            ) : (
              <div className="frontier-plaque space-y-5 rounded-xl p-6 sm:p-8">
                <div className="border-b border-[#8a6424]/45 pb-4">
                  <h2 className="font-display text-3xl text-[#2a1d10]">
                    Union Depot Lobby
                  </h2>
                  <p className="mt-1 text-sm text-[#59442b]">
                    Signed in as{" "}
                    <strong className="font-display text-base text-[#7a2a1e]">
                      {user.displayName}
                    </strong>
                    . Open a multiplayer line, challenge AI conductors, or board
                    a friend&apos;s room code.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border-2 border-[#7a2a1e] bg-[#7a2a1e]/12 px-3.5 py-2.5 text-sm font-medium text-[#6b1f15]"
                  >
                    {error}
                  </div>
                )}

                {/* Preferred Train Color Picker */}
                <fieldset className="space-y-2">
                  <legend className="text-xs font-bold uppercase tracking-wider text-[#59442b]">
                    Choose Your Livery Color
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {PLAYER_COLORS.map((color) => {
                      const meta = PLAYER_COLOR_META[color];
                      const active = preferredColor === color;
                      return (
                        <label
                          key={color}
                          className={`inline-flex min-h-10 items-center gap-2 rounded-lg border-[1.5px] px-3 py-1.5 text-sm font-semibold transition cursor-pointer ${
                            active
                              ? "border-[#7a2a1e] bg-[#f7eed6] text-[#2a1d10] ring-2 ring-[#7a2a1e]/50"
                              : "border-[#2a1d10]/60 bg-[#e8d6a8] text-[#59442b] hover:border-[#2a1d10]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="preferredColor"
                            value={color}
                            checked={active}
                            onChange={() => setPreferredColor(color)}
                            className="visually-hidden"
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-[#2a1d10]"
                            style={{ backgroundColor: meta.hex }}
                            aria-hidden="true"
                          />
                          <span>{meta.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Primary Actions */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => createNewRoom({ quickSoloBots: 0 })}
                    className="btn-brass inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 py-3 font-display text-base tracking-wide transition disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {busyAction === "create"
                        ? "Dispatching..."
                        : "Create Online Room"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      createNewRoom({ quickSoloBots: 2, autoStart: true })
                    }
                    className="btn-oxblood inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 py-3 font-display text-base tracking-wide transition disabled:opacity-50 cursor-pointer"
                  >
                    <Bot className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {busyAction === "solo"
                        ? "Starting..."
                        : "Quick Play vs 2 Bots"}
                    </span>
                  </button>
                </div>

                {/* Join by Room Code */}
                <form
                  onSubmit={handleJoinByCode}
                  className="flex flex-col gap-2 border-t border-[#8a6424]/45 pt-4 sm:flex-row"
                >
                  <label htmlFor="join-room-code" className="visually-hidden">
                    6-character room code
                  </label>
                  <input
                    id="join-room-code"
                    name="roomCode"
                    type="text"
                    maxLength={8}
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Enter room code (e.g. X7K4P2)"
                    className="min-h-11 flex-1 rounded-lg border-[1.5px] border-[#2a1d10] bg-[#f7eed6] px-3 py-2 font-mono text-base tracking-widest text-[#2a1d10] uppercase placeholder:text-[#7c6648]"
                  />
                  <button
                    type="submit"
                    disabled={!joinCode.trim() || busyAction !== null}
                    className="btn-parchment inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition disabled:opacity-50 cursor-pointer"
                  >
                    <span>Join Room</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>

                {/* Active Tables */}
                <div className="border-t border-[#8a6424]/45 pt-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#59442b]">
                      <Users
                        className="h-3.5 w-3.5 text-[#7a2a1e]"
                        aria-hidden="true"
                      />
                      <span>Active Tables</span>
                    </h3>
                    <button
                      type="button"
                      onClick={fetchRooms}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#59442b] hover:bg-[#2a1d10]/10 hover:text-[#2a1d10] cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {rooms.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[#8a6424] bg-[#f1e4c2]/60 px-4 py-5 text-center text-sm text-[#59442b]">
                      No departures scheduled yet. Create an online room above
                      or launch a solo match against AI conductors!
                    </p>
                  ) : (
                    <ul className="max-h-56 space-y-2 rail-scroll pr-1">
                      {rooms.map((r) => (
                        <li
                          key={r.code}
                          className="frontier-inset flex flex-wrap items-center justify-between gap-2 rounded-lg px-3.5 py-2.5"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm font-bold tracking-widest text-[#7a2a1e]">
                                {r.code}
                              </span>
                              <span className="rounded border border-[#8a6424]/50 bg-[#e8d6a8] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#2a1d10]">
                                {r.phase.replace("_", " ")}
                              </span>
                              <span className="text-xs text-[#59442b] tabular-nums">
                                {r.playerCount}/5 seated
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs text-[#59442b]">
                              {r.players.map((p, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center gap-1"
                                >
                                  <span
                                    className="h-2.5 w-2.5 rounded-full border border-[#2a1d10]"
                                    style={{
                                      backgroundColor:
                                        PLAYER_COLOR_META[p.color].hex,
                                    }}
                                    aria-hidden="true"
                                  />
                                  {p.name}
                                </span>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => router.push(`/game/${r.code}`)}
                            className="btn-brass inline-flex min-h-9 items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold cursor-pointer"
                          >
                            <span>
                              {r.isMember
                                ? "Resume"
                                : r.phase === "lobby"
                                ? "Open Lobby"
                                : "Watch"}
                            </span>
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
