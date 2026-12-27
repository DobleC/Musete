import { z } from "zod";
import type { GameAction, SignalCode } from "@musete/mus-engine";
import {
  AnimationSpeedSchema,
  BotProfileSchema,
  CardIdSchema,
  PartialRoomRulesConfigSchema,
  RoomPinSchema,
  SeatIndexSchema,
} from "./room.schema.js";

export const SignalCodeSchema: z.ZodType<SignalCode> = z.enum([
  "DOS_REYES",
  "TRES_REYES",
  "DOS_ASES",
  "TRES_ASES",
  "DUPLES",
  "MEDIAS",
  "TREINTA_Y_UNA",
  "TREINTA_PUNTO",
  "CIEGO",
]);

export const GameActionSchema: z.ZodType<GameAction> = z.discriminatedUnion(
  "type",
  [
    z.object({ type: z.literal("START_MATCH") }),
    z.object({
      type: z.literal("SPEAK_MUS"),
      seat: SeatIndexSchema,
      decision: z.enum(["MUS", "CORTAR_MUS"]),
    }),
    z.object({
      type: z.literal("SUBMIT_DISCARD"),
      seat: SeatIndexSchema,
      cardIds: z.array(CardIdSchema).min(0).max(4),
    }),
    z.object({ type: z.literal("LANCE_PASO"), seat: SeatIndexSchema }),
    z.object({
      type: z.literal("LANCE_ENVIDO"),
      seat: SeatIndexSchema,
      amount: z.number().int().min(2).max(40),
    }),
    z.object({
      type: z.literal("LANCE_REENVIDO"),
      seat: SeatIndexSchema,
      amount: z.number().int().min(2).max(40),
    }),
    z.object({ type: z.literal("LANCE_ORDAGO"), seat: SeatIndexSchema }),
    z.object({ type: z.literal("LANCE_QUIERO"), seat: SeatIndexSchema }),
    z.object({ type: z.literal("LANCE_NO_QUIERO"), seat: SeatIndexSchema }),
    z.object({
      type: z.literal("EMIT_SIGNAL"),
      seat: SeatIndexSchema,
      signal: SignalCodeSchema,
    }),
    z.object({ type: z.literal("INTERCEPT_SIGNAL"), seat: SeatIndexSchema }),
    z.object({ type: z.literal("CONTINUE_AFTER_SHOWDOWN") }),
  ]
);

export const ClientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("JOIN_ROOM"),
    pin: RoomPinSchema,
    displayName: z.string().trim().min(1).max(24),
    preferredSeat: SeatIndexSchema.optional(),
  }),
  z.object({
    type: z.literal("RECONNECT_SESSION"),
    pin: RoomPinSchema,
    reconnectToken: z.string().min(16).max(128),
  }),
  z.object({
    type: z.literal("LEAVE_ROOM"),
  }),
  z.object({
    type: z.literal("SELECT_SEAT"),
    targetSeat: SeatIndexSchema,
  }),
  z.object({
    type: z.literal("SWAP_SEATS"),
    seatA: SeatIndexSchema,
    seatB: SeatIndexSchema,
  }),
  z.object({
    type: z.literal("KICK_PLAYER"),
    targetSeat: SeatIndexSchema,
  }),
  z.object({
    type: z.literal("RENAME_PLAYER"),
    targetSeat: SeatIndexSchema,
    displayName: z.string().trim().min(1).max(24),
  }),
  z.object({
    type: z.literal("CONFIGURE_BOT_SEAT"),
    seat: SeatIndexSchema,
    botProfile: BotProfileSchema.nullable(),
  }),
  z.object({
    type: z.literal("UPDATE_ROOM_RULES"),
    rules: PartialRoomRulesConfigSchema,
  }),
  z.object({
    type: z.literal("UPDATE_ANIMATION_SPEED"),
    animationSpeed: AnimationSpeedSchema,
  }),
  z.object({
    type: z.literal("GAME_ACTION"),
    seq: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER - 1),
    action: GameActionSchema,
  }),
  z.object({
    type: z.literal("PING"),
    clientTimestamp: z.number(),
  }),
]);

export type ClientMessage = z.infer<typeof ClientMessageSchema>;
