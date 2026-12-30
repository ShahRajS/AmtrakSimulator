import assert from "node:assert/strict";
import test from "node:test";
import {
  CITIES,
  CITY_MAP,
  DESTINATION_TICKETS,
  ROUTES,
  TRAIN_CARD_DISTRIBUTION,
} from "../src/lib/game/data";
import {
  addBot,
  applyGameAction,
  buildTrainDeck,
  calculateLongestContinuousPath,
  createRoom,
  getClaimablePaymentOptions,
  getRouteAvailability,
  isTicketCompleted,
  joinRoom,
  replenishFaceUpCards,
  sanitizeRoomForViewer,
  startGame,
} from "../src/lib/game/engine";
import { runBotTurnsIfNeeded } from "../src/lib/game/bot";

test("Official USA Edition dataset counts and referential integrity", () => {
  assert.equal(CITIES.length, 36, "Expected 36 official USA cities");
  assert.equal(ROUTES.length, 100, "Expected 100 official USA routes");
  assert.equal(
    DESTINATION_TICKETS.length,
    30,
    "Expected 30 official destination tickets"
  );

  const totalCards = Object.values(TRAIN_CARD_DISTRIBUTION).reduce(
    (sum, n) => sum + n,
    0
  );
  assert.equal(totalCards, 110, "Expected 110 train car cards");
  assert.equal(buildTrainDeck().length, 110);

  for (const r of ROUTES) {
    assert.ok(CITY_MAP[r.from], `Missing route from city ${r.from}`);
    assert.ok(CITY_MAP[r.to], `Missing route to city ${r.to}`);
  }
  for (const t of DESTINATION_TICKETS) {
    assert.ok(CITY_MAP[t.from], `Missing ticket from city ${t.from}`);
    assert.ok(CITY_MAP[t.to], `Missing ticket to city ${t.to}`);
  }
});

test("3-Locomotive face-up wipe rule replaces all 5 cards", () => {
  const room = createRoom({ hostUserId: "u1", hostName: "Alice" });
  joinRoom(room, { userId: "u2", name: "Bob" });
  startGame(room);

  room.faceUpCards = ["locomotive", "locomotive", "locomotive", "red", "blue"];
  room.trainDeck = ["green", "yellow", "orange", "black", "pink", "white"];
  room.discardPile = [];

  replenishFaceUpCards(room);
  assert.equal(room.faceUpCards.length, 5);
  assert.equal(
    room.faceUpCards.filter((c) => c === "locomotive").length,
    0,
    "All 5 face-up cards should have been replaced"
  );
  assert.equal(room.discardPile.length, 5);
});

test("Face-up Locomotive ends turn immediately; blind Locomotive allows 2nd draw", () => {
  const room = createRoom({ hostUserId: "u1", hostName: "Alice" });
  joinRoom(room, { userId: "u2", name: "Bob" });
  startGame(room);

  // Keep initial tickets
  for (const p of room.players) {
    applyGameAction(room, p.id, {
      type: "keep_initial_tickets",
      ticketIds: p.pendingTickets.slice(0, 2).map((t) => t.id),
    });
  }
  assert.equal(room.phase, "playing");

  room.currentPlayerIndex = 0;
  const p0 = room.players[0];
  room.faceUpCards = ["locomotive", "red", "blue", "green", "yellow"];
  applyGameAction(room, p0.id, { type: "draw_face_up", index: 0 });
  assert.equal(room.currentPlayerIndex, 1, "Face-up locomotive should end turn");
  assert.equal(room.turnSubState, "idle");

  // Player 1 draws a blind locomotive -> still gets 2nd draw
  const p1 = room.players[1];
  room.trainDeck.push("red", "locomotive");
  applyGameAction(room, p1.id, { type: "draw_blind" });
  assert.equal(
    room.currentPlayerIndex,
    1,
    "Blind locomotive must still allow 2nd draw"
  );
  assert.equal(room.turnSubState, "drawing_second_card");

  // Cannot take a face-up locomotive on 2nd draw
  room.faceUpCards[0] = "locomotive";
  assert.throws(() => {
    applyGameAction(room, p1.id, { type: "draw_face_up", index: 0 });
  });

  // Taking a colored face-up card completes the turn
  room.faceUpCards[1] = "blue";
  applyGameAction(room, p1.id, { type: "draw_face_up", index: 1 });
  assert.equal(room.currentPlayerIndex, 0);
  assert.equal(room.turnSubState, "idle");
});

test("Double routes closed in 2-3p games, open to different players in 4-5p games", () => {
  const room3 = createRoom({ hostUserId: "u1", hostName: "P1" });
  joinRoom(room3, { userId: "u2", name: "P2" });
  joinRoom(room3, { userId: "u3", name: "P3" });
  startGame(room3);

  const r1 = ROUTES.find((r) => r.id === "van-sea-1")!;
  const r2 = ROUTES.find((r) => r.id === "van-sea-2")!;
  room3.claimedRoutes[r1.id] = room3.players[0].id;

  assert.equal(
    getRouteAvailability(room3, r2, room3.players[1].id).available,
    false,
    "Second double route must be closed in 3-player game"
  );

  const room4 = createRoom({ hostUserId: "u1", hostName: "P1" });
  joinRoom(room4, { userId: "u2", name: "P2" });
  joinRoom(room4, { userId: "u3", name: "P3" });
  joinRoom(room4, { userId: "u4", name: "P4" });
  startGame(room4);

  room4.claimedRoutes[r1.id] = room4.players[0].id;
  assert.equal(
    getRouteAvailability(room4, r2, room4.players[0].id).available,
    false,
    "Same player cannot claim both tracks in 4-player game"
  );
  assert.equal(
    getRouteAvailability(room4, r2, room4.players[1].id).available,
    true,
    "Different player CAN claim second track in 4-player game"
  );
});

test("Final round triggers at <=2 trains and gives every player 1 final turn", () => {
  const room = createRoom({ hostUserId: "u1", hostName: "Alice" });
  joinRoom(room, { userId: "u2", name: "Bob" });
  startGame(room);

  for (const p of room.players) {
    applyGameAction(room, p.id, {
      type: "keep_initial_tickets",
      ticketIds: p.pendingTickets.slice(0, 2).map((t) => t.id),
    });
  }

  room.currentPlayerIndex = 0;
  const alice = room.players[0];
  const bob = room.players[1];
  alice.trainsRemaining = 3;
  alice.hand = ["red", "red"];

  // Alice claims a 1-car gray route -> drops to 2 trains -> triggers final round (2 final turns: Bob, then Alice)
  applyGameAction(room, alice.id, {
    type: "claim_route",
    routeId: "van-sea-1",
    color: "red",
    locomotiveCount: 0,
  });
  assert.equal(room.finalRoundTriggeredBy, alice.id);
  assert.equal(room.finalTurnsRemaining, 2);
  assert.equal(room.phase, "playing");
  assert.equal(room.currentPlayerIndex, 1);

  // Bob takes his final turn
  room.faceUpCards = ["locomotive", "red", "blue", "green", "yellow"];
  applyGameAction(room, bob.id, { type: "draw_face_up", index: 0 });
  assert.equal(room.finalTurnsRemaining, 1);
  assert.equal(room.phase, "playing");
  assert.equal(room.currentPlayerIndex, 0);

  // Alice takes her final turn -> game finishes!
  room.faceUpCards = ["locomotive", "red", "blue", "green", "yellow"];
  applyGameAction(room, alice.id, { type: "draw_face_up", index: 0 });
  assert.equal(room.phase, "finished");
  assert.ok(room.finalScores && room.finalScores.length === 2);
});

test("Longest Continuous Path handles loops without reusing any route edge", () => {
  // Triangle loop: Omaha-KC (1), KC-STL (2), STL-CHI (2), OMA-CHI (4) -> loop total 1+2+2+4 = 9!
  // Plus tail: CHI-PIT (3) -> longest continuous trail = 12 (starting at PIT -> CHI -> OMA -> KC -> STL -> CHI)
  const claimed: Record<string, string> = {
    "oma-kc-1": "p1",
    "kc-stl-1": "p1",
    "stl-chi-1": "p1",
    "oma-chi": "p1",
    "chi-pit-1": "p1",
  };
  assert.equal(calculateLongestContinuousPath(claimed, "p1"), 12);
  assert.equal(isTicketCompleted(claimed, "p1", "omaha", "pittsburgh"), true);
  assert.equal(isTicketCompleted(claimed, "p1", "omaha", "miami"), false);
});

test("Payment options and viewer sanitization protect opponent secrets", () => {
  const sfLa = ROUTES.find((r) => r.id === "sf-la-1")!; // length 3, yellow
  const opts = getClaimablePaymentOptions(
    ["yellow", "yellow", "locomotive", "locomotive", "blue"],
    sfLa
  );
  assert.equal(opts.length, 2); // 2 yellow + 1 loco, OR 1 yellow + 2 loco

  const room = createRoom({ hostUserId: "u1", hostName: "Alice" });
  joinRoom(room, { userId: "u2", name: "Bob" });
  startGame(room);

  const viewAlice = sanitizeRoomForViewer(room, "u1");
  const aliceSeat = viewAlice.players.find((p) => p.userId === "u1")!;
  const bobSeat = viewAlice.players.find((p) => p.userId === "u2")!;
  assert.ok(aliceSeat.hand && aliceSeat.hand.length === 4);
  assert.equal(bobSeat.hand, undefined, "Opponent hand must be hidden");
  assert.equal(bobSeat.tickets, undefined, "Opponent tickets must be hidden");
});

test("AI bots can play a complete game to finish without errors", () => {
  const room = createRoom({ hostUserId: "bot-host", hostName: "BotHost" });
  room.players[0].isBot = true;
  addBot(room);
  addBot(room);
  startGame(room);

  let ticks = 0;
  while (room.phase !== "finished" && ticks < 250) {
    runBotTurnsIfNeeded(room);
    ticks++;
  }
  assert.equal(room.phase, "finished", "3-bot game should finish cleanly");
  assert.ok(room.winnerIds.length >= 1);
  assert.ok(room.finalScores && room.finalScores.length === 3);
});
