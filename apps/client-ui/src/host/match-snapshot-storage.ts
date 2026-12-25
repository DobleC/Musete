import { z } from "zod";
import type { MatchState } from "@musete/mus-engine";
import {
  CardIdSchema,
  CardSchema,
  LobbyStateSchema,
  MatchPhaseSchema,
  PlayerHandSchema,
  ROOM_INACTIVITY_TIMEOUT_MS,
  RoomRulesConfigSchema,
  SeatIndexSchema,
  SignalCodeSchema,
  TeamIdSchema,
  LanceIdSchema,
} from "@musete/shared-protocol";

export const HOST_SNAPSHOT_STORAGE_KEY = "musete:host-match-snapshot:v1";

const SeatNumberMapSchema = z.object({
  0: z.number(),
  1: z.number(),
  2: z.number(),
  3: z.number(),
});

const SeatBoolMapSchema = z.object({
  0: z.boolean(),
  1: z.boolean(),
  2: z.boolean(),
  3: z.boolean(),
});

const MatchStateSnapshotSchema: z.ZodType<
  MatchState,
  z.ZodTypeDef,
  unknown
> = z.object({
  config: RoomRulesConfigSchema,
  phase: MatchPhaseSchema,
  rngSeed: z.number().int(),
  gameNumber: z.number().int().positive(),
  scores: z.object({ TEAM_A: z.number().int(), TEAM_B: z.number().int() }),
  gamesWon: z.object({ TEAM_A: z.number().int(), TEAM_B: z.number().int() }),
  vacasWon: z.object({ TEAM_A: z.number().int(), TEAM_B: z.number().int() }).optional(),
  nextInitialManoSeat: SeatIndexSchema,
  hand: z
    .object({
      handNumber: z.number().int().positive(),
      manoSeat: SeatIndexSchema,
      musCorridoActive: z.boolean(),
      signalsProhibited: z.boolean(),
      discardRoundCount: z.number().int().nonnegative(),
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
      currentBetting: z
        .object({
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
          defendingResponses: z.record(z.string(), z.literal("NO_QUIERO")),
          previousCommittedBet: z.number().int().nonnegative(),
          currentOffer: z.union([z.number().int().min(2), z.literal("ORDAGO")]).nullable(),
          committedBet: z.number().int().nonnegative(),
          dejadaWinnerTeam: TeamIdSchema.nullable(),
          dejadaPointsAwarded: z.number().int().nonnegative(),
          dejadaWasOrdago: z.boolean().optional(),
        })
        .nullable(),
      completedLances: z.record(
        LanceIdSchema,
        z.object({
          lance: LanceIdSchema,
          resolution: z.enum(["UNCONTESTED", "PASS", "QUIERO", "DEJADA", "SKIPPED"]),
          committedBet: z.number().int().nonnegative(),
          dejadaWinnerTeam: TeamIdSchema.nullable(),
          dejadaPointsAwarded: z.number().int().nonnegative(),
          dejadaWasOrdago: z.boolean().optional(),
        })
      ),
      showdown: z
        .object({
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
            .object({
              0: PlayerHandSchema,
              1: PlayerHandSchema,
              2: PlayerHandSchema,
              3: PlayerHandSchema,
            })
            .nullable(),
          ordagoLance: LanceIdSchema.nullable(),
          gameWinnerTeam: TeamIdSchema.nullable(),
          preShowdownScores: z
            .object({
              TEAM_A: z.number().int().nonnegative(),
              TEAM_B: z.number().int().nonnegative(),
            })
            .optional(),
        })
        .nullable(),
    })
    .nullable(),
  lastSignal: z
    .object({
      fromSeat: SeatIndexSchema,
      signal: SignalCodeSchema,
      interceptedBySeat: SeatIndexSchema.nullable(),
    })
    .nullable(),
  matchWinnerTeam: TeamIdSchema.nullable(),
});

export const HostMatchSnapshotSchema = z.object({
  version: z.literal(1),
  savedAt: z.number().int(),
  seq: z.number().int().nonnegative(),
  lobby: LobbyStateSchema,
  matchState: MatchStateSnapshotSchema,
  seatTokens: z.object({
    0: z.string(),
    1: z.string(),
    2: z.string(),
    3: z.string(),
  }),
  lastProcessedSeqBySeat: SeatNumberMapSchema,
});

export type HostMatchSnapshot = z.infer<typeof HostMatchSnapshotSchema>;

export interface SnapshotStorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): SnapshotStorageBackend | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function saveHostMatchSnapshot(
  snapshot: HostMatchSnapshot,
  storage: SnapshotStorageBackend | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(HOST_SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}

export function loadHostMatchSnapshot(
  storage: SnapshotStorageBackend | null = getDefaultStorage(),
  nowMs: number = Date.now(),
  maxInactivityMs: number = ROOM_INACTIVITY_TIMEOUT_MS
): HostMatchSnapshot | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(HOST_SNAPSHOT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const validated = HostMatchSnapshotSchema.safeParse(parsed);
    if (!validated.success) return null;
    if (maxInactivityMs > 0 && nowMs - validated.data.savedAt > maxInactivityMs) {
      storage.removeItem(HOST_SNAPSHOT_STORAGE_KEY);
      return null;
    }
    return validated.data;
  } catch {
    return null;
  }
}

export function clearHostMatchSnapshot(
  storage: SnapshotStorageBackend | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(HOST_SNAPSHOT_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
