import type { EngineDomainEvent } from "@musete/mus-engine";
import {
  getAnimationSpeedMultiplier,
  type AnimationSpeed,
} from "../store/use-ui-preferences-store.js";
import { resolveStandaloneHeraldPhase } from "./lance-herald-descriptors.js";

export const SHUFFLE_MS = 1000;
export const CUT_MS = 940;
export const CUT_AT_CUTTER_MS = 680;
export const DEAL_CARD_STAGGER_MS = 235;
export const DEAL_CARD_FLIGHT_MS = 380;
export const REPLENISH_CARD_STAGGER_MS = 245;
export const DEAL_REVEAL_FLIP_MS = 380;
export const CORRIDO_DECK_SLIDE_MS = 480;
export const DISCARD_FLIGHT_MS = 400;
export const DISCARD_SPEECH_HOLD_MS = 1400;
export const PERETE_BANNER_MS = 4000;
export const DECLARATION_TURN_DELAY_MS = 380;
export const DECLARATION_VOICE_HOLD_MS = 680;
export const DECLARATION_CONTESTED_SETTLE_MS = 3150;
export const LANCE_OMITTED_PAUSE_MS = 3450;
export const LANCE_TRANSITION_PAUSE_MS = 3350;
export const QUIERO_ACCEPTED_HOLD_MS = 5000;
export const NO_QUIERO_HOLD_MS = 5000;
export const PASO_CLOSED_HOLD_MS = 3450;
export const FIRST_NO_QUIERO_BEAT_MS = 450;
export const CHICA_VOICE_SETTLE_MS = 320;
export const PRE_SHOWDOWN_BEAT_MS = 2680;

export function scaleDurationMs(baseMs: number, speed: AnimationSpeed): number {
  if (speed === "OFF" || baseMs <= 0) {
    return 0;
  }
  return Math.round(baseMs * getAnimationSpeedMultiplier(speed));
}

export function scaleCenterNoticeDurationMs(
  baseMs: number,
  speed: AnimationSpeed
): number {
  if (speed === "OFF" || baseMs <= 0) {
    return 0;
  }
  if (speed === "FAST") return Math.round(baseMs / 2);
  if (speed === "SLOW") return Math.round(baseMs * 2);
  return baseMs;
}

export function hasParesDeclarationRound(
  events: readonly EngineDomainEvent[]
): boolean {
  return events.some(
    (ev) =>
      ev.type === "PARES_DECLARED" ||
      (ev.type === "LANCE_OMITTED" && ev.lance === "PARES") ||
      (ev.type === "PHASE_CHANGED" && ev.to === "LANCE_PARES")
  );
}

export function hasJuegoDeclarationRound(
  events: readonly EngineDomainEvent[]
): boolean {
  return events.some(
    (ev) =>
      ev.type === "JUEGO_DECLARED" ||
      (ev.type === "LANCE_OMITTED" && ev.lance === "JUEGO") ||
      (ev.type === "PHASE_CHANGED" && ev.to === "LANCE_JUEGO")
  );
}

export function hasQuieroAcceptedEvent(
  events: readonly EngineDomainEvent[]
): boolean {
  return events.some(
    (ev) => ev.type === "BET_RESPONSE" && ev.response === "QUIERO"
  );
}

export function hasDejadaAwardedEvent(
  events: readonly EngineDomainEvent[]
): boolean {
  return events.some((ev) => ev.type === "DEJADA_AWARDED");
}

export function hasFirstDefenderNoQuieroOnly(
  events: readonly EngineDomainEvent[]
): boolean {
  return (
    !hasDejadaAwardedEvent(events) &&
    events.some(
      (ev) => ev.type === "BET_RESPONSE" && ev.response === "NO_QUIERO"
    )
  );
}

export function hasLanceClosedInPassEvent(
  events: readonly EngineDomainEvent[]
): boolean {
  const hasPaso = events.some((ev) => ev.type === "LANCE_PASO_SPOKEN");
  if (!hasPaso) return false;
  return events.some(
    (ev) =>
      (ev.type === "PHASE_CHANGED" && ev.from.startsWith("LANCE_")) ||
      ev.type === "PARES_DECLARED" ||
      ev.type === "JUEGO_DECLARED"
  );
}

export function hasClosingVoiceBeforeDeclarations(
  events: readonly EngineDomainEvent[]
): boolean {
  if (!hasParesDeclarationRound(events) && !hasJuegoDeclarationRound(events)) {
    return false;
  }
  if (hasQuieroAcceptedEvent(events) || hasDejadaAwardedEvent(events)) {
    return false;
  }
  return events.some((ev) => ev.type === "LANCE_PASO_SPOKEN");
}

export function computeSingleDeclarationRoundMs(
  isOmitted: boolean,
  speed: AnimationSpeed
): number {
  if (speed === "OFF") return 0;
  const perSeatMs =
    scaleDurationMs(DECLARATION_TURN_DELAY_MS, speed) +
    scaleDurationMs(DECLARATION_VOICE_HOLD_MS, speed);
  const tailMs = isOmitted
    ? scaleCenterNoticeDurationMs(LANCE_OMITTED_PAUSE_MS, speed)
    : scaleCenterNoticeDurationMs(DECLARATION_CONTESTED_SETTLE_MS, speed);
  return 4 * perSeatMs + tailMs;
}

export function computeDealRitualDurationMs(
  cardDeliveries: number,
  includeCut: boolean,
  speed: AnimationSpeed
): number {
  if (speed === "OFF" || cardDeliveries <= 0) {
    return 0;
  }
  const baseTotal =
    SHUFFLE_MS +
    (includeCut ? CUT_MS : 0) +
    cardDeliveries * DEAL_CARD_STAGGER_MS +
    DEAL_CARD_FLIGHT_MS +
    DEAL_REVEAL_FLIP_MS;
  return scaleDurationMs(baseTotal, speed);
}

export function computeReplenishDurationMs(
  totalReplenished: number,
  recycledDeck: boolean,
  speed: AnimationSpeed
): number {
  if (speed === "OFF") {
    return 0;
  }
  const recycleBase = recycledDeck ? SHUFFLE_MS * 0.75 : 0;
  const baseTotal =
    recycleBase +
    Math.max(0, totalReplenished) * REPLENISH_CARD_STAGGER_MS +
    DEAL_CARD_FLIGHT_MS +
    DEAL_REVEAL_FLIP_MS;
  return scaleDurationMs(baseTotal, speed);
}

/**
 * Computes exact choreography hold duration triggered by recent domain events
 * so CPUs wait until card deals, 1-by-1 Pares/Juego declarations, or heralds finish.
 */
export function computeCpuChoreographyHoldMs(
  events: readonly EngineDomainEvent[],
  speed: AnimationSpeed,
  musCorridoActive?: boolean
): number {
  if (speed === "OFF" || events.length === 0) {
    return 0;
  }

  const enteredDiscard = events.some(
    (ev) => ev.type === "PHASE_CHANGED" && ev.to === "DISCARD"
  );
  const dealtEvent = events.find((ev) => ev.type === "HAND_DEALT");
  const isStillCorrido =
    !enteredDiscard &&
    (musCorridoActive ?? (dealtEvent ? dealtEvent.isMusCorrido : true));

  let totalHoldMs = 0;

  for (const ev of events) {
    switch (ev.type) {
      case "HAND_DEALT":
        totalHoldMs += computeDealRitualDurationMs(16, true, speed);
        break;

      case "DISCARD_COMPLETED": {
        const totalReplenished =
          ev.counts[0] + ev.counts[1] + ev.counts[2] + ev.counts[3];
        totalHoldMs += computeReplenishDurationMs(
          totalReplenished,
          ev.recycledDeck,
          speed
        );
        break;
      }

      case "PERETE_FORCED_MUS":
        totalHoldMs += scaleCenterNoticeDurationMs(PERETE_BANNER_MS, speed);
        break;

      case "MUS_SPOKEN":
        if (ev.decision === "MUS" && isStillCorrido) {
          totalHoldMs += scaleDurationMs(
            Math.round(CORRIDO_DECK_SLIDE_MS * 0.5),
            speed
          );
        }
        break;

      default:
        break;
    }
  }

  const paresRound = hasParesDeclarationRound(events);
  const juegoRound = hasJuegoDeclarationRound(events);

  if (hasQuieroAcceptedEvent(events)) {
    totalHoldMs += scaleCenterNoticeDurationMs(QUIERO_ACCEPTED_HOLD_MS, speed);
  } else if (hasDejadaAwardedEvent(events)) {
    totalHoldMs += scaleCenterNoticeDurationMs(NO_QUIERO_HOLD_MS, speed);
  } else if (hasLanceClosedInPassEvent(events)) {
    totalHoldMs += scaleCenterNoticeDurationMs(PASO_CLOSED_HOLD_MS, speed);
  } else if (hasFirstDefenderNoQuieroOnly(events)) {
    totalHoldMs += scaleDurationMs(FIRST_NO_QUIERO_BEAT_MS, speed);
  } else if (hasClosingVoiceBeforeDeclarations(events)) {
    totalHoldMs += scaleDurationMs(CHICA_VOICE_SETTLE_MS, speed);
  }

  if (paresRound) {
    const paresOmitted = events.some(
      (ev) => ev.type === "LANCE_OMITTED" && ev.lance === "PARES"
    );
    totalHoldMs += computeSingleDeclarationRoundMs(paresOmitted, speed);
  }

  if (juegoRound) {
    const juegoOmitted = events.some(
      (ev) => ev.type === "LANCE_OMITTED" && ev.lance === "JUEGO"
    );
    totalHoldMs += computeSingleDeclarationRoundMs(juegoOmitted, speed);
  }

  const heraldPhase = resolveStandaloneHeraldPhase(events);
  if (
    heraldPhase !== null &&
    !(heraldPhase === "LANCE_PARES" && paresRound) &&
    !(heraldPhase === "LANCE_JUEGO" && juegoRound) &&
    !(heraldPhase === "LANCE_PUNTO" && juegoRound)
  ) {
    totalHoldMs += scaleCenterNoticeDurationMs(LANCE_TRANSITION_PAUSE_MS, speed);
  }

  return totalHoldMs;
}
