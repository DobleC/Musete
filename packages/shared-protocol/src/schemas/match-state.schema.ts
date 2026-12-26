import { z } from "zod";
import type { HandState, MatchState, RngState256 } from "@musete/mus-engine";
import { SignalCodeSchema } from "./client-messages.schema.js";
import {
  CardSchema,
  CompletedLanceRecordSchema,
  HandShowdownSummarySchema,
  LanceBettingStateSchema,
  LanceIdSchema,
  MatchPhaseSchema,
  PlayerHandSchema,
  SeatBoolMapSchema,
} from "./public-view.schema.js";
import { CardIdSchema, RoomRulesConfigSchema, SeatIndexSchema, TeamIdSchema } from "./room.schema.js";

export const RngState256Schema: z.ZodType<RngState256> = z.tuple([
  z.number().int(),
  z.number().int(),
  z.number().int(),
  z.number().int(),
  z.number().int(),
  z.number().int(),
  z.number().int(),
  z.number().int(),
]);

export const HandStateSchema: z.ZodType<HandState, z.ZodTypeDef, unknown> = z.object({
  handNumber: z.number().int().positive(),
  manoSeat: SeatIndexSchema,
  musCorridoActive: z.boolean(),
  signalsProhibited: z.boolean(),
  discardRoundCount: z.number().int().nonnegative(),
  peretePrioritySeats: z.array(SeatIndexSchema).optional(),
  pereteForcedMus: z.boolean().optional(),
  drawPile: z.array(CardSchema),
  previousDiscards: z.array(CardSchema),
  hands: z.object({
    0: PlayerHandSchema,
    1: PlayerHandSchema,
    2: PlayerHandSchema,
    3: PlayerHandSchema,
  }),
  musResponses: z.object({
    0: z.enum(["MUS", "CORTAR_MUS"]).nullable(),
    1: z.enum(["MUS", "CORTAR_MUS"]).nullable(),
    2: z.enum(["MUS", "CORTAR_MUS"]).nullable(),
    3: z.enum(["MUS", "CORTAR_MUS"]).nullable(),
  }),
  pendingDiscards: z.object({
    0: z.array(CardIdSchema).nullable(),
    1: z.array(CardIdSchema).nullable(),
    2: z.array(CardIdSchema).nullable(),
    3: z.array(CardIdSchema).nullable(),
  }),
  paresDeclarations: SeatBoolMapSchema.nullable(),
  juegoDeclarations: SeatBoolMapSchema.nullable(),
  activeSeat: SeatIndexSchema.nullable(),
  currentBetting: LanceBettingStateSchema.nullable(),
  completedLances: z.record(LanceIdSchema, CompletedLanceRecordSchema),
  showdown: HandShowdownSummarySchema.nullable(),
});

export const MatchStateSchema: z.ZodType<MatchState, z.ZodTypeDef, unknown> = z.object({
  config: RoomRulesConfigSchema,
  phase: MatchPhaseSchema,
  rngSeed: z.number().int(),
  rngState: RngState256Schema.optional(),
  gameNumber: z.number().int().positive(),
  scores: z.object({ TEAM_A: z.number().int(), TEAM_B: z.number().int() }),
  gamesWon: z.object({ TEAM_A: z.number().int(), TEAM_B: z.number().int() }),
  vacasWon: z.object({ TEAM_A: z.number().int(), TEAM_B: z.number().int() }).optional(),
  nextInitialManoSeat: SeatIndexSchema,
  hand: HandStateSchema.nullable(),
  lastSignal: z
    .object({
      fromSeat: SeatIndexSchema,
      signal: SignalCodeSchema,
      interceptedBySeat: SeatIndexSchema.nullable(),
    })
    .nullable(),
  matchWinnerTeam: TeamIdSchema.nullable(),
});
