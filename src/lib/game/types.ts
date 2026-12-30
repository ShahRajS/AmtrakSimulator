export type TrainColor =
  | "pink"
  | "white"
  | "blue"
  | "yellow"
  | "orange"
  | "black"
  | "red"
  | "green"
  | "locomotive";

export type NonWildTrainColor = Exclude<TrainColor, "locomotive">;

export type RouteColor = NonWildTrainColor | "gray";

export type PlayerColor = "blue" | "red" | "green" | "yellow" | "black";

export type GamePhase = "lobby" | "initial_tickets" | "playing" | "finished";

export type TurnSubState =
  | "idle"
  | "drawing_second_card"
  | "choosing_tickets";

export interface City {
  id: string;
  name: string;
  x: number;
  y: number;
  labelDx?: number;
  labelDy?: number;
  labelAnchor?: "start" | "middle" | "end";
}

export interface RouteDef {
  id: string;
  from: string;
  to: string;
  length: 1 | 2 | 3 | 4 | 5 | 6;
  color: RouteColor;
  /** Shared identifier for double-route pairs connecting the same two cities */
  pairId?: string;
  /** Visual parallel offset for double routes (-1 or 1) */
  doubleOffset?: -1 | 1;
  /** Gentle quadratic curve bend perpendicular to route axis (px) */
  curve?: number;
}

export interface DestinationTicket {
  id: string;
  from: string;
  to: string;
  points: number;
}

export interface PlayerState {
  id: string;
  userId: string;
  name: string;
  color: PlayerColor;
  isBot: boolean;
  trainsRemaining: number;
  score: number;
  hand: TrainColor[];
  tickets: DestinationTicket[];
  pendingTickets: DestinationTicket[];
  hasKeptInitialTickets: boolean;
}

export interface SanitizedPlayer {
  id: string;
  userId: string;
  name: string;
  color: PlayerColor;
  isBot: boolean;
  trainsRemaining: number;
  score: number;
  handCount: number;
  ticketCount: number;
  hasKeptInitialTickets: boolean;
  /** Populated only for the viewing player (or in hotseat / finished state) */
  hand?: TrainColor[];
  tickets?: DestinationTicket[];
  pendingTickets?: DestinationTicket[];
}

export interface GameLogEntry {
  id: string;
  timestamp: number;
  actorName: string;
  actorColor?: PlayerColor;
  message: string;
}

export interface FinalTicketResult {
  ticket: DestinationTicket;
  completed: boolean;
  delta: number;
}

export interface FinalPlayerScore {
  playerId: string;
  name: string;
  color: PlayerColor;
  routePoints: number;
  ticketPoints: number;
  longestPathLength: number;
  longestPathBonus: number;
  totalScore: number;
  completedTicketsCount: number;
  incompleteTicketsCount: number;
  ticketResults: FinalTicketResult[];
  isWinner: boolean;
}

export interface GameRoom {
  code: string;
  hostUserId: string;
  createdAt: number;
  updatedAt: number;
  phase: GamePhase;
  players: PlayerState[];
  currentPlayerIndex: number;
  turnSubState: TurnSubState;
  trainDeck: TrainColor[];
  discardPile: TrainColor[];
  faceUpCards: TrainColor[];
  destinationDeck: DestinationTicket[];
  /** routeId -> playerId */
  claimedRoutes: Record<string, string>;
  finalRoundTriggeredBy: string | null;
  finalTurnsRemaining: number | null;
  winnerIds: string[];
  finalScores: FinalPlayerScore[] | null;
  log: GameLogEntry[];
  /** Allows a single device to play all human seats (optional hotseat mode) */
  isHotseat?: boolean;
}

export interface SanitizedGameState {
  code: string;
  hostUserId: string;
  createdAt: number;
  updatedAt: number;
  phase: GamePhase;
  players: SanitizedPlayer[];
  currentPlayerIndex: number;
  turnSubState: TurnSubState;
  trainDeckCount: number;
  discardPileCount: number;
  faceUpCards: TrainColor[];
  destinationDeckCount: number;
  claimedRoutes: Record<string, string>;
  finalRoundTriggeredBy: string | null;
  finalTurnsRemaining: number | null;
  winnerIds: string[];
  finalScores: FinalPlayerScore[] | null;
  log: GameLogEntry[];
  isHotseat: boolean;
  viewerPlayerId: string | null;
}

export interface PaymentOption {
  color: NonWildTrainColor | "locomotive";
  colorCount: number;
  locomotiveCount: number;
}

export type GameAction =
  | { type: "keep_initial_tickets"; ticketIds: string[] }
  | { type: "draw_face_up"; index: number }
  | { type: "draw_blind" }
  | { type: "end_draw_early" }
  | {
      type: "claim_route";
      routeId: string;
      color: NonWildTrainColor | "locomotive";
      locomotiveCount: number;
    }
  | { type: "draw_destination_tickets" }
  | { type: "keep_destination_tickets"; ticketIds: string[] };
