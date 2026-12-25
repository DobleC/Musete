import { useEffect, useRef, useState } from "react";
import {
  SEATS,
  getCutterSeat,
  getDealerSeat,
  type CompletedLanceRecord,
  type EngineDomainEvent,
  type LanceBettingState,
  type LanceId,
  type MatchPhase,
  type SeatIndex,
} from "@musete/mus-engine";
import type { PublicPlayerView } from "@musete/shared-protocol";
import { soundEffects } from "../audio/sound-effects.js";
import {
  getLatestSpeechDescriptorForSeat,
  type SpeechDescriptor,
} from "../components/table/table-helpers.js";
import type { AnimationSpeed } from "../store/use-ui-preferences-store.js";
import { buildChoreographySteps } from "./table-presentation-plan.js";
import { useDiscardAnimations } from "./useDiscardAnimations.js";
import {
  ALL_SLOTS_VISIBLE,
  HIDDEN_DECLARATIONS_MAP,
  computeTableSubmittedDiscardsCount,
  filterEventsForCurrentLanceSpeech,
  isShowdownPhase,
  resolveRestingDeckLeftOfSeat,
  type CenterTransitionNotice,
  type ChoreographyStep,
  type ConcealedSlotTuple,
  type DeckStage,
  type FlyingDealCard,
  type FlyingDiscardBatch,
  type SeatNullableBoolMap,
} from "./table-presentation-types.js";

export type {
  CenterTransitionNotice,
  CenterTransitionTone,
  ConcealedSlotTuple,
  DeckStage,
  FlyingDealCard,
  FlyingDiscardBatch,
  SeatNullableBoolMap,
} from "./table-presentation-types.js";

export interface TablePresentationState {
  readonly deckStage: DeckStage;
  readonly dealerSeat: SeatIndex;
  readonly cutterSeat: SeatIndex;
  readonly deckLeftOfSeat: SeatIndex;
  readonly landedSeatCounts: Readonly<Record<SeatIndex, number>>;
  readonly viewerConcealedSlots: ConcealedSlotTuple;
  readonly viewerFaceDownSlots: ConcealedSlotTuple;
  readonly flyingDealCard: FlyingDealCard | null;
  readonly flyingDiscards: readonly FlyingDiscardBatch[];
  readonly tableSubmittedDiscardsCount: number;
  readonly centerTransitionNotice: CenterTransitionNotice | null;
  readonly seatSpeeches: Readonly<Record<SeatIndex, SpeechDescriptor | null>>;
  readonly showdownGateOpen: boolean;
  readonly revealRivalHands: boolean;
  readonly isChoreographyActive: boolean;
  readonly presentedPhase: MatchPhase;
  readonly presentedActiveSeat: SeatIndex | null;
  readonly presentedCurrentBetting: LanceBettingState | null;
  readonly presentedCompletedLances: Partial<Readonly<Record<LanceId, CompletedLanceRecord>>>;
  readonly presentedParesDeclarations: SeatNullableBoolMap;
  readonly presentedJuegoDeclarations: SeatNullableBoolMap;
}

interface TimelineCursor {
  readonly eventsRef: readonly EngineDomainEvent[];
  readonly speed: AnimationSpeed;
  readonly epoch: number;
  readonly steps: readonly ChoreographyStep[];
  readonly stepIndex: number;
}

function createInitialCursor(
  playerView: PublicPlayerView | null,
  recentEvents: readonly EngineDomainEvent[],
  speed: AnimationSpeed
): TimelineCursor {
  const hasInitialHandDealt = recentEvents.some((e) => e.type === "HAND_DEALT");
  const steps =
    playerView && hasInitialHandDealt
      ? buildChoreographySteps(playerView, recentEvents, speed, 1)
      : [];
  return { eventsRef: recentEvents, speed, epoch: 1, steps, stepIndex: 0 };
}

export function useTablePresentation(
  playerView: PublicPlayerView | null,
  recentEvents: readonly EngineDomainEvent[],
  animationSpeed: AnimationSpeed
): TablePresentationState {
  const [cursor, setCursor] = useState<TimelineCursor>(() =>
    createInitialCursor(playerView, recentEvents, animationSpeed)
  );
  const playedAutoCueKeyRef = useRef<string>("");

  let activeCursor = cursor;
  if (cursor.eventsRef !== recentEvents || cursor.speed !== animationSpeed) {
    const isNewEventBatch = cursor.eventsRef !== recentEvents;
    const nextEpoch = isNewEventBatch ? cursor.epoch + 1 : cursor.epoch;
    const nextSteps =
      playerView && isNewEventBatch && animationSpeed !== "OFF"
        ? buildChoreographySteps(playerView, recentEvents, animationSpeed, nextEpoch)
        : [];
    activeCursor = {
      eventsRef: recentEvents,
      speed: animationSpeed,
      epoch: nextEpoch,
      steps: nextSteps,
      stepIndex: 0,
    };
    setCursor(activeCursor);
  }

  const { flyingDiscards, discardSpeeches } = useDiscardAnimations(
    playerView,
    recentEvents,
    animationSpeed,
    activeCursor.epoch
  );

  const currentStep = activeCursor.steps[activeCursor.stepIndex] ?? null;

  useEffect(() => {
    if (activeCursor.steps.length === 0) return undefined;
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    let elapsedMs = 0;

    activeCursor.steps.forEach((step, idx) => {
      elapsedMs += Math.max(0, step.durationMs);
      timers.push(
        setTimeout(() => {
          setCursor((prev) =>
            prev.epoch === activeCursor.epoch ? { ...prev, stepIndex: idx + 1 } : prev
          );
        }, elapsedMs)
      );
    });

    return () => {
      for (const t of timers) clearTimeout(t);
    };
  }, [activeCursor.epoch, activeCursor.steps]);

  useEffect(() => {
    const cue = currentStep?.autoDeclarationCue;
    if (!cue || animationSpeed === "OFF") return;
    const cueKey = `${activeCursor.epoch}-${activeCursor.stepIndex}`;
    if (playedAutoCueKeyRef.current === cueKey) return;
    playedAutoCueKeyRef.current = cueKey;
    soundEffects.playCue(cue === "YES" ? "VOICE_BET_COINS" : "VOICE_PASO_MUS");
  }, [activeCursor.epoch, activeCursor.stepIndex, animationSpeed, currentStep?.autoDeclarationCue]);

  const hand = playerView?.hand ?? null;
  if (!playerView || !hand) {
    return {
      deckStage: "RESTING",
      dealerSeat: 3,
      cutterSeat: 2,
      deckLeftOfSeat: 0,
      landedSeatCounts: { 0: 0, 1: 0, 2: 0, 3: 0 },
      viewerConcealedSlots: ALL_SLOTS_VISIBLE,
      viewerFaceDownSlots: ALL_SLOTS_VISIBLE,
      flyingDealCard: null,
      flyingDiscards: [],
      tableSubmittedDiscardsCount: 0,
      centerTransitionNotice: null,
      seatSpeeches: { 0: null, 1: null, 2: null, 3: null },
      showdownGateOpen: false,
      revealRivalHands: false,
      isChoreographyActive: false,
      presentedPhase: playerView?.phase ?? "LOBBY",
      presentedActiveSeat: null,
      presentedCurrentBetting: null,
      presentedCompletedLances: {},
      presentedParesDeclarations: HIDDEN_DECLARATIONS_MAP,
      presentedJuegoDeclarations: HIDDEN_DECLARATIONS_MAP,
    };
  }

  const settledDealer = getDealerSeat(hand.manoSeat);
  const settledCutter = getCutterSeat(settledDealer);
  const settledDeckLeftOf = resolveRestingDeckLeftOfSeat(playerView.phase, hand);
  const settledCounts: Readonly<Record<SeatIndex, number>> = {
    0: hand.seatStatuses[0].cardCount,
    1: hand.seatStatuses[1].cardCount,
    2: hand.seatStatuses[2].cardCount,
    3: hand.seatStatuses[3].cardCount,
  };

  const seatSpeeches: Record<SeatIndex, SpeechDescriptor | null> = { 0: null, 1: null, 2: null, 3: null };
  const hasCompletedCeremonySteps = currentStep === null && activeCursor.steps.length > 0;
  const speechEvents = filterEventsForCurrentLanceSpeech(recentEvents, hasCompletedCeremonySteps);

  for (const s of SEATS) {
    const override = currentStep?.speechOverrides?.[s];
    const discardSpeech = discardSpeeches[s];
    if (override) {
      seatSpeeches[s] = override;
    } else if (discardSpeech) {
      seatSpeeches[s] = discardSpeech;
    } else if (!currentStep?.suppressEventSpeech) {
      seatSpeeches[s] = getLatestSpeechDescriptorForSeat(speechEvents, s, {
        currentBetting: hand.currentBetting,
        epoch: activeCursor.epoch,
      });
    }
  }

  const hasShowdownReady = isShowdownPhase(playerView.phase) && hand.showdown !== null;
  const showdownGateOpen = hasShowdownReady && !(currentStep?.holdShowdown ?? false);
  const revealRivalHands =
    showdownGateOpen || (hasShowdownReady && Boolean(currentStep?.revealRivalHands));
  const isChoreographyActive = currentStep !== null && currentStep.deckStage !== "PASSING_CORRIDO";

  const presentedPhase = currentStep?.presentedPhase ?? playerView.phase;
  const presentedActiveSeat =
    currentStep?.presentedActiveSeat !== undefined ? currentStep.presentedActiveSeat : hand.activeSeat;
  const presentedCurrentBetting = currentStep?.hideCurrentBetting ? null : hand.currentBetting;
  const presentedCompletedLances = currentStep?.presentedCompletedLances ?? hand.completedLances;
  const presentedParesDeclarations: SeatNullableBoolMap =
    currentStep?.presentedParesDeclarations ?? (hand.paresDeclarations ?? HIDDEN_DECLARATIONS_MAP);
  const presentedJuegoDeclarations: SeatNullableBoolMap =
    currentStep?.presentedJuegoDeclarations ?? (hand.juegoDeclarations ?? HIDDEN_DECLARATIONS_MAP);

  return {
    deckStage: currentStep?.deckStage ?? "RESTING",
    dealerSeat: currentStep?.dealerSeat ?? settledDealer,
    cutterSeat: currentStep?.cutterSeat ?? settledCutter,
    deckLeftOfSeat: currentStep?.deckLeftOfSeat ?? settledDeckLeftOf,
    landedSeatCounts: currentStep?.landedSeatCounts ?? settledCounts,
    viewerConcealedSlots: currentStep?.viewerConcealedSlots ?? ALL_SLOTS_VISIBLE,
    viewerFaceDownSlots: currentStep?.viewerFaceDownSlots ?? ALL_SLOTS_VISIBLE,
    flyingDealCard: currentStep?.flyingDealCard ?? null,
    flyingDiscards,
    tableSubmittedDiscardsCount: computeTableSubmittedDiscardsCount(playerView.phase, hand),
    centerTransitionNotice: currentStep?.centerNotice ?? null,
    seatSpeeches,
    showdownGateOpen,
    revealRivalHands,
    isChoreographyActive,
    presentedPhase,
    presentedActiveSeat,
    presentedCurrentBetting,
    presentedCompletedLances,
    presentedParesDeclarations,
    presentedJuegoDeclarations,
  };
}
