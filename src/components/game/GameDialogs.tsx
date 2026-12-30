"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  Route,
  Ticket,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import {
  CITY_MAP,
  PLAYER_COLOR_META,
  ROUTE_POINTS,
  TRAIN_CARD_META,
} from "@/lib/game/data";
import { isTicketCompleted } from "@/lib/game/engine";
import type {
  DestinationTicket,
  FinalPlayerScore,
  PaymentOption,
  RouteDef,
} from "@/lib/game/types";

/** Sync React open boolean with native <dialog>.showModal() */
function useNativeModal(open: boolean, onClose?: () => void) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !onClose) return;
    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  return ref;
}

/* ============================================================================
 * 1) Destination Ticket Selection Dialog
 * ========================================================================== */

interface TicketSelectionDialogProps {
  open: boolean;
  tickets: DestinationTicket[];
  minKeep: number;
  title: string;
  subtitle: string;
  claimedRoutes: Record<string, string>;
  playerId: string | null;
  submitting: boolean;
  onHoverTicket: (ticket: DestinationTicket | null) => void;
  onConfirm: (ticketIds: string[]) => void;
}

export function TicketSelectionDialog({
  open,
  tickets,
  minKeep,
  title,
  subtitle,
  claimedRoutes,
  playerId,
  submitting,
  onHoverTicket,
  onConfirm,
}: TicketSelectionDialogProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    tickets.map((t) => t.id)
  );
  const dialogRef = useNativeModal(open);

  const ticketKey = tickets.map((t) => t.id).join(",");
  useEffect(() => {
    if (open && tickets.length > 0) {
      setSelectedIds(tickets.map((t) => t.id));
    }
  }, [open, ticketKey, tickets]);

  function toggle(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ticket-select-heading"
      onCancel={(e) => {
        e.preventDefault();
      }}
      className="w-[min(94dvw,560px)]"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-start gap-3 border-b border-[#8a6424]/50 pb-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#2a1d10] bg-[#b98f43] text-[#2a1d10]">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1
              id="ticket-select-heading"
              className="font-display text-2xl text-[#2a1d10]"
            >
              {title}
            </h1>
            <p className="mt-1 text-sm text-[#59442b]">{subtitle}</p>
          </div>
        </div>

        <fieldset className="mt-5 space-y-3">
          <legend className="visually-hidden">
            Choose Destination Tickets to keep
          </legend>
          {tickets.map((ticket) => {
            const checked = selectedIds.includes(ticket.id);
            const alreadyDone =
              playerId !== null &&
              isTicketCompleted(claimedRoutes, playerId, ticket.from, ticket.to);
            return (
              <label
                key={ticket.id}
                onMouseEnter={() => onHoverTicket(ticket)}
                onMouseLeave={() => onHoverTicket(null)}
                className={`ticket-card flex items-center justify-between gap-4 rounded-lg px-4 py-3.5 transition cursor-pointer ${
                  checked
                    ? "ring-2 ring-[#7a2a1e]"
                    : "opacity-55 hover:opacity-85"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(ticket.id)}
                    className="h-5 w-5 accent-[#7a2a1e]"
                  />
                  <div>
                    <div className="font-display text-lg text-[#2a1d10]">
                      {CITY_MAP[ticket.from]?.name} →{" "}
                      {CITY_MAP[ticket.to]?.name}
                    </div>
                    <div className="text-xs font-medium text-[#59442b]">
                      {alreadyDone
                        ? "Already connected on your railway!"
                        : "Connect these two stations before the final whistle"}
                    </div>
                  </div>
                </div>
                <span className="inline-flex h-10 min-w-12 items-center justify-center rounded-md border border-[#8a6424] bg-[#2a1d10] px-2.5 font-mono text-base font-bold text-[#efe1bd] tabular-nums">
                  {ticket.points}
                </span>
              </label>
            );
          })}
        </fieldset>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#8a6424]/50 pt-4">
          <span className="text-xs font-semibold text-[#59442b]">
            Selected{" "}
            <strong className="text-[#7a2a1e]">{selectedIds.length}</strong> of{" "}
            {tickets.length} (minimum {minKeep} required)
          </span>
          <button
            type="button"
            disabled={selectedIds.length < minKeep || submitting}
            onClick={() => {
              onHoverTicket(null);
              onConfirm(selectedIds);
            }}
            className="btn-oxblood inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2 font-display text-base tracking-wide transition disabled:opacity-45 cursor-pointer"
          >
            {submitting
              ? "Confirming..."
              : `Keep ${selectedIds.length} Ticket${
                  selectedIds.length === 1 ? "" : "s"
                }`}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/* ============================================================================
 * 2) Claim Route Payment Dialog
 * ========================================================================== */

interface ClaimRouteDialogProps {
  route: RouteDef | null;
  options: PaymentOption[];
  submitting: boolean;
  onClose: () => void;
  onConfirm: (option: PaymentOption) => void;
}

export function ClaimRouteDialog({
  route,
  options,
  submitting,
  onClose,
  onConfirm,
}: ClaimRouteDialogProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const dialogRef = useNativeModal(Boolean(route), onClose);

  const sortedOptions = useMemo(() => {
    return [...options].sort((a, b) => a.locomotiveCount - b.locomotiveCount);
  }, [options]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [route]);

  if (!route) {
    return <dialog ref={dialogRef} aria-label="Claim route" />;
  }

  const chosen = sortedOptions[selectedIdx] ?? sortedOptions[0];
  const points = ROUTE_POINTS[route.length];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="claim-route-heading"
      className="w-[min(94dvw,520px)]"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-3 border-b border-[#8a6424]/50 pb-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#2a1d10] bg-[#b98f43] text-[#2a1d10]">
              <Route className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1
                id="claim-route-heading"
                className="font-display text-2xl text-[#2a1d10]"
              >
                {CITY_MAP[route.from].name} – {CITY_MAP[route.to].name}
              </h1>
              <p className="mt-1 text-sm text-[#59442b]">
                Length:{" "}
                <strong className="text-[#2a1d10]">
                  {route.length} car{route.length === 1 ? "" : "s"}
                </strong>{" "}
                · Fare Awarded:{" "}
                <strong className="text-[#7a2a1e]">
                  +{points} point{points === 1 ? "" : "s"}
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel route claim"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#59442b] hover:bg-[#2a1d10]/10 hover:text-[#2a1d10] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <fieldset className="mt-5 space-y-2.5">
          <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-[#59442b]">
            Select Freight Car Cards to Play
          </legend>
          <div className="max-h-64 space-y-2 rail-scroll pr-1">
            {sortedOptions.map((opt, idx) => {
              const isSelected = idx === selectedIdx;
              const colorMeta =
                opt.color === "locomotive"
                  ? TRAIN_CARD_META.locomotive
                  : TRAIN_CARD_META[opt.color];
              return (
                <label
                  key={`${opt.color}-${opt.locomotiveCount}`}
                  className={`flex items-center justify-between gap-3 rounded-lg border-[1.5px] px-4 py-3 transition cursor-pointer ${
                    isSelected
                      ? "border-[#7a2a1e] bg-[#f7eed6] ring-2 ring-[#7a2a1e]/40"
                      : "border-[#2a1d10]/50 bg-[#efe1bd] hover:border-[#2a1d10]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentOption"
                      checked={isSelected}
                      onChange={() => setSelectedIdx(idx)}
                      className="h-4 w-4 accent-[#7a2a1e]"
                    />
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      {opt.colorCount > 0 && (
                        <span
                          className="inline-flex items-center gap-1.5 rounded border border-[#2a1d10] px-2.5 py-0.5 text-xs font-bold"
                          style={{
                            backgroundColor: colorMeta.hex,
                            color: colorMeta.text,
                          }}
                        >
                          <span>{colorMeta.symbol}</span>
                          <span>
                            {opt.colorCount} {colorMeta.label}
                          </span>
                        </span>
                      )}
                      {opt.colorCount > 0 && opt.locomotiveCount > 0 && (
                        <span className="text-xs text-[#59442b]">+</span>
                      )}
                      {opt.locomotiveCount > 0 && (
                        <span
                          className="inline-flex items-center gap-1 rounded border border-[#2a1d10] px-2.5 py-0.5 text-xs font-bold text-[#f7eed7]"
                          style={{
                            background:
                              "linear-gradient(135deg, #8e2f25 0%, #c39a2f 50%, #35566b 100%)",
                          }}
                        >
                          <span>✦</span>
                          <span>
                            {opt.locomotiveCount} Iron Horse
                            {opt.locomotiveCount === 1 ? "" : "s"}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                  {idx === 0 && (
                    <span className="rounded border border-[#8a6424] bg-[#e8d6a8] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7a2a1e]">
                      Recommended
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#8a6424]/50 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="btn-parchment inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!chosen || submitting}
            onClick={() => chosen && onConfirm(chosen)}
            className="btn-oxblood inline-flex min-h-11 items-center rounded-lg px-5 py-2 font-display text-base tracking-wide transition disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Laying Rails..." : `Claim Route (+${points} pts)`}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/* ============================================================================
 * 3) Official Rules & Scoring Reference Dialog
 * ========================================================================== */

interface RulesDialogProps {
  open: boolean;
  onClose: () => void;
}

export function RulesDialog({ open, onClose }: RulesDialogProps) {
  const dialogRef = useNativeModal(open, onClose);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="rules-heading"
      className="w-[min(94dvw,640px)]"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-center justify-between border-b border-[#8a6424]/50 pb-4">
          <h1
            id="rules-heading"
            className="font-display text-3xl text-[#2a1d10]"
          >
            Conductor&apos;s Rulebook · USA Edition
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules reference"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#59442b] hover:bg-[#2a1d10]/10 hover:text-[#2a1d10] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-[#3f2e1c]">
          <section>
            <h2 className="font-display text-lg text-[#7a2a1e]">
              On Your Turn (Choose ONE Action)
            </h2>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-[#2a1d10]">
                  Draw Train Car Cards:
                </strong>{" "}
                Draw 2 cards (face-up or blind). Taking a face-up{" "}
                <strong>Iron Horse (Wild Locomotive)</strong> counts as both
                draws. Drawing one blind still lets you draw a 2nd card! If 3
                face-up cards are Locomotives, all 5 are wiped &amp; replaced.
              </li>
              <li>
                <strong className="text-[#2a1d10]">Claim a Route:</strong> Click
                any highlighted route and discard matching Freight Car Cards (or
                any single color for Gray tracks; Locomotives substitute for any
                color). In 2–3 player games, only one track of a double route
                may be claimed. In 4–5 player games, both tracks are open to
                different players.
              </li>
              <li>
                <strong className="text-[#2a1d10]">
                  Draw Destination Tickets:
                </strong>{" "}
                Draw 3 tickets and keep at least 1. Unkept tickets return to the
                bottom of the deck.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-lg text-[#7a2a1e]">
              Cars in a Route, and its Points
            </h2>
            <div className="mt-2 grid grid-cols-6 gap-2 text-center">
              {([1, 2, 3, 4, 5, 6] as const).map((len) => (
                <div
                  key={len}
                  className="frontier-inset rounded-lg py-2"
                >
                  <div className="text-[11px] font-semibold text-[#59442b]">
                    {len} car{len === 1 ? "" : "s"}
                  </div>
                  <div className="font-mono text-base font-bold text-[#7a2a1e] tabular-nums">
                    +{ROUTE_POINTS[len]}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-display text-lg text-[#7a2a1e]">
              Final Whistle &amp; Scoring
            </h2>
            <p className="mt-1">
              When any player drops to <strong>2, 1, or 0</strong> plastic train
              cars, every player (including that player) gets{" "}
              <strong>one final turn</strong>. Completed Destination Tickets add
              their value; incomplete tickets subtract their value. The{" "}
              <strong>Longest Continuous Path</strong> awards{" "}
              <strong>+10 bonus points</strong> (shared on ties).
            </p>
          </section>
        </div>

        <div className="mt-6 flex justify-end border-t border-[#8a6424]/50 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="btn-brass inline-flex min-h-10 items-center rounded-lg px-5 py-2 font-display text-base cursor-pointer"
          >
            All Aboard
          </button>
        </div>
      </div>
    </dialog>
  );
}

/* ============================================================================
 * 4) End-of-Game Final Scoreboard Dialog
 * ========================================================================== */

interface FinalScoreDialogProps {
  open: boolean;
  finalScores: FinalPlayerScore[] | null;
  isHost: boolean;
  submitting: boolean;
  onClose: () => void;
  onRematch: () => void;
}

export function FinalScoreDialog({
  open,
  finalScores,
  isHost,
  submitting,
  onClose,
  onRematch,
}: FinalScoreDialogProps) {
  const dialogRef = useNativeModal(open && Boolean(finalScores), onClose);

  if (!finalScores) {
    return <dialog ref={dialogRef} aria-label="Final scores" />;
  }

  const winners = finalScores.filter((s) => s.isWinner);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="final-scores-heading"
      className="w-[min(95dvw,680px)]"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-[#8a6424]/50 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#2a1d10] bg-[#b98f43] text-[#2a1d10] shadow">
              <Trophy className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <div className="font-display text-xs italic tracking-[0.18em] text-[#7a2a1e]">
                Final Whistle · Official Tally
              </div>
              <h1
                id="final-scores-heading"
                className="font-display text-3xl text-[#2a1d10]"
              >
                {winners.map((w) => w.name).join(" & ")} Win
                {winners.length === 1 ? "s" : ""}!
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Inspect board"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#59442b] hover:bg-[#2a1d10]/10 hover:text-[#2a1d10] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {finalScores.map((s, rank) => {
            const pColor = PLAYER_COLOR_META[s.color];
            return (
              <div
                key={s.playerId}
                className={`rounded-lg border-[1.5px] p-4 ${
                  s.isWinner
                    ? "border-[#7a2a1e] bg-[#f7eed6] ring-2 ring-[#b98f43]"
                    : "border-[#2a1d10]/60 bg-[#efe1bd]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-[#59442b]">
                      #{rank + 1}
                    </span>
                    <span
                      className="h-4 w-4 rounded-full border border-[#2a1d10]"
                      style={{ backgroundColor: pColor.hex }}
                      aria-hidden="true"
                    />
                    <span className="font-display text-xl text-[#2a1d10]">
                      {s.name}
                    </span>
                    {s.longestPathBonus > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#8a6424] bg-[#e8d6a8] px-2.5 py-0.5 text-[11px] font-bold text-[#7a2a1e]">
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        Longest Path ({s.longestPathLength} cars, +10)
                      </span>
                    )}
                  </div>

                  <div className="font-mono text-2xl font-extrabold text-[#7a2a1e] tabular-nums">
                    {s.totalScore} pts
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-[#59442b] tabular-nums">
                  <span>Routes: +{s.routePoints}</span>
                  <span>
                    Tickets: {s.ticketPoints >= 0 ? "+" : ""}
                    {s.ticketPoints} ({s.completedTicketsCount} completed,{" "}
                    {s.incompleteTicketsCount} failed)
                  </span>
                  <span>Longest Path: {s.longestPathLength} cars</span>
                </div>

                {s.ticketResults.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {s.ticketResults.map((tr) => (
                      <span
                        key={tr.ticket.id}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold ${
                          tr.completed
                            ? "border-[#4d6138] bg-[#4d6138]/15 text-[#2d3d1e]"
                            : "border-[#7a2a1e] bg-[#7a2a1e]/15 text-[#6b1f15]"
                        }`}
                      >
                        {tr.completed ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>
                          {CITY_MAP[tr.ticket.from].name} –{" "}
                          {CITY_MAP[tr.ticket.to].name}
                        </span>
                        <strong className="font-mono tabular-nums">
                          {tr.delta > 0 ? `+${tr.delta}` : tr.delta}
                        </strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#8a6424]/50 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="btn-parchment inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            Inspect Final Map
          </button>
          {isHost && (
            <button
              type="button"
              disabled={submitting}
              onClick={onRematch}
              className="btn-oxblood inline-flex min-h-11 items-center rounded-lg px-5 py-2 font-display text-base tracking-wide transition disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Dealing..." : "Play Rematch"}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
