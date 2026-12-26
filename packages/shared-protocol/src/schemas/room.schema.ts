import { z } from "zod";
import {
  SUITS,
  createMusDeck,
  type CardId,
  type RoomRulesConfig,
} from "@musete/mus-engine";

export const SeatIndexSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

export const TeamIdSchema = z.enum(["TEAM_A", "TEAM_B"]);

export const SuitSchema = z.enum(SUITS);

export const MusFaceValueSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
  z.literal(10),
  z.literal(11),
  z.literal(12),
]);

const allMusCardIds = createMusDeck().map((c) => c.id) as [CardId, ...CardId[]];

export const CardIdSchema = z.enum(allMusCardIds);

export const RoomPinSchema = z.string().regex(/^\d{4}$/, {
  message: "Room PIN must be exactly 4 digits",
});

export const DeckModeSchema = z.enum(["8_REYES", "4_REYES"]);
export const TargetScoreSchema = z.union([z.literal(40), z.literal(30)]);
export const GamesPerVacaSchema = z.union([z.literal(3), z.literal(5)]);
export const SignalsModeSchema = z.enum(["PRESENCIAL_FISICO", "DIGITAL_TACTIL"]);
export const BotProfileSchema = z.enum([
  "PRUDENTE",
  "ESTANDAR",
  "FAROLERO",
  "OPTIMA",
  "EXTREMA",
]);
export const AnimationSpeedSchema = z.enum(["SLOW", "NORMAL", "FAST", "OFF"]);
export type AnimationSpeed = z.infer<typeof AnimationSpeedSchema>;

export const RoomRulesConfigSchema: z.ZodType<
  RoomRulesConfig,
  z.ZodTypeDef,
  unknown
> = z.object({
  deckMode: DeckModeSchema,
  targetScore: TargetScoreSchema,
  gamesPerVaca: GamesPerVacaSchema,
  enableLaReal: z.boolean().default(true),
  enableMusCorridoFirstHand: z.boolean(),
  enablePerete: z.boolean().default(true),
  signalsMode: SignalsModeSchema,
});

export const PartialRoomRulesConfigSchema = z.object({
  deckMode: DeckModeSchema.optional(),
  targetScore: TargetScoreSchema.optional(),
  gamesPerVaca: GamesPerVacaSchema.optional(),
  enableLaReal: z.boolean().optional(),
  enableMusCorridoFirstHand: z.boolean().optional(),
  enablePerete: z.boolean().optional(),
  signalsMode: SignalsModeSchema.optional(),
});

export const SeatOccupantSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("EMPTY"),
    seat: SeatIndexSchema,
  }),
  z.object({
    kind: z.literal("HUMAN"),
    seat: SeatIndexSchema,
    displayName: z.string().trim().min(1).max(24),
    baseName: z.string().trim().min(1).max(24).optional(),
    connected: z.boolean(),
    isHost: z.boolean(),
  }),
  z.object({
    kind: z.literal("BOT"),
    seat: SeatIndexSchema,
    displayName: z.string().trim().min(1).max(24),
    baseName: z.string().trim().min(1).max(24).optional(),
    botProfile: BotProfileSchema,
  }),
]);

export type SeatOccupant = z.infer<typeof SeatOccupantSchema>;

export const LobbyStateSchema = z.object({
  roomName: z.string().trim().min(1).max(32),
  pin: RoomPinSchema,
  hostSeat: SeatIndexSchema,
  rules: RoomRulesConfigSchema,
  animationSpeed: AnimationSpeedSchema.optional(),
  seats: z.object({
    0: SeatOccupantSchema,
    1: SeatOccupantSchema,
    2: SeatOccupantSchema,
    3: SeatOccupantSchema,
  }),
});

export type LobbyState = z.infer<typeof LobbyStateSchema>;
