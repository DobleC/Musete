import {
  getSpeakingOrder,
  type CompletedLanceRecord,
  type EngineDomainEvent,
  type LanceId,
  type MatchPhase,
  type SeatIndex,
} from "@musete/mus-engine";
import type { PublicHandView } from "@musete/shared-protocol";
import type { SpeechDescriptor } from "../components/table/table-helpers.js";
import type { AnimationSpeed } from "../store/use-ui-preferences-store.js";
import { getLanceHeraldById } from "./lance-herald-descriptors.js";
import {
  DECLARATION_CONTESTED_SETTLE_MS,
  DECLARATION_TURN_DELAY_MS,
  DECLARATION_VOICE_HOLD_MS,
  LANCE_OMITTED_PAUSE_MS,
  scaleCenterNoticeDurationMs,
  scaleDurationMs,
} from "./presentation-timing.js";
import {
  ALL_SLOTS_VISIBLE,
  HIDDEN_DECLARATIONS_MAP,
  buildLanceOmittedNotice,
  type ChoreographyStep,
  type SeatNullableBoolMap,
} from "./table-presentation-types.js";

export type StepBase = Pick<
  ChoreographyStep,
  | "dealerSeat"
  | "cutterSeat"
  | "deckLeftOfSeat"
  | "landedSeatCounts"
  | "holdShowdown"
>;

export function makeStep(
  base: StepBase,
  overrides: Partial<ChoreographyStep> & { readonly durationMs: number }
): ChoreographyStep {
  return {
    deckStage: "RESTING",
    viewerConcealedSlots: ALL_SLOTS_VISIBLE,
    flyingDealCard: null,
    centerNotice: null,
    speechOverrides: null,
    suppressEventSpeech: false,
    ...base,
    ...overrides,
  };
}

export function omitLances(
  completed: Partial<Readonly<Record<LanceId, CompletedLanceRecord>>>,
  toHide: readonly LanceId[]
): Partial<Readonly<Record<LanceId, CompletedLanceRecord>>> {
  const copy: Partial<Record<LanceId, CompletedLanceRecord>> = { ...completed };
  for (const l of toHide) delete copy[l];
  return copy;
}

function resolveSeatDeclarationValue(
  hand: PublicHandView,
  recentEvents: readonly EngineDomainEvent[],
  declKind: "PARES" | "JUEGO",
  seat: SeatIndex
): boolean {
  if (declKind === "PARES") {
    const ev = recentEvents.find(
      (e) => e.type === "PARES_DECLARED" && e.seat === seat
    );
    return ev?.type === "PARES_DECLARED"
      ? ev.hasPares
      : Boolean(hand.paresDeclarations?.[seat]);
  }
  const ev = recentEvents.find(
    (e) => e.type === "JUEGO_DECLARED" && e.seat === seat
  );
  return ev?.type === "JUEGO_DECLARED"
    ? ev.hasJuego
    : Boolean(hand.juegoDeclarations?.[seat]);
}

export function appendOneByOneDeclarationRound(
  steps: ChoreographyStep[],
  params: {
    readonly base: StepBase;
    readonly hand: PublicHandView;
    readonly recentEvents: readonly EngineDomainEvent[];
    readonly declKind: "PARES" | "JUEGO";
    readonly omittedEvent:
      | Extract<EngineDomainEvent, { readonly type: "LANCE_OMITTED" }>
      | undefined;
    readonly speed: AnimationSpeed;
    readonly epoch: number;
    readonly omitIdx: number;
    readonly finalPhase: MatchPhase;
  }
): void {
  const {
    base,
    hand,
    recentEvents,
    declKind,
    omittedEvent,
    speed,
    epoch,
    omitIdx,
    finalPhase,
  } = params;

  const order = getSpeakingOrder(hand.manoSeat);
  const turnDelayMs = scaleDurationMs(DECLARATION_TURN_DELAY_MS, speed);
  const voiceHoldMs = scaleDurationMs(DECLARATION_VOICE_HOLD_MS, speed);
  const isPares = declKind === "PARES";
  const roundPhase: MatchPhase = isPares ? "LANCE_PARES" : "LANCE_JUEGO";
  const herald = getLanceHeraldById(declKind);

  const hiddenLances = omitLances(
    hand.completedLances,
    isPares ? ["PARES", "JUEGO"] : ["JUEGO"]
  );
  const fixedParesMap: SeatNullableBoolMap =
    hand.paresDeclarations ?? HIDDEN_DECLARATIONS_MAP;
  const progressiveDecls: Record<SeatIndex, boolean | null> = {
    0: null,
    1: null,
    2: null,
    3: null,
  };
  const accumSpeech: Partial<Record<SeatIndex, SpeechDescriptor>> = {};

  for (const seat of order) {
    const hasIt = resolveSeatDeclarationValue(hand, recentEvents, declKind, seat);
    const declBefore: SeatNullableBoolMap = { ...progressiveDecls };

    if (turnDelayMs > 0) {
      steps.push(
        makeStep(base, {
          durationMs: turnDelayMs,
          centerNotice: null,
          speechOverrides: { ...accumSpeech },
          suppressEventSpeech: true,
          presentedPhase: roundPhase,
          presentedActiveSeat: seat,
          hideCurrentBetting: true,
          presentedParesDeclarations: isPares ? declBefore : fixedParesMap,
          presentedJuegoDeclarations: isPares ? HIDDEN_DECLARATIONS_MAP : declBefore,
          presentedCompletedLances: hiddenLances,
        })
      );
    }

    progressiveDecls[seat] = hasIt;
    accumSpeech[seat] = {
      text: `${isPares ? "Pares" : "Juego"}: ${hasIt ? "Sí" : "No"}`,
      tone: hasIt ? "brass" : "ivory",
      key: `decl-${epoch}-${declKind}-${seat}`,
    };
    const declAfter: SeatNullableBoolMap = { ...progressiveDecls };

    if (voiceHoldMs > 0) {
      steps.push(
        makeStep(base, {
          durationMs: voiceHoldMs,
          centerNotice: null,
          speechOverrides: { ...accumSpeech },
          suppressEventSpeech: true,
          presentedPhase: roundPhase,
          presentedActiveSeat: seat,
          hideCurrentBetting: true,
          presentedParesDeclarations: isPares ? declAfter : fixedParesMap,
          presentedJuegoDeclarations: isPares ? HIDDEN_DECLARATIONS_MAP : declAfter,
          presentedCompletedLances: hiddenLances,
          autoDeclarationCue: hasIt ? "YES" : "NO",
        })
      );
    }
  }

  const allRevealed: SeatNullableBoolMap = { ...progressiveDecls };
  if (omittedEvent) {
    const omittedNotice = buildLanceOmittedNotice(omittedEvent, epoch, omitIdx);
    const isPuntoTransition = !isPares && omittedEvent.nextTarget === "PUNTO";
    steps.push(
      makeStep(base, {
        durationMs: scaleCenterNoticeDurationMs(LANCE_OMITTED_PAUSE_MS, speed),
        centerNotice: omittedNotice,
        speechOverrides: { ...accumSpeech },
        suppressEventSpeech: true,
        presentedPhase: isPuntoTransition ? "LANCE_PUNTO" : roundPhase,
        presentedActiveSeat: isPuntoTransition ? hand.activeSeat : null,
        hideCurrentBetting: true,
        presentedParesDeclarations: isPares ? allRevealed : fixedParesMap,
        presentedJuegoDeclarations: isPares ? HIDDEN_DECLARATIONS_MAP : allRevealed,
        presentedCompletedLances: isPares
          ? omitLances(hand.completedLances, ["JUEGO"])
          : hand.completedLances,
      })
    );
    return;
  }

  steps.push(
    makeStep(base, {
      durationMs: scaleCenterNoticeDurationMs(DECLARATION_CONTESTED_SETTLE_MS, speed),
      centerNotice: {
        key: `herald-${epoch}-${declKind}`,
        title: herald.title,
        subtitle: herald.subtitle,
        tone: "brass",
        heraldLance: declKind,
      },
      speechOverrides: { ...accumSpeech },
      suppressEventSpeech: true,
      presentedPhase: finalPhase,
      presentedActiveSeat: hand.activeSeat,
      hideCurrentBetting: true,
      presentedParesDeclarations: isPares ? allRevealed : fixedParesMap,
      presentedJuegoDeclarations: isPares ? HIDDEN_DECLARATIONS_MAP : allRevealed,
      presentedCompletedLances: hand.completedLances,
    })
  );
}
