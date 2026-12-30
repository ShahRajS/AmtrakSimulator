import { ROUTE_MAP, ROUTE_POINTS, ROUTES } from "./data";
import {
  applyGameAction,
  getClaimablePaymentOptions,
  getRouteAvailability,
  isTicketCompleted,
} from "./engine";
import type { GameRoom, PlayerState, RouteDef, TrainColor } from "./types";

/**
 * Finds the shortest path of routes to connect from -> to using Dijkstra's algorithm,
 * where already-owned routes cost 0 and available routes cost route.length.
 */
function findTargetRoutesForTicket(
  room: GameRoom,
  playerId: string,
  fromCity: string,
  toCity: string
): RouteDef[] {
  const adj: Record<string, { to: string; route: RouteDef; cost: number }[]> = {};

  for (const route of ROUTES) {
    const owner = room.claimedRoutes[route.id];
    let cost: number | null = null;
    if (owner === playerId) {
      cost = 0;
    } else if (getRouteAvailability(room, route, playerId).available) {
      cost = route.length;
    }
    if (cost === null) continue;

    if (!adj[route.from]) adj[route.from] = [];
    if (!adj[route.to]) adj[route.to] = [];
    adj[route.from].push({ to: route.to, route, cost });
    adj[route.to].push({ to: route.from, route, cost });
  }

  const dist: Record<string, number> = { [fromCity]: 0 };
  const prev: Record<string, { city: string; route: RouteDef } | null> = {
    [fromCity]: null,
  };
  const visited = new Set<string>();

  while (true) {
    let bestCity: string | null = null;
    let bestDist = Infinity;
    for (const [city, d] of Object.entries(dist)) {
      if (!visited.has(city) && d < bestDist) {
        bestDist = d;
        bestCity = city;
      }
    }
    if (!bestCity || bestCity === toCity) break;
    visited.add(bestCity);

    for (const edge of adj[bestCity] ?? []) {
      const nextDist = bestDist + edge.cost;
      if (nextDist < (dist[edge.to] ?? Infinity)) {
        dist[edge.to] = nextDist;
        prev[edge.to] = { city: bestCity, route: edge.route };
      }
    }
  }

  if (dist[toCity] === undefined) return [];

  const path: RouteDef[] = [];
  let cur: string | null = toCity;
  while (cur && prev[cur]) {
    const step: { city: string; route: RouteDef } = prev[cur]!;
    if (room.claimedRoutes[step.route.id] !== playerId) {
      path.push(step.route);
    }
    cur = step.city;
  }
  return path;
}

function chooseBestPayment(
  player: PlayerState,
  route: RouteDef
): { color: Exclude<TrainColor, "locomotive"> | "locomotive"; locomotiveCount: number } | null {
  const options = getClaimablePaymentOptions(player.hand, route);
  if (options.length === 0) return null;

  // Prefer options using fewest locomotives, then color with largest surplus
  const counts: Record<string, number> = {};
  for (const c of player.hand) counts[c] = (counts[c] ?? 0) + 1;

  options.sort((a, b) => {
    if (a.locomotiveCount !== b.locomotiveCount) {
      return a.locomotiveCount - b.locomotiveCount;
    }
    return (counts[b.color] ?? 0) - (counts[a.color] ?? 0);
  });

  return {
    color: options[0].color,
    locomotiveCount: options[0].locomotiveCount,
  };
}

function playSingleBotTurn(room: GameRoom, bot: PlayerState): void {
  // Handle pending destination tickets if somehow left in choosing_tickets
  if (room.turnSubState === "choosing_tickets" && bot.pendingTickets.length > 0) {
    const sorted = [...bot.pendingTickets].sort((a, b) => a.points - b.points);
    const keepIds = [sorted[0].id];
    // Also keep a second ticket if already completed or short
    for (let i = 1; i < sorted.length; i++) {
      const t = sorted[i];
      if (
        isTicketCompleted(room.claimedRoutes, bot.id, t.from, t.to) ||
        (t.points <= 9 && bot.trainsRemaining >= 20)
      ) {
        keepIds.push(t.id);
      }
    }
    applyGameAction(room, bot.id, {
      type: "keep_destination_tickets",
      ticketIds: keepIds,
    });
    return;
  }

  // Gather incomplete tickets & priority target routes
  const incompleteTickets = bot.tickets.filter(
    (t) => !isTicketCompleted(room.claimedRoutes, bot.id, t.from, t.to)
  );
  const priorityRouteIds = new Set<string>();
  const wantedColors = new Set<string>();

  for (const ticket of incompleteTickets) {
    const needed = findTargetRoutesForTicket(
      room,
      bot.id,
      ticket.from,
      ticket.to
    );
    for (const r of needed) {
      priorityRouteIds.add(r.id);
      if (r.color !== "gray") wantedColors.add(r.color);
    }
  }

  // If currently drawing a 2nd card, finish drawing
  if (room.turnSubState === "drawing_second_card") {
    const matchingIdx = room.faceUpCards.findIndex(
      (c) => c !== "locomotive" && wantedColors.has(c)
    );
    if (matchingIdx !== -1) {
      applyGameAction(room, bot.id, { type: "draw_face_up", index: matchingIdx });
      return;
    }
    if (room.trainDeck.length > 0 || room.discardPile.length > 0) {
      applyGameAction(room, bot.id, { type: "draw_blind" });
      return;
    }
    const nonLocoIdx = room.faceUpCards.findIndex((c) => c !== "locomotive");
    if (nonLocoIdx !== -1) {
      applyGameAction(room, bot.id, { type: "draw_face_up", index: nonLocoIdx });
      return;
    }
    applyGameAction(room, bot.id, { type: "end_draw_early" });
    return;
  }

  // 1) Try to claim a priority route needed for an incomplete Destination Ticket
  const claimablePriority: RouteDef[] = [];
  for (const routeId of priorityRouteIds) {
    const route = ROUTE_MAP[routeId];
    if (!route) continue;
    if (
      getRouteAvailability(room, route, bot.id).available &&
      getClaimablePaymentOptions(bot.hand, route).length > 0
    ) {
      claimablePriority.push(route);
    }
  }

  if (claimablePriority.length > 0) {
    // Claim longest priority route first
    claimablePriority.sort((a, b) => b.length - a.length);
    const chosen = claimablePriority[0];
    const payment = chooseBestPayment(bot, chosen);
    if (payment) {
      applyGameAction(room, bot.id, {
        type: "claim_route",
        routeId: chosen.id,
        color: payment.color,
        locomotiveCount: payment.locomotiveCount,
      });
      return;
    }
  }

  // 2) If all tickets are completed (or hand is large / endgame near), claim a high-value route
  if (
    incompleteTickets.length === 0 ||
    bot.hand.length >= 10 ||
    room.finalTurnsRemaining !== null
  ) {
    // If all tickets done and plenty of trains left, occasionally draw new destination tickets
    if (
      incompleteTickets.length === 0 &&
      bot.trainsRemaining >= 22 &&
      room.destinationDeck.length >= 3 &&
      room.finalTurnsRemaining === null &&
      Math.random() < 0.35
    ) {
      applyGameAction(room, bot.id, { type: "draw_destination_tickets" });
      return;
    }

    const claimableAny = ROUTES.filter(
      (r) =>
        getRouteAvailability(room, r, bot.id).available &&
        getClaimablePaymentOptions(bot.hand, r).length > 0
    );
    if (claimableAny.length > 0) {
      claimableAny.sort((a, b) => ROUTE_POINTS[b.length] - ROUTE_POINTS[a.length]);
      const best = claimableAny[0];
      // Claim immediately in final round, or if length >= 3, or if hand >= 11
      if (
        room.finalTurnsRemaining !== null ||
        best.length >= 3 ||
        bot.hand.length >= 11 ||
        incompleteTickets.length === 0
      ) {
        const payment = chooseBestPayment(bot, best);
        if (payment) {
          applyGameAction(room, bot.id, {
            type: "claim_route",
            routeId: best.id,
            color: payment.color,
            locomotiveCount: payment.locomotiveCount,
          });
          return;
        }
      }
    }
  }

  // 3) Draw Train Car Cards matching wanted colors (or locomotive / blind)
  const wantedFaceUpIdx = room.faceUpCards.findIndex(
    (c) => c !== "locomotive" && wantedColors.has(c)
  );
  if (wantedFaceUpIdx !== -1) {
    applyGameAction(room, bot.id, { type: "draw_face_up", index: wantedFaceUpIdx });
    return;
  }

  // Take a face-up locomotive occasionally if needed
  const locoIdx = room.faceUpCards.findIndex((c) => c === "locomotive");
  if (locoIdx !== -1 && Math.random() < 0.3) {
    applyGameAction(room, bot.id, { type: "draw_face_up", index: locoIdx });
    return;
  }

  // Draw blind if deck or discard has cards
  if (room.trainDeck.length > 0 || room.discardPile.length > 0) {
    applyGameAction(room, bot.id, { type: "draw_blind" });
    return;
  }

  // Fallback to any face-up card
  if (room.faceUpCards.length > 0) {
    applyGameAction(room, bot.id, { type: "draw_face_up", index: 0 });
    return;
  }

  // Last resort: claim any possible route or draw tickets
  const fallbackRoute = ROUTES.find(
    (r) =>
      getRouteAvailability(room, r, bot.id).available &&
      getClaimablePaymentOptions(bot.hand, r).length > 0
  );
  if (fallbackRoute) {
    const payment = chooseBestPayment(bot, fallbackRoute);
    if (payment) {
      applyGameAction(room, bot.id, {
        type: "claim_route",
        routeId: fallbackRoute.id,
        color: payment.color,
        locomotiveCount: payment.locomotiveCount,
      });
      return;
    }
  }

  if (room.destinationDeck.length > 0) {
    applyGameAction(room, bot.id, { type: "draw_destination_tickets" });
  }
}

/** Advances any bot initial ticket choices and consecutive AI bot turns safely. */
export function runBotTurnsIfNeeded(room: GameRoom): void {
  // 1) Resolve bots' initial destination tickets immediately
  if (room.phase === "initial_tickets") {
    for (const p of room.players) {
      if (p.isBot && !p.hasKeptInitialTickets && p.pendingTickets.length > 0) {
        const sorted = [...p.pendingTickets].sort((a, b) => a.points - b.points);
        // Keep the 2 shortest/most achievable tickets (or 3 if all <= 10 pts)
        const keep =
          sorted.every((t) => t.points <= 10)
            ? sorted.map((t) => t.id)
            : sorted.slice(0, 2).map((t) => t.id);
        applyGameAction(room, p.id, {
          type: "keep_initial_tickets",
          ticketIds: keep,
        });
      }
    }
  }

  // 2) Run bot actions while it's a bot's turn (bounded to avoid runaway loops)
  let safetySteps = 0;
  while (room.phase === "playing" && safetySteps < 24) {
    const current = room.players[room.currentPlayerIndex];
    if (!current || !current.isBot) break;
    const prevUpdated = room.updatedAt;
    const prevSub = room.turnSubState;
    const prevIdx = room.currentPlayerIndex;
    playSingleBotTurn(room, current);
    safetySteps++;
    if (
      room.updatedAt === prevUpdated &&
      room.turnSubState === prevSub &&
      room.currentPlayerIndex === prevIdx
    ) {
      break;
    }
  }
}
