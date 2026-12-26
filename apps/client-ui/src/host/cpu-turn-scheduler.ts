import type {
  GameAction,
  LanceBettingState,
  MatchState,
  SeatIndex,
} from "@musete/mus-engine";
import type { AnimationSpeed } from "../store/use-ui-preferences-store.js";

function sampleUniformUnit(): number {
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return (buf[0] ?? 0) / 0x1_0000_0000;
  }
  return Math.random();
}

function jitterRangeMs(minMs: number, maxMs: number, unit: number): number {
  const clamped = Math.min(0.999999999, Math.max(0, unit));
  return Math.floor(minMs + clamped * (maxMs - minMs + 1));
}

function isHighStakesBetContext(
  betting: LanceBettingState | null,
  actionOffer?: number
): boolean {
  if (actionOffer !== undefined && actionOffer >= 5) return true;
  if (!betting) return false;
  if (
    betting.status === "AWAITING_ORDAGO_DEFENSE" ||
    betting.currentOffer === "ORDAGO"
  ) {
    return true;
  }
  if (typeof betting.currentOffer === "number" && betting.currentOffer >= 5) {
    return true;
  }
  return betting.previousCommittedBet >= 4;
}

/**
 * Computes natural human-like reaction cadence with jitter for live CPU turns.
 */
export function computeHumanCpuDelayMs(
  action: GameAction,
  matchState: MatchState,
  randomUnit: number = sampleUniformUnit()
): number {
  const betting = matchState.hand?.currentBetting ?? null;

  switch (action.type) {
    case "SPEAK_MUS":
    case "LANCE_PASO":
      return jitterRangeMs(700, 1100, randomUnit);

    case "SUBMIT_DISCARD":
      return jitterRangeMs(900, 1400, randomUnit);

    case "LANCE_ORDAGO":
      return jitterRangeMs(1100, 1800, randomUnit);

    case "LANCE_ENVIDO":
    case "LANCE_REENVIDO":
      return isHighStakesBetContext(betting, action.amount)
        ? jitterRangeMs(1100, 1800, randomUnit)
        : jitterRangeMs(850, 1300, randomUnit);

    case "LANCE_QUIERO":
    case "LANCE_NO_QUIERO":
      return isHighStakesBetContext(betting)
        ? jitterRangeMs(1100, 1800, randomUnit)
        : jitterRangeMs(850, 1300, randomUnit);

    case "EMIT_SIGNAL":
    case "INTERCEPT_SIGNAL":
    case "START_MATCH":
    case "CONTINUE_AFTER_SHOWDOWN":
      return jitterRangeMs(700, 1100, randomUnit);
  }
}

/**
 * Computes independent organic jitter (500-1200ms in NORMAL, 250-600ms in FAST,
 * agile 60ms in OFF) for parallel CPU discards in DISCARD phase (BUG-009).
 */
export function computeParallelDiscardDelayMs(
  randomUnit: number = sampleUniformUnit(),
  speed: AnimationSpeed = "NORMAL"
): number {
  if (speed === "OFF") return 60;
  const baseMs = jitterRangeMs(500, 1200, randomUnit);
  if (speed === "FAST") return Math.round(baseMs * 0.5);
  if (speed === "SLOW") return Math.round(baseMs * 2);
  return baseMs;
}

export class CpuTurnScheduler {
  private readonly botThinkDelayMs: number | undefined;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private readonly seatTimers = new Map<SeatIndex, ReturnType<typeof setTimeout>>();
  private generation = 0;
  private seatGeneration = 0;
  private disposed = false;

  public constructor(botThinkDelayMs?: number) {
    this.botThinkDelayMs = botThinkDelayMs;
  }

  public resolveDelayMs(
    action: GameAction,
    matchState: MatchState,
    speed: AnimationSpeed = "NORMAL"
  ): number {
    if (this.botThinkDelayMs !== undefined) {
      return this.botThinkDelayMs <= 0 ? 0 : this.botThinkDelayMs;
    }
    if (speed === "OFF") return 180;
    const baseMs = computeHumanCpuDelayMs(action, matchState);
    if (speed === "FAST") return Math.round(baseMs * 0.5);
    if (speed === "SLOW") return Math.round(baseMs * 2);
    return baseMs;
  }

  public resolveParallelDiscardDelayMs(speed: AnimationSpeed = "NORMAL"): number {
    if (this.botThinkDelayMs !== undefined) {
      return this.botThinkDelayMs <= 0 ? 0 : this.botThinkDelayMs;
    }
    return computeParallelDiscardDelayMs(sampleUniformUnit(), speed);
  }

  public scheduleAction(
    action: GameAction,
    matchState: MatchState,
    callback: () => void,
    holdMs = 0,
    speed: AnimationSpeed = "NORMAL"
  ): void {
    const thinkMs = this.resolveDelayMs(action, matchState, speed);
    const totalMs =
      this.botThinkDelayMs === 0 ? 0 : Math.max(0, holdMs) + thinkMs;
    this.schedule(totalMs, callback);
  }

  public schedule(delayMs: number, callback: () => void): void {
    this.cancel();
    if (this.disposed) return;

    const scheduledGeneration = this.generation;
    if (delayMs <= 0) {
      callback();
      return;
    }

    this.timerId = setTimeout(() => {
      if (this.disposed || this.generation !== scheduledGeneration) return;
      this.timerId = null;
      callback();
    }, delayMs);
  }

  public scheduleSeatDiscard(
    seat: SeatIndex,
    holdMs: number,
    callback: () => void,
    speed: AnimationSpeed = "NORMAL"
  ): void {
    if (this.disposed || this.seatTimers.has(seat)) return;

    const thinkMs = this.resolveParallelDiscardDelayMs(speed);
    const totalMs =
      this.botThinkDelayMs === 0 ? 0 : Math.max(0, holdMs) + thinkMs;
    if (totalMs <= 0) {
      callback();
      return;
    }

    const scheduledSeatGen = this.seatGeneration;
    const timer = setTimeout(() => {
      this.seatTimers.delete(seat);
      if (this.disposed || this.seatGeneration !== scheduledSeatGen) return;
      callback();
    }, totalMs);
    this.seatTimers.set(seat, timer);
  }

  public hasSeatTimer(seat: SeatIndex): boolean {
    return this.seatTimers.has(seat);
  }

  public getPendingSeats(): readonly SeatIndex[] {
    return Array.from(this.seatTimers.keys());
  }

  public hasPending(): boolean {
    return this.timerId !== null || this.seatTimers.size > 0;
  }

  public cancelSequential(): void {
    this.generation += 1;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public cancelSeatTimers(): void {
    this.seatGeneration += 1;
    for (const timer of this.seatTimers.values()) {
      clearTimeout(timer);
    }
    this.seatTimers.clear();
  }

  public cancel(): void {
    this.cancelSequential();
    this.cancelSeatTimers();
  }

  public dispose(): void {
    this.disposed = true;
    this.cancel();
  }
}
