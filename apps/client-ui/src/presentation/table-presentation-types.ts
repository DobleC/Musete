import type {
  CompletedLanceRecord,
  EngineDomainEvent,
  LanceId,
  MatchPhase,
  SeatIndex,
} from "@musete/mus-engine";
import type { PublicHandView } from "@musete/shared-protocol";
import type { SpeechDescriptor } from "../components/table/table-helpers.js";
import { getLanceHeraldById } from "./lance-herald-descriptors.js";

export type DeckStage =
  | "RESTING"
  | "SHUFFLING"
  | "CUTTING"
  | "CUT_RETURNING"
  | "DEALING"
  | "PASSING_CORRIDO";

export type CenterTransitionTone = "ivory" | "brass" | "terracotta";

export interface CenterTransitionNotice {
  readonly key: string;
  readonly title: string;
  readonly subtitle: string;
  readonly tone: CenterTransitionTone;
  readonly heraldLance?: LanceId | undefined;
}

export interface FlyingDealCard {
  readonly id: string;
  readonly fromSeat: SeatIndex;
  readonly toSeat: SeatIndex;
  readonly durationMs: number;
}

export interface FlyingDiscardBatch {
  readonly id: string;
  readonly fromSeat: SeatIndex;
  readonly count: number;
  readonly durationMs: number;
}

export type ConcealedSlotTuple = readonly [boolean, boolean, boolean, boolean];
export type SeatNullableBoolMap = Readonly<Record<SeatIndex, boolean | null>>;

export interface ChoreographyStep {
  readonly durationMs: number;
  readonly deckStage: DeckStage;
  readonly dealerSeat: SeatIndex;
  readonly cutterSeat: SeatIndex;
  readonly deckLeftOfSeat: SeatIndex;
  readonly landedSeatCounts: Readonly<Record<SeatIndex, number>>;
  readonly viewerConcealedSlots: ConcealedSlotTuple;
  readonly viewerFaceDownSlots?: ConcealedSlotTuple | undefined;
  readonly flyingDealCard: FlyingDealCard | null;
  readonly centerNotice: CenterTransitionNotice | null;
  readonly speechOverrides: Partial<Readonly<Record<SeatIndex, SpeechDescriptor>>> | null;
  readonly suppressEventSpeech: boolean;
  readonly holdShowdown: boolean;
  readonly revealRivalHands?: boolean | undefined;
  readonly presentedPhase?: MatchPhase | undefined;
  readonly presentedActiveSeat?: SeatIndex | null | undefined;
  readonly hideCurrentBetting?: boolean | undefined;
  readonly presentedParesDeclarations?: SeatNullableBoolMap | undefined;
  readonly presentedJuegoDeclarations?: SeatNullableBoolMap | undefined;
  readonly presentedCompletedLances?:
    | Partial<Readonly<Record<LanceId, CompletedLanceRecord>>>
    | undefined;
  readonly autoDeclarationCue?: "YES" | "NO" | undefined;
}

export const ALL_SLOTS_VISIBLE: ConcealedSlotTuple = [false, false, false, false];
export const ALL_SLOTS_CONCEALED: ConcealedSlotTuple = [true, true, true, true];
export const HIDDEN_DECLARATIONS_MAP: SeatNullableBoolMap = {
  0: null,
  1: null,
  2: null,
  3: null,
};

export function isShowdownPhase(phase: MatchPhase): boolean {
  return (
    phase === "HAND_SHOWDOWN" ||
    phase === "ORDAGO_SHOWDOWN" ||
    phase === "GAME_FINISHED" ||
    phase === "MATCH_FINISHED"
  );
}

/**
 * In traditional Mus, the Postre leaves the deck to their right (= physical left of Mano).
 * During Mus corrido y sin señas, the deck advances to the physical left of the active speaker.
 */
export function resolveRestingDeckLeftOfSeat(
  phase: MatchPhase,
  hand: PublicHandView
): SeatIndex {
  if (hand.musCorridoActive && phase === "SPEAK_MUS" && hand.activeSeat !== null) {
    return hand.activeSeat;
  }
  return hand.manoSeat;
}

export function computeTableSubmittedDiscardsCount(
  phase: MatchPhase,
  hand: PublicHandView
): number {
  if (phase !== "DISCARD") return 0;
  return (
    (hand.seatStatuses[0].pendingDiscardCount ?? 0) +
    (hand.seatStatuses[1].pendingDiscardCount ?? 0) +
    (hand.seatStatuses[2].pendingDiscardCount ?? 0) +
    (hand.seatStatuses[3].pendingDiscardCount ?? 0)
  );
}

export function makeConcealedAfterCount(visibleCount: number): ConcealedSlotTuple {
  return [
    0 >= visibleCount,
    1 >= visibleCount,
    2 >= visibleCount,
    3 >= visibleCount,
  ];
}

export function buildLanceOmittedNotice(
  ev: Extract<EngineDomainEvent, { readonly type: "LANCE_OMITTED" }>,
  epoch: number,
  idx: number
): CenterTransitionNotice {
  const key = `omit-${epoch}-${idx}-${ev.lance}`;
  if (ev.lance === "PARES") {
    return ev.reason === "NONE_ELIGIBLE"
      ? {
          key,
          title: "Sin pares en la mesa",
          subtitle: "Nadie lleva pares, pasamos al Juego",
          tone: "ivory",
        }
      : {
          key,
          title: "Solo una pareja lleva Pares",
          subtitle: "Sin apuesta, se apuntarán al cierre",
          tone: "brass",
        };
  }
  if (ev.reason === "NONE_ELIGIBLE") {
    const puntoHerald = getLanceHeraldById("PUNTO");
    return {
      key,
      title: puntoHerald.title,
      subtitle: puntoHerald.subtitle,
      tone: "brass",
      heraldLance: "PUNTO",
    };
  }
  return {
    key,
    title: "Solo una pareja lleva Juego",
    subtitle: "Sin disputa, vamos al recuento",
    tone: "brass",
  };
}

export function filterEventsForCurrentLanceSpeech(
  events: readonly EngineDomainEvent[],
  hasCompletedCeremonySteps: boolean
): readonly EngineDomainEvent[] {
  if (events.length === 0) {
    return events;
  }
  const withoutAutoDeclarations = events.filter(
    (ev) =>
      ev.type !== "PARES_DECLARED" &&
      ev.type !== "JUEGO_DECLARED" &&
      ev.type !== "DISCARD_SUBMITTED"
  );
  if (!hasCompletedCeremonySteps) {
    return withoutAutoDeclarations;
  }
  let lastLanceTransitionIdx = -1;
  for (let i = 0; i < withoutAutoDeclarations.length; i += 1) {
    const ev = withoutAutoDeclarations[i];
    if (
      ev?.type === "PHASE_CHANGED" &&
      ev.from.startsWith("LANCE_") &&
      (ev.to.startsWith("LANCE_") || isShowdownPhase(ev.to))
    ) {
      lastLanceTransitionIdx = i;
    }
  }
  return lastLanceTransitionIdx >= 0
    ? withoutAutoDeclarations.slice(lastLanceTransitionIdx + 1)
    : withoutAutoDeclarations;
}
