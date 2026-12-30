import {
  CITY_MAP,
  DESTINATION_TICKETS,
  FACE_UP_COUNT,
  INITIAL_HAND_SIZE,
  LONGEST_PATH_BONUS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  NON_WILD_COLORS,
  PLAYER_COLORS,
  ROUTE_MAP,
  ROUTE_POINTS,
  ROUTES,
  STARTING_TRAINS,
  TRAIN_CARD_DISTRIBUTION,
  TRAIN_CARD_META,
} from "./data";
import type {
  DestinationTicket,
  FinalPlayerScore,
  GameAction,
  GameRoom,
  NonWildTrainColor,
  PaymentOption,
  PlayerColor,
  PlayerState,
  RouteDef,
  SanitizedGameState,
  TrainColor,
} from "./types";

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildTrainDeck(): TrainColor[] {
  const deck: TrainColor[] = [];
  (Object.keys(TRAIN_CARD_DISTRIBUTION) as TrainColor[]).forEach((color) => {
    const qty = TRAIN_CARD_DISTRIBUTION[color];
    for (let i = 0; i < qty; i++) {
      deck.push(color);
    }
  });
  return shuffle(deck);
}

function makeLogId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function pushLog(
  room: GameRoom,
  actorName: string,
  message: string,
  actorColor?: PlayerColor
): void {
  room.log.unshift({
    id: makeLogId(),
    timestamp: Date.now(),
    actorName,
    actorColor,
    message,
  });
  if (room.log.length > 80) {
    room.log.length = 80;
  }
}

export function pickAvailableColor(
  players: PlayerState[],
  preferred?: PlayerColor
): PlayerColor {
  const used = new Set(players.map((p) => p.color));
  if (preferred && !used.has(preferred)) return preferred;
  const free = PLAYER_COLORS.find((c) => !used.has(c));
  if (!free) throw new Error("Room is full.");
  return free;
}

export function createRoom(params: {
  code?: string;
  hostUserId: string;
  hostName: string;
  preferredColor?: PlayerColor;
  isHotseat?: boolean;
}): GameRoom {
  const now = Date.now();
  const hostColor = params.preferredColor ?? "blue";
  const room: GameRoom = {
    code: params.code ?? generateRoomCode(),
    hostUserId: params.hostUserId,
    createdAt: now,
    updatedAt: now,
    phase: "lobby",
    players: [
      {
        id: `p-${Math.random().toString(36).slice(2, 9)}`,
        userId: params.hostUserId,
        name: params.hostName,
        color: hostColor,
        isBot: false,
        trainsRemaining: STARTING_TRAINS,
        score: 0,
        hand: [],
        tickets: [],
        pendingTickets: [],
        hasKeptInitialTickets: false,
      },
    ],
    currentPlayerIndex: 0,
    turnSubState: "idle",
    trainDeck: [],
    discardPile: [],
    faceUpCards: [],
    destinationDeck: [],
    claimedRoutes: {},
    finalRoundTriggeredBy: null,
    finalTurnsRemaining: null,
    winnerIds: [],
    finalScores: null,
    log: [],
    isHotseat: Boolean(params.isHotseat),
  };
  pushLog(room, params.hostName, "created the room", hostColor);
  return room;
}

export function joinRoom(
  room: GameRoom,
  params: {
    userId: string;
    name: string;
    preferredColor?: PlayerColor;
  }
): PlayerState {
  const existing = room.players.find(
    (p) => !p.isBot && p.userId === params.userId
  );
  if (existing) {
    return existing;
  }
  if (room.phase !== "lobby") {
    throw new Error("This game has already started.");
  }
  if (room.players.length >= MAX_PLAYERS) {
    throw new Error("Room already has the maximum of 5 players.");
  }
  const color = pickAvailableColor(room.players, params.preferredColor);
  const player: PlayerState = {
    id: `p-${Math.random().toString(36).slice(2, 9)}`,
    userId: params.userId,
    name: params.name,
    color,
    isBot: false,
    trainsRemaining: STARTING_TRAINS,
    score: 0,
    hand: [],
    tickets: [],
    pendingTickets: [],
    hasKeptInitialTickets: false,
  };
  room.players.push(player);
  room.updatedAt = Date.now();
  pushLog(room, player.name, "joined the table", player.color);
  return player;
}

const BOT_NAMES = [
  "Conductor Clara",
  "Engineer Miles",
  "Baroness Ada",
  "Dispatcher Otto",
  "Switchman Cora",
];

export function addBot(room: GameRoom): PlayerState {
  if (room.phase !== "lobby") {
    throw new Error("Cannot add bots after the game starts.");
  }
  if (room.players.length >= MAX_PLAYERS) {
    throw new Error("Room is already full (5 players max).");
  }
  const color = pickAvailableColor(room.players);
  const existingNames = new Set(room.players.map((p) => p.name));
  const botName =
    BOT_NAMES.find((n) => !existingNames.has(n)) ??
    `Rail Bot ${room.players.length + 1}`;
  const bot: PlayerState = {
    id: `bot-${Math.random().toString(36).slice(2, 9)}`,
    userId: `bot-user-${Math.random().toString(36).slice(2, 9)}`,
    name: botName,
    color,
    isBot: true,
    trainsRemaining: STARTING_TRAINS,
    score: 0,
    hand: [],
    tickets: [],
    pendingTickets: [],
    hasKeptInitialTickets: false,
  };
  room.players.push(bot);
  room.updatedAt = Date.now();
  pushLog(room, bot.name, "joined as an AI opponent", bot.color);
  return bot;
}

export function addLocalPlayer(
  room: GameRoom,
  name: string,
  preferredColor?: PlayerColor
): PlayerState {
  if (room.phase !== "lobby") {
    throw new Error("Cannot add players after the game starts.");
  }
  if (room.players.length >= MAX_PLAYERS) {
    throw new Error("Room is already full (5 players max).");
  }
  const cleanName = name.trim() || `Traveler ${room.players.length + 1}`;
  const color = pickAvailableColor(room.players, preferredColor);
  const player: PlayerState = {
    id: `local-${Math.random().toString(36).slice(2, 9)}`,
    userId: room.hostUserId,
    name: cleanName,
    color,
    isBot: false,
    trainsRemaining: STARTING_TRAINS,
    score: 0,
    hand: [],
    tickets: [],
    pendingTickets: [],
    hasKeptInitialTickets: false,
  };
  room.isHotseat = true;
  room.players.push(player);
  room.updatedAt = Date.now();
  pushLog(room, player.name, "joined for local pass-and-play", player.color);
  return player;
}

export function updatePlayerColor(
  room: GameRoom,
  playerId: string,
  color: PlayerColor
): void {
  if (room.phase !== "lobby") {
    throw new Error("Cannot change color after the game starts.");
  }
  const player = room.players.find((p) => p.id === playerId);
  if (!player) throw new Error("Player not found.");
  if (room.players.some((p) => p.id !== playerId && p.color === color)) {
    throw new Error("That train color is already taken.");
  }
  player.color = color;
  room.updatedAt = Date.now();
}

export function removePlayer(room: GameRoom, playerId: string): void {
  if (room.phase !== "lobby") {
    throw new Error("Cannot remove players after the game starts.");
  }
  if (room.players.length <= 1) {
    throw new Error("Cannot remove the last player.");
  }
  const idx = room.players.findIndex((p) => p.id === playerId);
  if (idx === -1) throw new Error("Player not found.");
  if (idx === 0) throw new Error("Cannot remove the room host.");
  const [removed] = room.players.splice(idx, 1);
  room.updatedAt = Date.now();
  pushLog(room, removed.name, "left the table", removed.color);
}

/** Pulls one card from trainDeck, reshuffling discardPile if trainDeck is empty. */
function pullTrainCard(room: GameRoom): TrainColor | null {
  if (room.trainDeck.length === 0 && room.discardPile.length > 0) {
    room.trainDeck = shuffle(room.discardPile);
    room.discardPile = [];
    pushLog(room, "Dealer", "reshuffled the discard pile into a fresh draw deck");
  }
  if (room.trainDeck.length === 0) return null;
  return room.trainDeck.pop()!;
}

/** Ensures 5 face-up cards (when available) and enforces the official 3-Locomotive rule. */
export function replenishFaceUpCards(room: GameRoom): void {
  while (room.faceUpCards.length < FACE_UP_COUNT) {
    const card = pullTrainCard(room);
    if (!card) break;
    room.faceUpCards.push(card);
  }

  let safety = 0;
  while (safety < 12) {
    const locoCount = room.faceUpCards.filter((c) => c === "locomotive").length;
    if (locoCount < 3) break;

    // Prevent an infinite loop if fewer than 3 non-locomotives remain in the entire pool
    const totalNonLocoAvailable =
      room.trainDeck.filter((c) => c !== "locomotive").length +
      room.discardPile.filter((c) => c !== "locomotive").length +
      room.faceUpCards.filter((c) => c !== "locomotive").length;

    if (totalNonLocoAvailable < 3) {
      break;
    }

    room.discardPile.push(...room.faceUpCards);
    room.faceUpCards = [];
    for (let i = 0; i < FACE_UP_COUNT; i++) {
      const card = pullTrainCard(room);
      if (!card) break;
      room.faceUpCards.push(card);
    }
    pushLog(
      room,
      "Dealer",
      "3 Locomotives appeared face-up — wiped and replaced all 5 market cards!"
    );
    safety++;
  }
}

export function startGame(room: GameRoom): void {
  if (room.phase !== "lobby" && room.phase !== "finished") {
    throw new Error("Game is already in progress.");
  }
  if (room.players.length < MIN_PLAYERS) {
    throw new Error("At least 2 players are required to start.");
  }

  room.trainDeck = buildTrainDeck();
  room.discardPile = [];
  room.faceUpCards = [];
  room.destinationDeck = shuffle([...DESTINATION_TICKETS]);
  room.claimedRoutes = {};
  room.finalRoundTriggeredBy = null;
  room.finalTurnsRemaining = null;
  room.winnerIds = [];
  room.finalScores = null;
  room.currentPlayerIndex = Math.floor(Math.random() * room.players.length);
  room.turnSubState = "idle";
  room.phase = "initial_tickets";

  for (const player of room.players) {
    player.trainsRemaining = STARTING_TRAINS;
    player.score = 0;
    player.hand = [];
    player.tickets = [];
    player.pendingTickets = [];
    player.hasKeptInitialTickets = false;

    for (let i = 0; i < INITIAL_HAND_SIZE; i++) {
      const card = pullTrainCard(room);
      if (card) player.hand.push(card);
    }
    for (let i = 0; i < 3; i++) {
      const ticket = room.destinationDeck.shift();
      if (ticket) player.pendingTickets.push(ticket);
    }
  }

  replenishFaceUpCards(room);
  room.updatedAt = Date.now();
  pushLog(
    room,
    "Station Master",
    `Game started with ${room.players.length} players! Choose at least 2 starting Destination Tickets.`
  );
}

/** Checks whether a route is open for claiming by playerId (ignoring cards). */
export function getRouteAvailability(
  room: GameRoom,
  route: RouteDef,
  playerId: string
): { available: boolean; reason?: string } {
  if (room.claimedRoutes[route.id]) {
    return { available: false, reason: "Route is already claimed." };
  }
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { available: false, reason: "Player not found." };

  if (player.trainsRemaining < route.length) {
    return {
      available: false,
      reason: `Need ${route.length} train cars (${player.trainsRemaining} left).`,
    };
  }

  if (route.pairId) {
    const sibling = ROUTES.find(
      (r) => r.pairId === route.pairId && r.id !== route.id
    );
    if (sibling && room.claimedRoutes[sibling.id]) {
      const siblingOwner = room.claimedRoutes[sibling.id];
      if (room.players.length <= 3) {
        return {
          available: false,
          reason:
            "Double routes allow only one track in 2–3 player games.",
        };
      }
      if (siblingOwner === playerId) {
        return {
          available: false,
          reason:
            "The same player cannot claim both tracks of a double route.",
        };
      }
    }
  }

  return { available: true };
}

/** Returns all legal (color, locomotiveCount) card combinations from a hand for a route. */
export function getClaimablePaymentOptions(
  hand: TrainColor[],
  route: RouteDef
): PaymentOption[] {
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
  for (const c of hand) counts[c]++;
  const wilds = counts.locomotive;
  const len = route.length;
  const options: PaymentOption[] = [];

  const candidateColors: NonWildTrainColor[] =
    route.color === "gray" ? NON_WILD_COLORS : [route.color];

  for (const color of candidateColors) {
    const have = counts[color];
    const maxColorCards = Math.min(have, len);
    const minColorCards = Math.max(1, len - wilds);
    for (let colorCount = maxColorCards; colorCount >= minColorCards; colorCount--) {
      const locoCount = len - colorCount;
      if (locoCount <= wilds) {
        options.push({
          color,
          colorCount,
          locomotiveCount: locoCount,
        });
      }
    }
  }

  // All-locomotives option (always legal if player holds >= route.length locomotives)
  if (wilds >= len) {
    options.push({
      color: "locomotive",
      colorCount: 0,
      locomotiveCount: len,
    });
  }

  return options;
}

export function canPlayerClaimRoute(
  room: GameRoom,
  routeId: string,
  playerId: string
): boolean {
  const route = ROUTE_MAP[routeId];
  if (!route) return false;
  const availability = getRouteAvailability(room, route, playerId);
  if (!availability.available) return false;
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return false;
  return getClaimablePaymentOptions(player.hand, route).length > 0;
}

/** BFS graph connectivity check for a player's claimed routes */
export function isTicketCompleted(
  claimedRoutes: Record<string, string>,
  playerId: string,
  fromCityId: string,
  toCityId: string
): boolean {
  if (fromCityId === toCityId) return true;
  const adj: Record<string, string[]> = {};
  for (const [routeId, ownerId] of Object.entries(claimedRoutes)) {
    if (ownerId !== playerId) continue;
    const r = ROUTE_MAP[routeId];
    if (!r) continue;
    if (!adj[r.from]) adj[r.from] = [];
    if (!adj[r.to]) adj[r.to] = [];
    adj[r.from].push(r.to);
    adj[r.to].push(r.from);
  }

  if (!adj[fromCityId]) return false;
  const visited = new Set<string>([fromCityId]);
  const queue: string[] = [fromCityId];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of adj[cur] ?? []) {
      if (next === toCityId) return true;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

/**
 * Exact Longest Continuous Path calculation (Ticket to Ride official rules):
 * Loops are allowed and paths may revisit cities, but no single route/train car
 * may be traversed twice (maximum-weight simple edge trail).
 */
export function calculateLongestContinuousPath(
  claimedRoutes: Record<string, string>,
  playerId: string
): number {
  const playerRoutes: RouteDef[] = [];
  for (const [routeId, ownerId] of Object.entries(claimedRoutes)) {
    if (ownerId === playerId) {
      const r = ROUTE_MAP[routeId];
      if (r) playerRoutes.push(r);
    }
  }
  if (playerRoutes.length === 0) return 0;

  const adj: Record<string, { edgeIdx: number; to: string; weight: number }[]> = {};
  for (let i = 0; i < playerRoutes.length; i++) {
    const r = playerRoutes[i];
    if (!adj[r.from]) adj[r.from] = [];
    if (!adj[r.to]) adj[r.to] = [];
    adj[r.from].push({ edgeIdx: i, to: r.to, weight: r.length });
    adj[r.to].push({ edgeIdx: i, to: r.from, weight: r.length });
  }

  const usedEdges = new Uint8Array(playerRoutes.length);
  let best = 0;

  function dfs(city: string, currentLen: number) {
    if (currentLen > best) best = currentLen;
    const edges = adj[city];
    if (!edges) return;
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      if (!usedEdges[e.edgeIdx]) {
        usedEdges[e.edgeIdx] = 1;
        dfs(e.to, currentLen + e.weight);
        usedEdges[e.edgeIdx] = 0;
      }
    }
  }

  for (const city of Object.keys(adj)) {
    dfs(city, 0);
  }

  return best;
}

function finalizeGame(room: GameRoom): void {
  room.phase = "finished";
  room.turnSubState = "idle";

  const pathLengths: Record<string, number> = {};
  let maxPath = 0;
  for (const p of room.players) {
    const len = calculateLongestContinuousPath(room.claimedRoutes, p.id);
    pathLengths[p.id] = len;
    if (len > maxPath) maxPath = len;
  }

  const scores: FinalPlayerScore[] = room.players.map((p) => {
    const routePoints = p.score;
    let ticketPoints = 0;
    let completedTicketsCount = 0;
    let incompleteTicketsCount = 0;

    const ticketResults = p.tickets.map((ticket) => {
      const completed = isTicketCompleted(
        room.claimedRoutes,
        p.id,
        ticket.from,
        ticket.to
      );
      const delta = completed ? ticket.points : -ticket.points;
      ticketPoints += delta;
      if (completed) completedTicketsCount++;
      else incompleteTicketsCount++;
      return { ticket, completed, delta };
    });

    const longestPathLength = pathLengths[p.id];
    const longestPathBonus =
      maxPath > 0 && longestPathLength === maxPath ? LONGEST_PATH_BONUS : 0;
    const totalScore = routePoints + ticketPoints + longestPathBonus;

    // Update live player score to include final breakdown
    p.score = totalScore;

    return {
      playerId: p.id,
      name: p.name,
      color: p.color,
      routePoints,
      ticketPoints,
      longestPathLength,
      longestPathBonus,
      totalScore,
      completedTicketsCount,
      incompleteTicketsCount,
      ticketResults,
      isWinner: false,
    };
  });

  // Sort by official tiebreakers:
  // 1) Highest totalScore
  // 2) Most completed Destination Tickets
  // 3) Holds Longest Continuous Path bonus
  scores.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.completedTicketsCount !== a.completedTicketsCount) {
      return b.completedTicketsCount - a.completedTicketsCount;
    }
    return b.longestPathBonus - a.longestPathBonus;
  });

  const top = scores[0];
  const winners = scores.filter(
    (s) =>
      s.totalScore === top.totalScore &&
      s.completedTicketsCount === top.completedTicketsCount &&
      s.longestPathBonus === top.longestPathBonus
  );
  const winnerIdSet = new Set(winners.map((w) => w.playerId));
  for (const s of scores) {
    s.isWinner = winnerIdSet.has(s.playerId);
  }

  room.winnerIds = winners.map((w) => w.playerId);
  room.finalScores = scores;

  const winnerNames = winners.map((w) => w.name).join(" & ");
  pushLog(
    room,
    "Station Master",
    `Final Whistle! ${winnerNames} won with ${top.totalScore} points!`
  );
}

function advanceTurn(room: GameRoom): void {
  const actingPlayer = room.players[room.currentPlayerIndex];

  // If endgame was already triggered before this turn, decrement remaining final turns
  if (room.finalTurnsRemaining !== null) {
    room.finalTurnsRemaining -= 1;
    if (room.finalTurnsRemaining <= 0) {
      finalizeGame(room);
      return;
    }
  } else if (actingPlayer.trainsRemaining <= 2) {
    // Trigger final round: every player (including the triggering player) gets 1 final turn!
    room.finalRoundTriggeredBy = actingPlayer.id;
    room.finalTurnsRemaining = room.players.length;
    pushLog(
      room,
      actingPlayer.name,
      `dropped to ${actingPlayer.trainsRemaining} train cars — FINAL ROUND triggered! Every player gets one last turn.`,
      actingPlayer.color
    );
  }

  room.turnSubState = "idle";
  room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.players.length;
}

export function hasAnyLegalSecondDraw(room: GameRoom): boolean {
  if (room.trainDeck.length > 0 || room.discardPile.length > 0) return true;
  return room.faceUpCards.some((c) => c !== "locomotive");
}

export function applyGameAction(
  room: GameRoom,
  playerId: string,
  action: GameAction
): void {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) throw new Error("Player not found in this room.");

  // Phase 1: Initial Destination Ticket Selection (simultaneous for all players)
  if (room.phase === "initial_tickets") {
    if (action.type !== "keep_initial_tickets") {
      throw new Error("All players must choose starting Destination Tickets first.");
    }
    if (player.hasKeptInitialTickets) {
      throw new Error("You have already selected your starting tickets.");
    }
    const uniqueIds = Array.from(new Set(action.ticketIds));
    if (uniqueIds.length < 2) {
      throw new Error("You must keep at least 2 starting Destination Tickets.");
    }
    const pendingMap = new Map(player.pendingTickets.map((t) => [t.id, t]));
    for (const id of uniqueIds) {
      if (!pendingMap.has(id)) {
        throw new Error("Invalid ticket selection.");
      }
    }

    const kept: DestinationTicket[] = [];
    const returned: DestinationTicket[] = [];
    for (const ticket of player.pendingTickets) {
      if (uniqueIds.includes(ticket.id)) kept.push(ticket);
      else returned.push(ticket);
    }

    player.tickets.push(...kept);
    player.pendingTickets = [];
    player.hasKeptInitialTickets = true;
    // Unkept tickets go to the bottom of the Destination Ticket deck
    room.destinationDeck.push(...returned);

    pushLog(
      room,
      player.name,
      `kept ${kept.length} starting Destination Ticket${kept.length === 1 ? "" : "s"}`,
      player.color
    );

    if (room.players.every((p) => p.hasKeptInitialTickets)) {
      room.phase = "playing";
      const first = room.players[room.currentPlayerIndex];
      pushLog(
        room,
        "Station Master",
        `All aboard! ${first.name} takes the first turn.`,
        first.color
      );
    }
    room.updatedAt = Date.now();
    return;
  }

  if (room.phase !== "playing") {
    throw new Error("The game is not currently active.");
  }

  const currentPlayer = room.players[room.currentPlayerIndex];
  if (currentPlayer.id !== playerId) {
    throw new Error(`It is currently ${currentPlayer.name}'s turn.`);
  }

  switch (action.type) {
    case "draw_face_up": {
      if (
        room.turnSubState !== "idle" &&
        room.turnSubState !== "drawing_second_card"
      ) {
        throw new Error("Finish your current action before drawing train cards.");
      }
      if (action.index < 0 || action.index >= room.faceUpCards.length) {
        throw new Error("Invalid face-up card slot.");
      }
      const chosen = room.faceUpCards[action.index];
      if (
        room.turnSubState === "drawing_second_card" &&
        chosen === "locomotive"
      ) {
        throw new Error(
          "You cannot draw a face-up Locomotive as your second card."
        );
      }

      // Take the card and immediately refill the market slot
      room.faceUpCards.splice(action.index, 1);
      player.hand.push(chosen);
      const replacement = pullTrainCard(room);
      if (replacement) {
        room.faceUpCards.splice(action.index, 0, replacement);
      }
      replenishFaceUpCards(room);

      const meta = TRAIN_CARD_META[chosen];

      if (chosen === "locomotive") {
        pushLog(
          room,
          player.name,
          "drew a face-up Locomotive (counts as both draws)",
          player.color
        );
        advanceTurn(room);
      } else if (room.turnSubState === "idle") {
        pushLog(
          room,
          player.name,
          `drew a face-up ${meta.label} (${meta.carName}) card`,
          player.color
        );
        if (!hasAnyLegalSecondDraw(room)) {
          advanceTurn(room);
        } else {
          room.turnSubState = "drawing_second_card";
        }
      } else {
        pushLog(
          room,
          player.name,
          `drew a face-up ${meta.label} (${meta.carName}) card`,
          player.color
        );
        advanceTurn(room);
      }
      room.updatedAt = Date.now();
      return;
    }

    case "draw_blind": {
      if (
        room.turnSubState !== "idle" &&
        room.turnSubState !== "drawing_second_card"
      ) {
        throw new Error("Finish your current action before drawing train cards.");
      }
      const card = pullTrainCard(room);
      if (!card) {
        throw new Error("The train card draw pile is empty.");
      }
      player.hand.push(card);

      if (room.turnSubState === "idle") {
        pushLog(
          room,
          player.name,
          "drew a mystery card from the train deck",
          player.color
        );
        if (!hasAnyLegalSecondDraw(room)) {
          advanceTurn(room);
        } else {
          room.turnSubState = "drawing_second_card";
        }
      } else {
        pushLog(
          room,
          player.name,
          "drew a second mystery card from the train deck",
          player.color
        );
        advanceTurn(room);
      }
      room.updatedAt = Date.now();
      return;
    }

    case "end_draw_early": {
      if (room.turnSubState !== "drawing_second_card") {
        throw new Error("You are not in the middle of drawing cards.");
      }
      if (hasAnyLegalSecondDraw(room)) {
        throw new Error("You must draw a second train card.");
      }
      pushLog(
        room,
        player.name,
        "ended draw turn (no second non-locomotive card available)",
        player.color
      );
      advanceTurn(room);
      room.updatedAt = Date.now();
      return;
    }

    case "claim_route": {
      if (room.turnSubState !== "idle") {
        throw new Error("Finish your current action before claiming a route.");
      }
      const route = ROUTE_MAP[action.routeId];
      if (!route) throw new Error("Unknown route.");

      const availability = getRouteAvailability(room, route, player.id);
      if (!availability.available) {
        throw new Error(availability.reason ?? "Route is unavailable.");
      }

      const validOptions = getClaimablePaymentOptions(player.hand, route);
      const chosenOpt = validOptions.find(
        (opt) =>
          opt.color === action.color &&
          opt.locomotiveCount === action.locomotiveCount
      );
      if (!chosenOpt) {
        throw new Error("You do not have the required Train Car Cards for that payment.");
      }

      // Remove played cards from hand and discard them
      let colorToRemove = chosenOpt.colorCount;
      let locoToRemove = chosenOpt.locomotiveCount;
      const remainingHand: TrainColor[] = [];
      for (const card of player.hand) {
        if (
          colorToRemove > 0 &&
          chosenOpt.color !== "locomotive" &&
          card === chosenOpt.color
        ) {
          room.discardPile.push(card);
          colorToRemove--;
        } else if (locoToRemove > 0 && card === "locomotive") {
          room.discardPile.push(card);
          locoToRemove--;
        } else {
          remainingHand.push(card);
        }
      }
      player.hand = remainingHand;

      // Claim route, deduct plastic train cars, award points
      room.claimedRoutes[route.id] = player.id;
      player.trainsRemaining -= route.length;
      const points = ROUTE_POINTS[route.length];
      player.score += points;

      // Replenish face-up cards if deck was previously depleted and discard now has cards
      if (room.faceUpCards.length < FACE_UP_COUNT) {
        replenishFaceUpCards(room);
      }

      const fromName = CITY_MAP[route.from]?.name ?? route.from;
      const toName = CITY_MAP[route.to]?.name ?? route.to;
      pushLog(
        room,
        player.name,
        `claimed ${fromName} – ${toName} (${route.length} cars, +${points} pts)`,
        player.color
      );

      advanceTurn(room);
      room.updatedAt = Date.now();
      return;
    }

    case "draw_destination_tickets": {
      if (room.turnSubState !== "idle") {
        throw new Error("Finish your current action before drawing Destination Tickets.");
      }
      if (room.destinationDeck.length === 0) {
        throw new Error("No Destination Tickets remain in the deck.");
      }
      const drawnCount = Math.min(3, room.destinationDeck.length);
      player.pendingTickets = room.destinationDeck.splice(0, drawnCount);
      room.turnSubState = "choosing_tickets";
      room.updatedAt = Date.now();
      return;
    }

    case "keep_destination_tickets": {
      if (room.turnSubState !== "choosing_tickets") {
        throw new Error("You are not currently choosing Destination Tickets.");
      }
      const uniqueIds = Array.from(new Set(action.ticketIds));
      if (uniqueIds.length < 1) {
        throw new Error("You must keep at least 1 Destination Ticket.");
      }
      const pendingMap = new Map(player.pendingTickets.map((t) => [t.id, t]));
      for (const id of uniqueIds) {
        if (!pendingMap.has(id)) {
          throw new Error("Invalid Destination Ticket selection.");
        }
      }

      const kept: DestinationTicket[] = [];
      const returned: DestinationTicket[] = [];
      for (const ticket of player.pendingTickets) {
        if (uniqueIds.includes(ticket.id)) kept.push(ticket);
        else returned.push(ticket);
      }
      player.tickets.push(...kept);
      player.pendingTickets = [];
      room.destinationDeck.push(...returned);

      pushLog(
        room,
        player.name,
        `drew Destination Tickets and kept ${kept.length}`,
        player.color
      );

      advanceTurn(room);
      room.updatedAt = Date.now();
      return;
    }

    default:
      throw new Error("Unsupported game action.");
  }
}

/** Resolves which seat the viewer controls (supports online multi-user AND local hotseat) */
export function resolveViewerPlayerId(
  room: GameRoom,
  viewerUserId: string | null,
  explicitPlayerId?: string | null
): string | null {
  if (!viewerUserId) return null;

  if (room.isHotseat && room.hostUserId === viewerUserId) {
    if (explicitPlayerId) {
      const explicit = room.players.find(
        (p) => p.id === explicitPlayerId && !p.isBot
      );
      if (explicit) return explicit.id;
    }
    if (room.phase === "initial_tickets") {
      const nextUndecided = room.players.find(
        (p) => !p.isBot && !p.hasKeptInitialTickets
      );
      if (nextUndecided) return nextUndecided.id;
    }
    const active = room.players[room.currentPlayerIndex];
    if (active && !active.isBot) return active.id;
    const firstHuman = room.players.find((p) => !p.isBot);
    return firstHuman?.id ?? null;
  }

  const seated = room.players.find(
    (p) => !p.isBot && p.userId === viewerUserId
  );
  return seated?.id ?? null;
}

/** Strips hidden cards & secret destination tickets of opponents before sending to client */
export function sanitizeRoomForViewer(
  room: GameRoom,
  viewerUserId: string | null,
  explicitPlayerId?: string | null
): SanitizedGameState {
  const viewerPlayerId = resolveViewerPlayerId(
    room,
    viewerUserId,
    explicitPlayerId
  );
  const revealAllTickets = room.phase === "finished";

  return {
    code: room.code,
    hostUserId: room.hostUserId,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    phase: room.phase,
    players: room.players.map((p) => {
      const isViewer = p.id === viewerPlayerId;
      return {
        id: p.id,
        userId: p.userId,
        name: p.name,
        color: p.color,
        isBot: p.isBot,
        trainsRemaining: p.trainsRemaining,
        score: p.score,
        handCount: p.hand.length,
        ticketCount: p.tickets.length,
        hasKeptInitialTickets: p.hasKeptInitialTickets,
        hand: isViewer ? [...p.hand] : undefined,
        tickets: isViewer || revealAllTickets ? [...p.tickets] : undefined,
        pendingTickets: isViewer ? [...p.pendingTickets] : undefined,
      };
    }),
    currentPlayerIndex: room.currentPlayerIndex,
    turnSubState: room.turnSubState,
    trainDeckCount: room.trainDeck.length,
    discardPileCount: room.discardPile.length,
    faceUpCards: [...room.faceUpCards],
    destinationDeckCount: room.destinationDeck.length,
    claimedRoutes: { ...room.claimedRoutes },
    finalRoundTriggeredBy: room.finalRoundTriggeredBy,
    finalTurnsRemaining: room.finalTurnsRemaining,
    winnerIds: [...room.winnerIds],
    finalScores: room.finalScores,
    log: room.log.slice(0, 40),
    isHotseat: Boolean(room.isHotseat),
    viewerPlayerId,
  };
}
