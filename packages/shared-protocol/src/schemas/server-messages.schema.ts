import { z } from "zod";
import type { EngineDomainEvent } from "@musete/mus-engine";
import {
  LobbyStateSchema,
  SeatIndexSchema,
  TeamIdSchema,
} from "./room.schema.js";
import { SignalCodeSchema } from "./client-messages.schema.js";
import {
  LanceIdSchema,
  MatchPhaseSchema,
  PublicPlayerViewSchema,
} from "./public-view.schema.js";

export * from "./public-view.schema.js";

export const EngineDomainEventSchema: z.ZodType<EngineDomainEvent> = z.discriminatedUnion(
  "type",
  [
    z.object({
      type: z.literal("HAND_DEALT"),
      handNumber: z.number(),
      manoSeat: SeatIndexSchema,
      dealerSeat: SeatIndexSchema,
      cutterSeat: SeatIndexSchema,
      isMusCorrido: z.boolean(),
    }),
    z.object({
      type: z.literal("PERETE_FORCED_MUS"),
      seats: z.array(SeatIndexSchema),
    }),
    z.object({
      type: z.literal("MUS_SPOKEN"),
      seat: SeatIndexSchema,
      decision: z.enum(["MUS", "CORTAR_MUS"]),
    }),
    z.object({
      type: z.literal("DISCARD_SUBMITTED"),
      seat: SeatIndexSchema,
      count: z.number().int().min(0).max(4),
    }),
    z.object({
      type: z.literal("DISCARD_COMPLETED"),
      counts: z.object({ 0: z.number(), 1: z.number(), 2: z.number(), 3: z.number() }),
      recycledDeck: z.boolean(),
      dealerSeat: SeatIndexSchema,
    }),
    z.object({ type: z.literal("PARES_DECLARED"), seat: SeatIndexSchema, hasPares: z.boolean() }),
    z.object({ type: z.literal("JUEGO_DECLARED"), seat: SeatIndexSchema, hasJuego: z.boolean() }),
    z.object({
      type: z.literal("LANCE_PASO_SPOKEN"),
      lance: LanceIdSchema,
      seat: SeatIndexSchema,
    }),
    z.object({
      type: z.literal("LANCE_OMITTED"),
      lance: z.enum(["PARES", "JUEGO"]),
      reason: z.enum(["NONE_ELIGIBLE", "SINGLE_TEAM_ELIGIBLE"]),
      eligibleTeam: TeamIdSchema.nullable(),
      nextTarget: z.enum(["JUEGO", "PUNTO", "HAND_SHOWDOWN"]),
    }),
    z.object({
      type: z.literal("BET_PLACED"),
      lance: LanceIdSchema,
      seat: SeatIndexSchema,
      offer: z.union([z.number(), z.literal("ORDAGO")]),
    }),
    z.object({
      type: z.literal("BET_RESPONSE"),
      lance: LanceIdSchema,
      seat: SeatIndexSchema,
      response: z.enum(["QUIERO", "NO_QUIERO"]),
    }),
    z.object({
      type: z.literal("DEJADA_AWARDED"),
      lance: LanceIdSchema,
      team: TeamIdSchema,
      points: z.number(),
      wasOrdago: z.boolean().optional(),
    }),
    z.object({ type: z.literal("SIGNAL_EMITTED"), fromSeat: SeatIndexSchema, signal: SignalCodeSchema }),
    z.object({
      type: z.literal("SIGNAL_INTERCEPTED"),
      bySeat: SeatIndexSchema,
      fromSeat: SeatIndexSchema,
      signal: SignalCodeSchema,
    }),
    z.object({ type: z.literal("PHASE_CHANGED"), from: MatchPhaseSchema, to: MatchPhaseSchema }),
    z.object({ type: z.literal("GAME_WON"), team: TeamIdSchema, gameNumber: z.number() }),
    z.object({ type: z.literal("MATCH_WON"), team: TeamIdSchema }),
  ]
);

export const RoomClosedReasonSchema = z.enum([
  "HOST_CLOSED",
  "INACTIVITY_TIMEOUT",
]);

export type RoomClosedReason = z.infer<typeof RoomClosedReasonSchema>;

export const ServerMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("WELCOME_SESSION"),
    assignedSeat: SeatIndexSchema,
    reconnectToken: z.string().min(16),
    lobby: LobbyStateSchema,
    playerView: PublicPlayerViewSchema.nullable(),
  }),
  z.object({
    type: z.literal("LOBBY_UPDATED"),
    lobby: LobbyStateSchema,
  }),
  z.object({
    type: z.literal("PLAYER_VIEW_SYNC"),
    seq: z.number().int().nonnegative(),
    playerView: PublicPlayerViewSchema,
    events: z.array(EngineDomainEventSchema),
  }),
  z.object({
    type: z.literal("PEER_CONNECTION_CHANGED"),
    seat: SeatIndexSchema,
    connected: z.boolean(),
  }),
  z.object({
    type: z.literal("ACTION_REJECTED"),
    code: z.string(),
    message: z.string(),
  }),
  z.object({
    type: z.literal("KICKED_FROM_ROOM"),
    message: z.string(),
  }),
  z.object({
    type: z.literal("ROOM_CLOSED"),
    reason: RoomClosedReasonSchema,
    message: z.string(),
  }),
  z.object({
    type: z.literal("PONG"),
    clientTimestamp: z.number(),
    serverTimestamp: z.number(),
  }),
]);

export type ServerMessage = z.infer<typeof ServerMessageSchema>;
