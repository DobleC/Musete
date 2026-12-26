import { z } from "zod";
import {
  LobbyStateSchema,
  MatchStateSchema,
  ROOM_INACTIVITY_TIMEOUT_MS,
} from "@musete/shared-protocol";

export const HOST_SNAPSHOT_STORAGE_KEY = "musete:host-match-snapshot:v1";

const SeatNumberMapSchema = z.object({
  0: z.number(),
  1: z.number(),
  2: z.number(),
  3: z.number(),
});

export const HostMatchSnapshotSchema = z.object({
  version: z.literal(1),
  savedAt: z.number().int(),
  seq: z.number().int().nonnegative(),
  lobby: LobbyStateSchema,
  matchState: MatchStateSchema,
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
