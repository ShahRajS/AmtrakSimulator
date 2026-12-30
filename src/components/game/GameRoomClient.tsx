"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  Play,
  Plus,
  ScrollText,
  Ticket,
  Trash2,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import type { PublicUser } from "@/lib/auth";
import {
  CITY_MAP,
  NON_WILD_COLORS,
  PLAYER_COLOR_META,
  PLAYER_COLORS,
  ROUTES,
} from "@/lib/game/data";
import {
  getClaimablePaymentOptions,
  isTicketCompleted,
} from "@/lib/game/engine";
import type {
  DestinationTicket,
  GameAction,
  PaymentOption,
  PlayerColor,
  RouteDef,
  SanitizedGameState,
  TrainColor,
} from "@/lib/game/types";
import { AppHeader } from "@/components/AppHeader";
import { AuthPanel } from "@/components/AuthPanel";
import {
  ClaimRouteDialog,
  FinalScoreDialog,
  RulesDialog,
  TicketSelectionDialog,
} from "./GameDialogs";
import { TrainCard } from "./TrainCard";
import { UsaMapBoard } from "./UsaMapBoard";

interface GameRoomClientProps {
  code: string;
  initialUser: PublicUser | null;
  initialState: SanitizedGameState | null;
}

const HAND_ORDER: TrainColor[] = [...NON_WILD_COLORS, "locomotive"];

export function GameRoomClient({
  code,
  initialUser,
  initialState,
}: GameRoomClientProps) {
  const [user, setUser] = useState<PublicUser | null>(initialUser);
  const [state, setState] = useState<SanitizedGameState | null>(initialState);
  const [hotseatSeatId, setHotseatSeatId] = useState<string | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<RouteDef | null>(null);
  const [highlightedTicket, setHighlightedTicket] =
    useState<DestinationTicket | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [finalDialogOpen, setFinalDialogOpen] = useState(false);
  const [finalDialogDismissed, setFinalDialogDismissed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [localName, setLocalName] = useState("");

  const fetchState = useCallback(async () => {
    try {
      const qs = hotseatSeatId
        ? `?playerId=${encodeURIComponent(hotseatSeatId)}`
        : "";
      const res = await fetch(`/api/rooms/${code}${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { state?: SanitizedGameState };
      if (data.state) {
        setState(data.state);
      }
    } catch {
      // ignore transient poll errors
    }
  }, [code, hotseatSeatId]);

  useEffect(() => {
    const timer = setInterval(fetchState, 2200);
    return () => clearInterval(timer);
  }, [fetchState]);

  useEffect(() => {
    if (state?.phase === "finished" && !finalDialogDismissed) {
      setFinalDialogOpen(true);
    } else if (state?.phase !== "finished") {
      setFinalDialogDismissed(false);
      setFinalDialogOpen(false);
    }
  }, [state?.phase, finalDialogDismissed]);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  async function handleCopyInvite() {
    const url = `${window.location.origin}/game/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard error
    }
  }

  async function postManage(payload: Record<string, unknown>) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/rooms/${code}/manage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        state?: SanitizedGameState;
        error?: string;
      };
      if (!res.ok || !data.state) {
        setError(data.error ?? "Could not update room.");
        return;
      }
      setState(data.state);
    } catch {
      setError("Network error while updating room.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJoinRoom() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        state?: SanitizedGameState;
        error?: string;
      };
      if (!res.ok || !data.state) {
        setError(data.error ?? "Could not join room.");
        return;
      }
      setState(data.state);
    } catch {
      setError("Network error while joining room.");
    } finally {
      setSubmitting(false);
    }
  }

  async function dispatchAction(action: GameAction) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/rooms/${code}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          playerId: state?.isHotseat ? state.viewerPlayerId : undefined,
        }),
      });
      const data = (await res.json()) as {
        state?: SanitizedGameState;
        error?: string;
      };
      if (!res.ok || !data.state) {
        setError(data.error ?? "Action rejected.");
        return;
      }
      setState(data.state);
      setSelectedRoute(null);
    } catch {
      setError("Network error while sending move.");
    } finally {
      setSubmitting(false);
    }
  }

  const viewerPlayer = useMemo(() => {
    if (!state || !state.viewerPlayerId) return null;
    return state.players.find((p) => p.id === state.viewerPlayerId) ?? null;
  }, [state]);

  const currentPlayer = useMemo(() => {
    if (!state || state.players.length === 0) return null;
    return state.players[state.currentPlayerIndex] ?? null;
  }, [state]);

  const isHost = Boolean(user && state && state.hostUserId === user.id);
  const isMyTurn = Boolean(
    state &&
      state.phase === "playing" &&
      viewerPlayer &&
      currentPlayer &&
      viewerPlayer.id === currentPlayer.id
  );
  const isMyTurnIdle = isMyTurn && state?.turnSubState === "idle";
  const isDrawingSecond =
    isMyTurn && state?.turnSubState === "drawing_second_card";

  const { claimableRouteIds, closedRouteIds } = useMemo(() => {
    const claimable = new Set<string>();
    const closed = new Set<string>();
    if (!state) return { claimableRouteIds: claimable, closedRouteIds: closed };

    const playerCount = state.players.length;
    const hand = viewerPlayer?.hand ?? [];

    for (const route of ROUTES) {
      if (state.claimedRoutes[route.id]) continue;

      let routeClosed = false;
      if (route.pairId) {
        const sibling = ROUTES.find(
          (r) => r.pairId === route.pairId && r.id !== route.id
        );
        if (sibling && state.claimedRoutes[sibling.id]) {
          const siblingOwner = state.claimedRoutes[sibling.id];
          if (playerCount <= 3 || siblingOwner === viewerPlayer?.id) {
            routeClosed = true;
            closed.add(route.id);
          }
        }
      }

      if (
        !routeClosed &&
        viewerPlayer &&
        viewerPlayer.trainsRemaining >= route.length &&
        getClaimablePaymentOptions(hand, route).length > 0
      ) {
        claimable.add(route.id);
      }
    }

    return { claimableRouteIds: claimable, closedRouteIds: closed };
  }, [state, viewerPlayer]);

  const selectedRoutePayments: PaymentOption[] = useMemo(() => {
    if (!selectedRoute || !viewerPlayer?.hand) return [];
    return getClaimablePaymentOptions(viewerPlayer.hand, selectedRoute);
  }, [selectedRoute, viewerPlayer]);

  const handCounts = useMemo(() => {
    const counts: Record<TrainColor, number> = {
      pink: 0,
      white: 0,
      blue: 0,
      yellow: 0,
      orange: 0,
      black: 0,
      red: 0,
      green: 0,
      locomotive: 0,
    };
    for (const c of viewerPlayer?.hand ?? []) {
      counts[c]++;
    }
    return counts;
  }, [viewerPlayer]);

  const hasAnyLegalSecondDraw = Boolean(
    state &&
      (state.trainDeckCount > 0 ||
        state.discardPileCount > 0 ||
        state.faceUpCards.some((c) => c !== "locomotive"))
  );

  if (!state) {
    return (
      <div className="min-h-dvh flex flex-col">
        <AppHeader user={user} onSignOut={handleSignOut} />
        <main
          id="main-content"
          className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-4 text-center"
        >
          <div className="frontier-plaque rounded-xl p-8">
            <h1 className="font-display text-3xl text-[#2a1d10]">
              Room {code} Not Found
            </h1>
            <p className="mt-2 text-sm text-[#59442b]">
              This dispatch code does not exist or has expired. Double-check the
              code or open a new line at the depot.
            </p>
            <Link
              href="/"
              className="btn-brass mt-6 inline-flex min-h-11 items-center rounded-lg px-5 py-2.5 font-display text-base"
            >
              Return to Union Depot
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-dvh flex flex-col">
        <AppHeader user={null} />
        <main
          id="main-content"
          className="mx-auto w-full max-w-lg flex-1 px-4 py-10"
        >
          <div className="mb-6 text-center">
            <span className="rounded-full border border-[#c9a352] bg-[#2a1d10] px-3.5 py-1 font-mono text-xs font-bold tracking-widest text-[#efe1bd]">
              ROOM {state.code}
            </span>
            <h1 className="mt-3 font-display text-3xl text-[#efe1bd]">
              Sign In to Board the Line
            </h1>
            <p className="mt-1 text-sm text-[#d6c398]">
              Create an account, sign in, or board as a guest to join room{" "}
              <strong className="text-[#efe1bd]">{state.code}</strong>.
            </p>
          </div>
          <AuthPanel
            compact
            onAuthenticated={(u) => {
              setUser(u);
              fetchState();
            }}
          />
        </main>
      </div>
    );
  }

  /* ==========================================================================
   * LOBBY VIEW
   * ======================================================================== */
  if (state.phase === "lobby") {
    const isSeated = Boolean(viewerPlayer);
    const canStart = isHost && state.players.length >= 2;

    return (
      <div className="min-h-dvh flex flex-col">
        <AppHeader
          user={user}
          onSignOut={handleSignOut}
          rightSlot={
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="btn-parchment inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[#7a2a1e]" aria-hidden="true" />
              <span>Rules</span>
            </button>
          }
        />

        <main
          id="main-content"
          className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6"
        >
          <div className="frontier-plaque rounded-xl p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#8a6424]/50 pb-6">
              <div>
                <div className="font-display text-sm italic tracking-[0.14em] text-[#7a2a1e]">
                  Departure Lounge · The Iron Frontier
                </div>
                <h1 className="mt-1 flex items-center gap-3 font-display text-3xl text-[#2a1d10]">
                  <span>Room</span>
                  <span className="rounded-lg border-2 border-[#2a1d10] bg-[#f7eed6] px-3 py-0.5 font-mono text-2xl tracking-widest text-[#7a2a1e]">
                    {state.code}
                  </span>
                </h1>
                <p className="mt-2 text-sm text-[#59442b]">
                  Share this room link with 1–4 friends, add AI conductors, or
                  add local pass-and-play seats.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyInvite}
                className="btn-parchment inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check
                      className="h-4 w-4 text-[#4d6138]"
                      aria-hidden="true"
                    />
                    <span>Invite Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy
                      className="h-4 w-4 text-[#7a2a1e]"
                      aria-hidden="true"
                    />
                    <span>Copy Invite Link</span>
                  </>
                )}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg border-2 border-[#7a2a1e] bg-[#7a2a1e]/12 px-4 py-3 text-sm font-medium text-[#6b1f15]"
              >
                {error}
              </div>
            )}

            {/* Seated Players */}
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#59442b]">
                  <Users
                    className="h-4 w-4 text-[#7a2a1e]"
                    aria-hidden="true"
                  />
                  <span>Seated Conductors ({state.players.length}/5)</span>
                </h2>
                {!isSeated && state.players.length < 5 && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleJoinRoom}
                    className="btn-oxblood inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-bold cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Take a Seat</span>
                  </button>
                )}
              </div>

              <ul className="space-y-3">
                {state.players.map((p, idx) => {
                  const canEditColor = isHost || p.id === viewerPlayer?.id;
                  const usedColors = new Set(
                    state.players
                      .filter((o) => o.id !== p.id)
                      .map((o) => o.color)
                  );
                  return (
                    <li
                      key={p.id}
                      className="frontier-inset flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="h-5 w-5 rounded-full border-2 border-[#2a1d10] shadow"
                          style={{
                            backgroundColor: PLAYER_COLOR_META[p.color].hex,
                          }}
                          aria-hidden="true"
                        />
                        <div>
                          <div className="flex items-center gap-2 font-display text-lg text-[#2a1d10]">
                            <span>{p.name}</span>
                            {idx === 0 && (
                              <span className="rounded border border-[#8a6424] bg-[#e8d6a8] px-1.5 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wider text-[#7a2a1e]">
                                Host
                              </span>
                            )}
                            {p.isBot && (
                              <span className="inline-flex items-center gap-1 rounded border border-[#35566b] bg-[#35566b]/15 px-1.5 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wider text-[#244e6b]">
                                <Bot className="h-3 w-3" aria-hidden="true" />
                                AI Bot
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#59442b]">
                            45 {PLAYER_COLOR_META[p.color].label} Cars
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {canEditColor && (
                          <div
                            className="flex items-center gap-1.5"
                            aria-label={`Train color for ${p.name}`}
                          >
                            {PLAYER_COLORS.map((c) => {
                              const taken = usedColors.has(c);
                              const active = p.color === c;
                              return (
                                <button
                                  key={c}
                                  type="button"
                                  disabled={taken || submitting}
                                  onClick={() =>
                                    postManage({
                                      op: "change_color",
                                      playerId: p.id,
                                      color: c as PlayerColor,
                                    })
                                  }
                                  aria-label={`Set ${p.name} color to ${c}`}
                                  className={`h-7 w-7 rounded-full border-2 transition cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed ${
                                    active
                                      ? "scale-110 border-[#2a1d10] ring-2 ring-[#b98f43]"
                                      : "border-[#2a1d10]/50 hover:border-[#2a1d10]"
                                  }`}
                                  style={{
                                    backgroundColor: PLAYER_COLOR_META[c].hex,
                                  }}
                                />
                              );
                            })}
                          </div>
                        )}

                        {isHost && idx > 0 && (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() =>
                              postManage({
                                op: "remove_player",
                                playerId: p.id,
                              })
                            }
                            aria-label={`Remove ${p.name}`}
                            className="ml-2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#59442b] hover:bg-[#7a2a1e]/15 hover:text-[#7a2a1e] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Host Lobby Controls */}
            {isHost && (
              <div className="mt-6 space-y-4 border-t border-[#8a6424]/50 pt-6">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={state.players.length >= 5 || submitting}
                    onClick={() => postManage({ op: "add_bot" })}
                    className="btn-parchment inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition disabled:opacity-45 cursor-pointer"
                  >
                    <Bot className="h-4 w-4 text-[#7a2a1e]" aria-hidden="true" />
                    <span>Add AI Conductor</span>
                  </button>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (state.players.length >= 5) return;
                      postManage({
                        op: "add_local_player",
                        name:
                          localName || `Traveler ${state.players.length + 1}`,
                      });
                      setLocalName("");
                    }}
                    className="flex min-w-[240px] flex-1 gap-2"
                  >
                    <label
                      htmlFor="local-seat-name"
                      className="visually-hidden"
                    >
                      Add local pass-and-play player name
                    </label>
                    <input
                      id="local-seat-name"
                      type="text"
                      maxLength={24}
                      value={localName}
                      onChange={(e) => setLocalName(e.target.value)}
                      placeholder="Pass-and-play seat name..."
                      className="min-h-11 flex-1 rounded-lg border-[1.5px] border-[#2a1d10] bg-[#f7eed6] px-3 py-2 text-sm text-[#2a1d10] placeholder:text-[#7c6648]"
                    />
                    <button
                      type="submit"
                      disabled={state.players.length >= 5 || submitting}
                      className="btn-parchment inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add Local Seat</span>
                    </button>
                  </form>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <p className="text-xs font-medium text-[#59442b]">
                    {state.players.length < 2
                      ? "Add at least 1 more player or AI Conductor to depart (2–5 players)."
                      : state.players.length <= 3
                      ? "2–3 player rule: Only one track of each double route may be claimed."
                      : "4–5 player rule: Both tracks of double routes are open to different players."}
                  </p>
                  <button
                    type="button"
                    disabled={!canStart || submitting}
                    onClick={() => postManage({ op: "start_game" })}
                    className="btn-oxblood inline-flex min-h-12 items-center gap-2 rounded-lg px-6 py-2.5 font-display text-lg tracking-wide transition disabled:opacity-45 cursor-pointer"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{submitting ? "Departing..." : "All Aboard · Start Game"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
      </div>
    );
  }

  /* ==========================================================================
   * ACTIVE GAME TABLE VIEW (Brass & Soot Master Board + Parchment Plaques)
   * ======================================================================== */
  const showInitialTicketsDialog = Boolean(
    state.phase === "initial_tickets" &&
      viewerPlayer &&
      !viewerPlayer.hasKeptInitialTickets &&
      (viewerPlayer.pendingTickets?.length ?? 0) > 0
  );

  const showMidGameTicketsDialog = Boolean(
    state.phase === "playing" &&
      isMyTurn &&
      state.turnSubState === "choosing_tickets" &&
      (viewerPlayer?.pendingTickets?.length ?? 0) > 0
  );

  const viewerTickets = viewerPlayer?.tickets ?? [];

  return (
    <div className="min-h-dvh flex flex-col">
      <AppHeader
        user={user}
        onSignOut={handleSignOut}
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="btn-parchment inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-bold tracking-wider text-[#7a2a1e] cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#4d6138]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{state.code}</span>
            </button>

            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="btn-parchment inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[#7a2a1e]" aria-hidden="true" />
              <span className="hidden sm:inline">Rules</span>
            </button>

            {state.phase === "finished" && (
              <button
                type="button"
                onClick={() => setFinalDialogOpen(true)}
                className="btn-oxblood inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold cursor-pointer"
              >
                <Trophy className="h-4 w-4" aria-hidden="true" />
                <span>Final Tally</span>
              </button>
            )}
          </div>
        }
      />

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[1560px] flex-1 flex-col gap-3 px-3 py-3 sm:px-5"
      >
        {/* Turn Status Banner */}
        <div
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 px-4 py-2.5 text-sm shadow-lg ${
            state.phase === "finished"
              ? "border-[#2a1d10] bg-gradient-to-r from-[#b98f43] via-[#d9c393] to-[#b98f43] text-[#2a1d10]"
              : state.finalTurnsRemaining !== null
              ? "border-[#2a1d10] bg-gradient-to-r from-[#7a2a1e] to-[#5e1d14] text-[#f7eed7]"
              : isMyTurn
              ? "border-[#2a1d10] bg-gradient-to-r from-[#efe1bd] via-[#f6ebd0] to-[#e6d3a3] text-[#2a1d10]"
              : "border-[#2a1d10] bg-[#d9c393] text-[#2a1d10]"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            {state.finalTurnsRemaining !== null && state.phase === "playing" && (
              <span className="inline-flex items-center gap-1 rounded border border-[#f1e4c2]/60 bg-[#2a1d10] px-2 py-0.5 text-xs font-extrabold uppercase tracking-wider text-[#f2c86b]">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Final Round · {state.finalTurnsRemaining} turn
                {state.finalTurnsRemaining === 1 ? "" : "s"} left
              </span>
            )}

            {state.phase === "initial_tickets" ? (
              <span>
                <strong className="font-display text-base">Setup Phase:</strong>{" "}
                Waiting for all conductors to choose at least 2 starting
                Destination Tickets.
              </span>
            ) : state.phase === "finished" ? (
              <span className="font-display text-base">
                Final Whistle! Tallies include completed &amp; incomplete
                Destination Tickets plus the +10 Longest Continuous Path bonus.
              </span>
            ) : isDrawingSecond ? (
              <span>
                <strong className="font-display text-base text-[#7a2a1e]">
                  Your Turn (2nd Draw):
                </strong>{" "}
                Take 1 more non-Locomotive Freight Card from the market or draw
                blind from the deck.
              </span>
            ) : isMyTurn ? (
              <span>
                <strong className="font-display text-base text-[#7a2a1e]">
                  Your Turn ({viewerPlayer?.name}):
                </strong>{" "}
                Draw 2 Freight Cards, click a highlighted Route on the map to
                claim it, or draw Destination Tickets.
              </span>
            ) : (
              <span>
                Awaiting dispatch from{" "}
                <strong className="font-display text-base text-[#7a2a1e]">
                  {currentPlayer?.name}
                </strong>
                ...
              </span>
            )}
          </div>

          {state.isHotseat && isHost && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold">Pass &amp; Play Seat:</span>
              {state.players
                .filter((p) => !p.isBot)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setHotseatSeatId(p.id)}
                    className={`rounded-md border border-[#2a1d10] px-2 py-1 font-semibold cursor-pointer ${
                      p.id === viewerPlayer?.id
                        ? "bg-[#7a2a1e] text-[#f7eed7]"
                        : "bg-[#f1e4c2] text-[#2a1d10] hover:bg-white"
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between rounded-xl border-2 border-[#2a1d10] bg-[#7a2a1e] px-4 py-2.5 text-sm font-medium text-[#f7eed7] shadow"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="ml-4 text-xs font-bold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scoreboard Strip (Auto-fit single row on desktop) */}
        <section
          aria-label="Players scoreboard"
          className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-2.5"
        >
          {state.players.map((p, idx) => {
            const meta = PLAYER_COLOR_META[p.color];
            const isActive =
              state.phase === "playing" && idx === state.currentPlayerIndex;
            const isViewer = p.id === viewerPlayer?.id;
            const lowTrains = p.trainsRemaining <= 2;

            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2.5 transition ${
                  isActive
                    ? "border-[#7a2a1e] bg-gradient-to-b from-[#f7eed6] to-[#ead7a8] ring-2 ring-[#b98f43] shadow-lg"
                    : "border-[#2a1d10] bg-[#e6d3a3]/95"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border-[1.5px] border-[#2a1d10]"
                      style={{ backgroundColor: meta.hex }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-display text-lg leading-tight text-[#2a1d10]">
                      {p.name}
                    </span>
                    {isViewer && (
                      <span className="rounded border border-[#8a6424] bg-[#2a1d10] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#efe1bd]">
                        You
                      </span>
                    )}
                    {p.isBot && (
                      <Bot
                        className="h-3.5 w-3.5 shrink-0 text-[#35566b]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-[11px] font-semibold text-[#59442b] tabular-nums">
                    <span
                      className={
                        lowTrains
                          ? "font-extrabold text-[#7a2a1e]"
                          : p.trainsRemaining <= 6
                          ? "font-bold text-[#a85f2a]"
                          : ""
                      }
                    >
                      {p.trainsRemaining} cars
                    </span>
                    <span>{p.handCount} cards</span>
                    <span>{p.ticketCount} tix</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-mono text-2xl font-extrabold leading-none text-[#7a2a1e] tabular-nums">
                    {p.score}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#59442b]">
                    pts
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Main Tabletop Grid: RailGameArt Master Board + Right Market Plaque */}
        <div className="grid gap-3 lg:grid-cols-12 lg:items-start">
          {/* Interactive 1800x1240 RailGameArt Master Board */}
          <div className="lg:col-span-9">
            <UsaMapBoard
              claimedRoutes={state.claimedRoutes}
              players={state.players}
              claimableRouteIds={claimableRouteIds}
              closedRouteIds={closedRouteIds}
              isMyTurnIdle={isMyTurnIdle}
              highlightedTicket={highlightedTicket}
              onSelectRoute={(route) => {
                if (isMyTurnIdle) setSelectedRoute(route);
              }}
            />
          </div>

          {/* Right Rail: Freight Market, Decks & Telegraph Log */}
          <aside className="space-y-3 lg:col-span-3">
            {/* Train Car Market Plaque */}
            <div className="frontier-plaque rounded-xl p-4">
              <div className="mb-3 flex items-baseline justify-between border-b border-[#8a6424]/45 pb-2">
                <h2 className="font-display text-xl text-[#2a1d10]">
                  Freight Market
                </h2>
                <span className="font-display text-xs italic text-[#7a2a1e]">
                  {isDrawingSecond
                    ? "Pick 2nd card"
                    : isMyTurnIdle
                    ? "Draw 2 (or 1 Wild)"
                    : "Face-up yard"}
                </span>
              </div>

              <div className="space-y-2">
                {state.faceUpCards.map((card, index) => {
                  const blockedLoco = isDrawingSecond && card === "locomotive";
                  const canDraw =
                    (isMyTurnIdle || isDrawingSecond) &&
                    !blockedLoco &&
                    !submitting;
                  return (
                    <TrainCard
                      key={`${index}-${card}`}
                      color={card}
                      compact
                      disabled={!canDraw}
                      onClick={() =>
                        dispatchAction({ type: "draw_face_up", index })
                      }
                      ariaLabel={`Draw face-up ${card} card${
                        blockedLoco
                          ? " (unavailable on second draw)"
                          : card === "locomotive"
                          ? " (uses both draws)"
                          : ""
                      }`}
                    />
                  );
                })}
              </div>

              {/* Blind Train Deck & Destination Ticket Deck */}
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#8a6424]/45 pt-3">
                <button
                  type="button"
                  disabled={
                    !(isMyTurnIdle || isDrawingSecond) ||
                    (state.trainDeckCount === 0 &&
                      state.discardPileCount === 0) ||
                    submitting
                  }
                  onClick={() => dispatchAction({ type: "draw_blind" })}
                  className="btn-brass flex min-h-14 flex-col items-center justify-center rounded-lg px-2 py-2 text-center transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="flex items-center gap-1 font-display text-sm text-[#2a1d10]">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Blind Draw</span>
                  </span>
                  <span className="mt-0.5 text-[11px] font-semibold text-[#3f2e1c] tabular-nums">
                    {state.trainDeckCount} deck · {state.discardPileCount} disc.
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    !isMyTurnIdle ||
                    state.destinationDeckCount === 0 ||
                    submitting
                  }
                  onClick={() =>
                    dispatchAction({ type: "draw_destination_tickets" })
                  }
                  className="btn-oxblood flex min-h-14 flex-col items-center justify-center rounded-lg px-2 py-2 text-center transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="flex items-center gap-1 font-display text-sm text-[#f7eed7]">
                    <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>New Tickets</span>
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium text-[#e8d6a8] tabular-nums">
                    {state.destinationDeckCount} left
                  </span>
                </button>
              </div>

              {isDrawingSecond && !hasAnyLegalSecondDraw && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => dispatchAction({ type: "end_draw_early" })}
                  className="btn-parchment mt-2 w-full rounded-lg py-2 text-xs font-bold cursor-pointer"
                >
                  End Turn (No 2nd Card Left)
                </button>
              )}
            </div>

            {/* Telegraph Dispatch Log */}
            <div className="frontier-plaque rounded-xl p-4">
              <h2 className="mb-2 flex items-center gap-1.5 border-b border-[#8a6424]/45 pb-1.5 font-display text-lg text-[#2a1d10]">
                <ScrollText
                  className="h-4 w-4 text-[#7a2a1e]"
                  aria-hidden="true"
                />
                <span>Telegraph Dispatch</span>
              </h2>
              <ul className="max-h-52 space-y-1.5 text-xs rail-scroll pr-1">
                {state.log.slice(0, 20).map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-md border border-[#8a6424]/35 bg-[#f4ebd2] px-2.5 py-1.5 text-[#3f2e1c]"
                  >
                    <strong className="font-semibold text-[#2a1d10]">
                      {entry.actorName}
                    </strong>{" "}
                    {entry.message}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>

        {/* Bottom Dock: Your Hand & Secret Destination Tickets */}
        {viewerPlayer && (
          <section
            aria-label="Your hand and destination tickets"
            className="grid gap-3 lg:grid-cols-12"
          >
            {/* Your Freight Car Hand */}
            <div className="frontier-plaque rounded-xl p-4 lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#8a6424]/45 pb-2">
                <h2 className="font-display text-xl text-[#2a1d10]">
                  Your Freight Hand ({viewerPlayer.hand?.length ?? 0} Cards)
                </h2>
                <span className="font-display text-xs italic text-[#7a2a1e]">
                  {isMyTurnIdle
                    ? `${claimableRouteIds.size} route${
                        claimableRouteIds.size === 1 ? "" : "s"
                      } claimable on the board`
                    : "Private to your seat"}
                </span>
              </div>

              {(viewerPlayer.hand?.length ?? 0) === 0 ? (
                <p className="rounded-lg border border-dashed border-[#8a6424] bg-[#f4ebd2]/60 py-5 text-center text-sm text-[#59442b]">
                  Your hand is empty — draw Freight Cards from the market!
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                  {HAND_ORDER.filter((c) => handCounts[c] > 0).map((color) => (
                    <TrainCard
                      key={color}
                      color={color}
                      count={handCounts[color]}
                      compact
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Your Secret Destination Tickets */}
            <div className="frontier-plaque rounded-xl p-4 lg:col-span-5">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#8a6424]/45 pb-2">
                <h2 className="font-display text-xl text-[#2a1d10]">
                  Destination Tickets ({viewerTickets.length})
                </h2>
                <span className="font-display text-xs italic text-[#59442b]">
                  Hover or tap to sight on map
                </span>
              </div>

              {viewerTickets.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#8a6424] bg-[#f4ebd2]/60 py-5 text-center text-sm text-[#59442b]">
                  Choose your starting Destination Tickets to begin.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {viewerTickets.map((ticket) => {
                    const completed = isTicketCompleted(
                      state.claimedRoutes,
                      viewerPlayer.id,
                      ticket.from,
                      ticket.to
                    );
                    const isActive = highlightedTicket?.id === ticket.id;
                    return (
                      <button
                        key={ticket.id}
                        type="button"
                        onMouseEnter={() => setHighlightedTicket(ticket)}
                        onMouseLeave={() =>
                          setHighlightedTicket((cur) =>
                            cur?.id === ticket.id ? null : cur
                          )
                        }
                        onClick={() =>
                          setHighlightedTicket((cur) =>
                            cur?.id === ticket.id ? null : ticket
                          )
                        }
                        className={`ticket-card flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition cursor-pointer ${
                          isActive ? "ring-2 ring-[#7a2a1e] scale-[1.01]" : ""
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-display text-base text-[#2a1d10]">
                            {CITY_MAP[ticket.from]?.name} →{" "}
                            {CITY_MAP[ticket.to]?.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold">
                            {completed ? (
                              <span className="inline-flex items-center gap-1 text-[#3d5e2f]">
                                <CheckCircle2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Connected!
                              </span>
                            ) : (
                              <span className="text-[#6f583c]">In progress</span>
                            )}
                          </div>
                        </div>
                        <span className="inline-flex h-8 min-w-9 shrink-0 items-center justify-center rounded-md border border-[#8a6424] bg-[#2a1d10] px-2 font-mono text-sm font-bold text-[#efe1bd] tabular-nums">
                          {ticket.points}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Native Modal Dialogs */}
      <TicketSelectionDialog
        open={showInitialTicketsDialog}
        tickets={viewerPlayer?.pendingTickets ?? []}
        minKeep={2}
        title="Choose Starting Destination Tickets"
        subtitle="Keep at least 2 of your 3 starting tickets (or keep all 3). Unkept tickets return to the bottom of the deck."
        claimedRoutes={state.claimedRoutes}
        playerId={viewerPlayer?.id ?? null}
        submitting={submitting}
        onHoverTicket={setHighlightedTicket}
        onConfirm={(ticketIds) =>
          dispatchAction({ type: "keep_initial_tickets", ticketIds })
        }
      />

      <TicketSelectionDialog
        open={showMidGameTicketsDialog}
        tickets={viewerPlayer?.pendingTickets ?? []}
        minKeep={1}
        title="New Destination Tickets Drawn"
        subtitle="You must keep at least 1 of these tickets. Completed tickets add points; incomplete tickets subtract points at the final whistle."
        claimedRoutes={state.claimedRoutes}
        playerId={viewerPlayer?.id ?? null}
        submitting={submitting}
        onHoverTicket={setHighlightedTicket}
        onConfirm={(ticketIds) =>
          dispatchAction({ type: "keep_destination_tickets", ticketIds })
        }
      />

      <ClaimRouteDialog
        route={selectedRoute}
        options={selectedRoutePayments}
        submitting={submitting}
        onClose={() => setSelectedRoute(null)}
        onConfirm={(opt) => {
          if (!selectedRoute) return;
          dispatchAction({
            type: "claim_route",
            routeId: selectedRoute.id,
            color: opt.color,
            locomotiveCount: opt.locomotiveCount,
          });
        }}
      />

      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <FinalScoreDialog
        open={finalDialogOpen}
        finalScores={state.finalScores}
        isHost={isHost}
        submitting={submitting}
        onClose={() => {
          setFinalDialogOpen(false);
          setFinalDialogDismissed(true);
        }}
        onRematch={() => postManage({ op: "rematch" })}
      />
    </div>
  );
}
