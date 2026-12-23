export interface ReconnectPolicyConfig {
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
  readonly maxAttempts: number;
}

export const DEFAULT_LAN_RECONNECT_POLICY: ReconnectPolicyConfig = {
  baseDelayMs: 250,
  maxDelayMs: 3000,
  maxAttempts: 40,
};

/**
 * Maximum time (10 minutes) a room or saved room snapshot can remain without
 * lobby/match activity before closing automatically.
 */
export const ROOM_INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;

/**
 * Fast exponential backoff tailored for mobile LAN / Hotspot screen-wake recovery.
 * Attempt 0 (immediate wake) returns 0ms; subsequent attempts scale 250ms -> 500ms -> 1s -> 2s -> 3s.
 */
export function computeReconnectDelayMs(
  attempt: number,
  policy: ReconnectPolicyConfig = DEFAULT_LAN_RECONNECT_POLICY
): number {
  if (attempt <= 0) return 0;
  const exp = Math.min(attempt - 1, 6);
  const raw = policy.baseDelayMs * Math.pow(2, exp);
  return Math.min(policy.maxDelayMs, raw);
}

/**
 * Generates a human-friendly 4-digit room PIN ("0000".."9999").
 */
export function formatRoomPin(numericValue: number): string {
  const normalized = Math.abs(Math.floor(numericValue)) % 10000;
  return String(normalized).padStart(4, "0");
}
