import { z } from "zod";
import type {
  Card, CardId, CompletedLanceRecord, HandShowdownSummary, LanceBettingState,
  LanceId, MatchPhase, PhysicalAmarracosState, PhysicalSeatAmarracos,
  PhysicalTeamAmarracos, PlayerHand, RoomRulesConfig, SeatIndex, SeatMap,
  SeatStoneCustodyRole, SignalCode, TeamId, TeamMap,
} from "@musete/mus-engine";
import {
  CardIdSchema, MusFaceValueSchema, RoomRulesConfigSchema, SeatIndexSchema,
  SuitSchema, TargetScoreSchema, TeamIdSchema,
} from "./room.schema.js";
import { SignalCodeSchema } from "./client-messages.schema.js";

export interface PublicSeatStatus {
  readonly cardCount: number;
  readonly musDecision: "MUS" | "CORTAR_MUS" | null;
  readonly pendingDiscardCount: number | null;
}

export interface ProjectedSignalView {
  readonly fromSeat: SeatIndex;
  /** Null when an opponent views an un-intercepted partner signal! */
  readonly signal: SignalCode | null;
  readonly canIntercept: boolean;
  readonly interceptedBySeat: SeatIndex | null;
}

export interface PublicHandView {
  readonly handNumber: number;
  readonly manoSeat: SeatIndex;
  readonly musCorridoActive: boolean;
  readonly signalsProhibited: boolean;
  readonly discardRoundCount: number;
  readonly peretePrioritySeats?: readonly SeatIndex[] | undefined;
  readonly pereteForcedMus?: boolean | undefined;
  readonly activeSeat: SeatIndex | null;
  readonly drawPileCount: number;
  readonly previousDiscardsCount: number;
  readonly myHand: PlayerHand;
  readonly myPendingDiscardIds: readonly CardId[] | null;
  readonly seatStatuses: SeatMap<PublicSeatStatus>;
  readonly paresDeclarations: SeatMap<boolean> | null;
  readonly juegoDeclarations: SeatMap<boolean> | null;
  readonly currentBetting: LanceBettingState | null;
  readonly completedLances: Partial<Readonly<Record<LanceId, CompletedLanceRecord>>>;
  readonly showdown: HandShowdownSummary | null;
}

export interface PublicPlayerView {
  readonly viewerSeat: SeatIndex;
  readonly config: RoomRulesConfig;
  readonly phase: MatchPhase;
  readonly gameNumber: number;
  readonly scores: TeamMap<number>;
  readonly physicalAmarracos: PhysicalAmarracosState;
  readonly gamesWon: TeamMap<number>;
  readonly vacasWon?: TeamMap<number> | undefined;
  readonly matchWinnerTeam: TeamId | null;
  readonly hand: PublicHandView | null;
  readonly visibleSignal: ProjectedSignalView | null;
}

export const CardSchema: z.ZodType<Card> = z
  .object({
    id: CardIdSchema,
    suit: SuitSchema,
    faceValue: MusFaceValueSchema,
  })
  .refine((card) => card.id === `${card.suit}_${card.faceValue}`, {
    message: "Card id must match `${suit}_${faceValue}`",
  });

export const PlayerHandSchema: z.ZodType<PlayerHand> = z.tuple([
  CardSchema, CardSchema, CardSchema, CardSchema,
]);

export const MatchPhaseSchema: z.ZodType<MatchPhase> = z.enum([
  "LOBBY", "SPEAK_MUS", "DISCARD", "LANCE_GRANDE", "LANCE_CHICA",
  "LANCE_PARES", "LANCE_JUEGO", "LANCE_PUNTO",
  "HAND_SHOWDOWN", "ORDAGO_SHOWDOWN", "GAME_FINISHED", "MATCH_FINISHED",
]);

export const LanceIdSchema: z.ZodType<LanceId> = z.enum([
  "GRANDE", "CHICA", "PARES", "JUEGO", "PUNTO",
]);

export const SeatStoneCustodyRoleSchema: z.ZodType<SeatStoneCustodyRole> = z.enum([
  "AMARRACOS_5", "PIEDRAS_1",
]);

export const PhysicalSeatAmarracosSchema: z.ZodType<PhysicalSeatAmarracos> = z.object({
  seat: SeatIndexSchema,
  team: TeamIdSchema,
  role: SeatStoneCustodyRoleSchema,
  unitValue: z.union([z.literal(5), z.literal(1)]),
  count: z.number().int().nonnegative(),
  paraSalirse: z.boolean(),
  amarracosWithdrawn: z.boolean(),
  remainingToWin: z.number().int().nonnegative(),
});

export const PhysicalTeamAmarracosSchema: z.ZodType<PhysicalTeamAmarracos> = z.object({
  team: TeamIdSchema,
  totalScore: z.number().int().nonnegative(),
  targetScore: TargetScoreSchema,
  remainingToWin: z.number().int().nonnegative(),
  paraSalirse: z.boolean(),
  fivePointSeat: SeatIndexSchema,
  onePointSeat: SeatIndexSchema,
  amarracosCount: z.number().int().nonnegative(),
  piedrasCount: z.number().int().nonnegative(),
  amarracosWithdrawn: z.boolean(),
});

export const PhysicalAmarracosStateSchema: z.ZodType<PhysicalAmarracosState> = z.object({
  teams: z.object({ TEAM_A: PhysicalTeamAmarracosSchema, TEAM_B: PhysicalTeamAmarracosSchema }),
  seats: z.object({
    0: PhysicalSeatAmarracosSchema,
    1: PhysicalSeatAmarracosSchema,
    2: PhysicalSeatAmarracosSchema,
    3: PhysicalSeatAmarracosSchema,
  }),
});

export const SeatBoolMapSchema = z.object({ 0: z.boolean(), 1: z.boolean(), 2: z.boolean(), 3: z.boolean() });

export const PublicSeatStatusSchema: z.ZodType<PublicSeatStatus> = z.object({
  cardCount: z.number().int().min(0).max(4),
  musDecision: z.enum(["MUS", "CORTAR_MUS"]).nullable(),
  pendingDiscardCount: z.number().int().min(0).max(4).nullable(),
});

export const LanceBettingStateSchema: z.ZodType<LanceBettingState> = z.object({
  lance: LanceIdSchema,
  eligibleSeats: z.array(SeatIndexSchema),
  activeSeat: SeatIndexSchema,
  status: z.enum([
    "NO_BET",
    "AWAITING_DEFENSE",
    "AWAITING_ORDAGO_DEFENSE",
    "RESOLVED_IN_PASS",
    "RESOLVED_QUIERO",
    "RESOLVED_DEJADA",
    "RESOLVED_ORDAGO_QUIERO",
  ]),
  attackingTeam: TeamIdSchema.nullable(),
  defendingResponses: z.record(z.enum(["0", "1", "2", "3"]), z.literal("NO_QUIERO")),
  previousCommittedBet: z.number().int().nonnegative(),
  currentOffer: z.union([z.number().int().min(2), z.literal("ORDAGO")]).nullable(),
  committedBet: z.number().int().nonnegative(),
  dejadaWinnerTeam: TeamIdSchema.nullable(),
  dejadaPointsAwarded: z.number().int().nonnegative(),
});

export const CompletedLanceRecordSchema: z.ZodType<CompletedLanceRecord> = z.object({
  lance: LanceIdSchema,
  resolution: z.enum(["UNCONTESTED", "PASS", "QUIERO", "DEJADA", "SKIPPED"]),
  committedBet: z.number().int().nonnegative(),
  dejadaWinnerTeam: TeamIdSchema.nullable(),
  dejadaPointsAwarded: z.number().int().nonnegative(),
  dejadaWasOrdago: z.boolean().optional(),
});

export const HandShowdownSummarySchema: z.ZodType<HandShowdownSummary> = z.object({
  kind: z.enum(["NORMAL_SETTLEMENT", "ORDAGO_RESOLVED", "DEJADA_GAME_WIN"]),
  steps: z.array(
    z.object({
      lance: LanceIdSchema,
      winningTeam: TeamIdSchema.nullable(),
      winningSeat: SeatIndexSchema.nullable(),
      pointsAwarded: z.number().int().nonnegative(),
      reason: z.string(),
      gameClosedHere: z.boolean(),
    })
  ),
  revealedHands: z
    .object({ 0: PlayerHandSchema, 1: PlayerHandSchema, 2: PlayerHandSchema, 3: PlayerHandSchema })
    .nullable(),
  ordagoLance: LanceIdSchema.nullable(),
  gameWinnerTeam: TeamIdSchema.nullable(),
  preShowdownScores: z
    .object({ TEAM_A: z.number().int().nonnegative(), TEAM_B: z.number().int().nonnegative() })
    .optional(),
});

export const PublicHandViewSchema: z.ZodType<PublicHandView> = z.object({
  handNumber: z.number().int().positive(),
  manoSeat: SeatIndexSchema,
  musCorridoActive: z.boolean(),
  signalsProhibited: z.boolean(),
  discardRoundCount: z.number().int().nonnegative(),
  peretePrioritySeats: z.array(SeatIndexSchema).optional(),
  pereteForcedMus: z.boolean().optional(),
  activeSeat: SeatIndexSchema.nullable(),
  drawPileCount: z.number().int().min(0).max(40),
  previousDiscardsCount: z.number().int().min(0).max(40),
  myHand: PlayerHandSchema,
  myPendingDiscardIds: z.array(CardIdSchema).nullable(),
  seatStatuses: z.object({
    0: PublicSeatStatusSchema,
    1: PublicSeatStatusSchema,
    2: PublicSeatStatusSchema,
    3: PublicSeatStatusSchema,
  }),
  paresDeclarations: SeatBoolMapSchema.nullable(),
  juegoDeclarations: SeatBoolMapSchema.nullable(),
  currentBetting: LanceBettingStateSchema.nullable(),
  completedLances: z.record(LanceIdSchema, CompletedLanceRecordSchema),
  showdown: HandShowdownSummarySchema.nullable(),
});

export const ProjectedSignalViewSchema: z.ZodType<ProjectedSignalView> = z.object({
  fromSeat: SeatIndexSchema,
  signal: SignalCodeSchema.nullable(),
  canIntercept: z.boolean(),
  interceptedBySeat: SeatIndexSchema.nullable(),
});

export const PublicPlayerViewSchema: z.ZodType<
  PublicPlayerView,
  z.ZodTypeDef,
  unknown
> = z.object({
  viewerSeat: SeatIndexSchema,
  config: RoomRulesConfigSchema,
  phase: MatchPhaseSchema,
  gameNumber: z.number().int().positive(),
  scores: z.object({ TEAM_A: z.number().int(), TEAM_B: z.number().int() }),
  physicalAmarracos: PhysicalAmarracosStateSchema,
  gamesWon: z.object({ TEAM_A: z.number().int(), TEAM_B: z.number().int() }),
  vacasWon: z.object({ TEAM_A: z.number().int(), TEAM_B: z.number().int() }).optional(),
  matchWinnerTeam: TeamIdSchema.nullable(),
  hand: PublicHandViewSchema.nullable(),
  visibleSignal: ProjectedSignalViewSchema.nullable(),
});
