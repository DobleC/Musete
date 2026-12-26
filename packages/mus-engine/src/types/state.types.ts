import type { Card, CardId, PlayerHand } from "./cards.types.js";
import type { RoomRulesConfig, TargetScore } from "./config.types.js";
import type { RngState256 } from "../core/prng-256.js";

export const SEATS = [0, 1, 2, 3] as const;
export type SeatIndex = (typeof SEATS)[number];

export type TeamId = "TEAM_A" | "TEAM_B";
export type SeatMap<T> = Readonly<Record<SeatIndex, T>>;
export type TeamMap<T> = Readonly<Record<TeamId, T>>;

export type MatchPhase =
  | "LOBBY"
  | "SPEAK_MUS"
  | "DISCARD"
  | "LANCE_GRANDE"
  | "LANCE_CHICA"
  | "LANCE_PARES"
  | "LANCE_JUEGO"
  | "LANCE_PUNTO"
  | "HAND_SHOWDOWN"
  | "ORDAGO_SHOWDOWN"
  | "GAME_FINISHED"
  | "MATCH_FINISHED";

export type LanceId = "GRANDE" | "CHICA" | "PARES" | "JUEGO" | "PUNTO";

export type BettingStatus =
  | "NO_BET"
  | "AWAITING_DEFENSE"
  | "AWAITING_ORDAGO_DEFENSE"
  | "RESOLVED_IN_PASS"
  | "RESOLVED_QUIERO"
  | "RESOLVED_DEJADA"
  | "RESOLVED_ORDAGO_QUIERO";

export interface LanceBettingState {
  readonly lance: LanceId;
  readonly eligibleSeats: readonly SeatIndex[];
  readonly activeSeat: SeatIndex;
  readonly status: BettingStatus;
  readonly attackingTeam: TeamId | null;
  readonly defendingResponses: Partial<Readonly<Record<SeatIndex, "NO_QUIERO">>>;
  readonly previousCommittedBet: number;
  readonly currentOffer: number | "ORDAGO" | null;
  readonly committedBet: number;
  readonly dejadaWinnerTeam: TeamId | null;
  readonly dejadaPointsAwarded: number;
}

export interface CompletedLanceRecord {
  readonly lance: LanceId;
  readonly resolution: "UNCONTESTED" | "PASS" | "QUIERO" | "DEJADA" | "SKIPPED";
  readonly committedBet: number;
  readonly dejadaWinnerTeam: TeamId | null;
  readonly dejadaPointsAwarded: number;
  readonly dejadaWasOrdago?: boolean | undefined;
}

export interface SettlementStep {
  readonly lance: LanceId;
  readonly winningTeam: TeamId | null;
  readonly winningSeat: SeatIndex | null;
  readonly pointsAwarded: number;
  readonly reason: string;
  readonly gameClosedHere: boolean;
}

export interface HandShowdownSummary {
  readonly kind: "NORMAL_SETTLEMENT" | "ORDAGO_RESOLVED" | "DEJADA_GAME_WIN";
  readonly steps: readonly SettlementStep[];
  readonly revealedHands: SeatMap<PlayerHand> | null;
  readonly ordagoLance: LanceId | null;
  readonly gameWinnerTeam: TeamId | null;
  readonly preShowdownScores?: TeamMap<number> | undefined;
}

export interface HandState {
  readonly handNumber: number;
  readonly manoSeat: SeatIndex;
  readonly musCorridoActive: boolean;
  readonly signalsProhibited: boolean;
  readonly discardRoundCount: number;
  readonly peretePrioritySeats?: readonly SeatIndex[] | undefined;
  readonly pereteForcedMus?: boolean | undefined;
  readonly drawPile: readonly Card[];
  readonly previousDiscards: readonly Card[];
  readonly hands: SeatMap<PlayerHand>;
  readonly musResponses: SeatMap<"MUS" | "CORTAR_MUS" | null>;
  readonly pendingDiscards: SeatMap<readonly CardId[] | null>;
  readonly paresDeclarations: SeatMap<boolean> | null;
  readonly juegoDeclarations: SeatMap<boolean> | null;
  readonly activeSeat: SeatIndex | null;
  readonly currentBetting: LanceBettingState | null;
  readonly completedLances: Partial<Readonly<Record<LanceId, CompletedLanceRecord>>>;
  readonly showdown: HandShowdownSummary | null;
}

export type SignalCode =
  | "DOS_REYES"
  | "TRES_REYES"
  | "DOS_ASES"
  | "TRES_ASES"
  | "DUPLES"
  | "MEDIAS"
  | "TREINTA_Y_UNA"
  | "TREINTA_PUNTO"
  | "CIEGO";

export interface ActiveSignalState {
  readonly fromSeat: SeatIndex;
  readonly signal: SignalCode;
  readonly interceptedBySeat: SeatIndex | null;
}

export interface MatchState {
  readonly config: RoomRulesConfig;
  readonly phase: MatchPhase;
  readonly rngSeed: number;
  readonly rngState?: RngState256 | undefined;
  readonly gameNumber: number;
  readonly scores: TeamMap<number>;
  readonly gamesWon: TeamMap<number>;
  readonly vacasWon?: TeamMap<number> | undefined;
  readonly nextInitialManoSeat: SeatIndex;
  readonly hand: HandState | null;
  readonly lastSignal: ActiveSignalState | null;
  readonly matchWinnerTeam: TeamId | null;
}

export type SeatStoneCustodyRole = "AMARRACOS_5" | "PIEDRAS_1";

export interface PhysicalSeatAmarracos {
  readonly seat: SeatIndex;
  readonly team: TeamId;
  readonly role: SeatStoneCustodyRole;
  readonly unitValue: 5 | 1;
  readonly count: number;
  readonly paraSalirse: boolean;
  readonly amarracosWithdrawn: boolean;
  readonly remainingToWin: number;
}

export interface PhysicalTeamAmarracos {
  readonly team: TeamId;
  readonly totalScore: number;
  readonly targetScore: TargetScore;
  readonly remainingToWin: number;
  readonly paraSalirse: boolean;
  readonly fivePointSeat: SeatIndex;
  readonly onePointSeat: SeatIndex;
  readonly amarracosCount: number;
  readonly piedrasCount: number;
  readonly amarracosWithdrawn: boolean;
}

export interface PhysicalAmarracosState {
  readonly teams: TeamMap<PhysicalTeamAmarracos>;
  readonly seats: SeatMap<PhysicalSeatAmarracos>;
}
