import {
  getCutterSeat,
  getDealerSeat,
  getSpeakingOrder,
  nextSeat,
  type EngineDomainEvent,
  type SeatIndex,
} from "@musete/mus-engine";
import type { PublicPlayerView } from "@musete/shared-protocol";
import type { AnimationSpeed } from "../store/use-ui-preferences-store.js";
import {
  CORRIDO_DECK_SLIDE_MS,
  CUT_AT_CUTTER_MS,
  CUT_MS,
  DEAL_CARD_FLIGHT_MS,
  DEAL_CARD_STAGGER_MS,
  DEAL_REVEAL_FLIP_MS,
  REPLENISH_CARD_STAGGER_MS,
  SHUFFLE_MS,
  scaleDurationMs,
} from "./presentation-timing.js";
import {
  ALL_SLOTS_CONCEALED,
  isShowdownPhase,
  makeConcealedAfterCount,
  resolveRestingDeckLeftOfSeat,
  type ChoreographyStep,
  type ConcealedSlotTuple,
} from "./table-presentation-types.js";
import { appendTransitionBeats, makeStep } from "./table-transition-beats.js";

function appendDeliverySequence(
  steps: ChoreographyStep[],
  params: {
    readonly deliveries: readonly SeatIndex[];
    readonly dealer: SeatIndex;
    readonly cutter: SeatIndex;
    readonly deckLeftOfSeat: SeatIndex;
    readonly viewerSeat: SeatIndex;
    readonly initialCounts: Record<SeatIndex, number>;
    readonly staggerMs: number;
    readonly flightMs: number;
    readonly flipMs: number;
    readonly faceDownMask: ConcealedSlotTuple;
    readonly prefix: string;
    readonly holdShowdown: boolean;
  }
): void {
  const counts: Record<SeatIndex, number> = { ...params.initialCounts };

  params.deliveries.forEach((toSeat, idx) => {
    steps.push(
      makeStep(
        {
          dealerSeat: params.dealer,
          cutterSeat: params.cutter,
          deckLeftOfSeat: params.deckLeftOfSeat,
          landedSeatCounts: { ...counts },
          holdShowdown: params.holdShowdown,
        },
        {
          durationMs: params.staggerMs,
          deckStage: "DEALING",
          viewerConcealedSlots: makeConcealedAfterCount(counts[params.viewerSeat]),
          viewerFaceDownSlots: params.faceDownMask,
          flyingDealCard: {
            id: `${params.prefix}-${idx}`,
            fromSeat: params.dealer,
            toSeat,
            durationMs: params.flightMs,
          },
          suppressEventSpeech: true,
        }
      )
    );
    counts[toSeat] += 1;
  });

  steps.push(
    makeStep(
      {
        dealerSeat: params.dealer,
        cutterSeat: params.cutter,
        deckLeftOfSeat: params.deckLeftOfSeat,
        landedSeatCounts: { ...counts },
        holdShowdown: params.holdShowdown,
      },
      {
        durationMs: params.flightMs,
        deckStage: "DEALING",
        viewerFaceDownSlots: params.faceDownMask,
        suppressEventSpeech: true,
      }
    )
  );

  if (params.flipMs > 0) {
    steps.push(
      makeStep(
        {
          dealerSeat: params.dealer,
          cutterSeat: params.cutter,
          deckLeftOfSeat: params.deckLeftOfSeat,
          landedSeatCounts: { ...counts },
          holdShowdown: params.holdShowdown,
        },
        {
          durationMs: params.flipMs,
          deckStage: "RESTING",
          suppressEventSpeech: true,
        }
      )
    );
  }
}

export function buildChoreographySteps(
  playerView: PublicPlayerView,
  recentEvents: readonly EngineDomainEvent[],
  speed: AnimationSpeed,
  epoch: number
): readonly ChoreographyStep[] {
  const hand = playerView.hand;
  if (!hand || speed === "OFF" || recentEvents.length === 0) return [];

  const viewerSeat = playerView.viewerSeat;
  const settledDealer = getDealerSeat(hand.manoSeat);
  const settledCutter = getCutterSeat(settledDealer);
  const settledDeckLeftOf = resolveRestingDeckLeftOfSeat(playerView.phase, hand);
  const settledCounts: Readonly<Record<SeatIndex, number>> = {
    0: hand.seatStatuses[0].cardCount,
    1: hand.seatStatuses[1].cardCount,
    2: hand.seatStatuses[2].cardCount,
    3: hand.seatStatuses[3].cardCount,
  };
  const holdShowdown = isShowdownPhase(playerView.phase) && hand.showdown !== null;
  const base = {
    dealerSeat: settledDealer,
    cutterSeat: settledCutter,
    deckLeftOfSeat: settledDeckLeftOf,
    landedSeatCounts: settledCounts,
    holdShowdown,
  };
  const steps: ChoreographyStep[] = [];

  const dealtEv = recentEvents.find((e) => e.type === "HAND_DEALT");
  const replenishEv = recentEvents.find((e) => e.type === "DISCARD_COMPLETED");

  if (dealtEv) {
    const dealer = dealtEv.dealerSeat;
    const cutter = dealtEv.cutterSeat;
    const order = getSpeakingOrder(dealtEv.manoSeat);
    const emptyCounts: Record<SeatIndex, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const dealBase = {
      dealerSeat: dealer,
      cutterSeat: cutter,
      deckLeftOfSeat: settledDeckLeftOf,
      landedSeatCounts: emptyCounts,
      holdShowdown,
    };

    const totalCutMs = scaleDurationMs(CUT_MS, speed);
    const cutAtCutterMs = Math.min(totalCutMs, scaleDurationMs(CUT_AT_CUTTER_MS, speed));
    const cutReturningMs = Math.max(0, totalCutMs - cutAtCutterMs);

    steps.push(
      makeStep(dealBase, {
        durationMs: scaleDurationMs(SHUFFLE_MS, speed),
        deckStage: "SHUFFLING",
        viewerConcealedSlots: ALL_SLOTS_CONCEALED,
        viewerFaceDownSlots: ALL_SLOTS_CONCEALED,
        suppressEventSpeech: true,
      }),
      makeStep(dealBase, {
        durationMs: cutAtCutterMs,
        deckStage: "CUTTING",
        viewerConcealedSlots: ALL_SLOTS_CONCEALED,
        viewerFaceDownSlots: ALL_SLOTS_CONCEALED,
        suppressEventSpeech: true,
      })
    );
    if (cutReturningMs > 0) {
      steps.push(
        makeStep(dealBase, {
          durationMs: cutReturningMs,
          deckStage: "CUT_RETURNING",
          viewerConcealedSlots: ALL_SLOTS_CONCEALED,
          viewerFaceDownSlots: ALL_SLOTS_CONCEALED,
          suppressEventSpeech: true,
        })
      );
    }

    appendDeliverySequence(steps, {
      deliveries: Array.from({ length: 16 }, (_, idx) => order[idx % 4] ?? 0),
      dealer,
      cutter,
      deckLeftOfSeat: settledDeckLeftOf,
      viewerSeat,
      initialCounts: emptyCounts,
      staggerMs: scaleDurationMs(DEAL_CARD_STAGGER_MS, speed),
      flightMs: scaleDurationMs(DEAL_CARD_FLIGHT_MS, speed),
      flipMs: scaleDurationMs(DEAL_REVEAL_FLIP_MS, speed),
      faceDownMask: ALL_SLOTS_CONCEALED,
      prefix: `deal-${epoch}`,
      holdShowdown,
    });
  } else if (replenishEv) {
    const dealer = replenishEv.dealerSeat;
    const cutter = getCutterSeat(dealer);
    const order = getSpeakingOrder(nextSeat(dealer));
    const keptCounts: Record<SeatIndex, number> = {
      0: 4 - replenishEv.counts[0],
      1: 4 - replenishEv.counts[1],
      2: 4 - replenishEv.counts[2],
      3: 4 - replenishEv.counts[3],
    };

    const viewerReplenishMask = makeConcealedAfterCount(keptCounts[viewerSeat]);
    if (replenishEv.recycledDeck) {
      steps.push(
        makeStep(
          {
            dealerSeat: dealer,
            cutterSeat: cutter,
            deckLeftOfSeat: settledDeckLeftOf,
            landedSeatCounts: keptCounts,
            holdShowdown,
          },
          {
            durationMs: scaleDurationMs(Math.round(SHUFFLE_MS * 0.75), speed),
            deckStage: "SHUFFLING",
            viewerConcealedSlots: viewerReplenishMask,
            viewerFaceDownSlots: viewerReplenishMask,
            suppressEventSpeech: true,
          }
        )
      );
    }

    const deliveries: SeatIndex[] = [];
    for (const s of order) {
      for (let k = 0; k < replenishEv.counts[s]; k += 1) deliveries.push(s);
    }

    appendDeliverySequence(steps, {
      deliveries,
      dealer,
      cutter,
      deckLeftOfSeat: settledDeckLeftOf,
      viewerSeat,
      initialCounts: keptCounts,
      staggerMs: scaleDurationMs(REPLENISH_CARD_STAGGER_MS, speed),
      flightMs: scaleDurationMs(DEAL_CARD_FLIGHT_MS, speed),
      flipMs: scaleDurationMs(DEAL_REVEAL_FLIP_MS, speed),
      faceDownMask: viewerReplenishMask,
      prefix: `rep-${epoch}`,
      holdShowdown,
    });
  } else if (
    hand.musCorridoActive &&
    playerView.phase === "SPEAK_MUS" &&
    recentEvents.some((e) => e.type === "MUS_SPOKEN" && e.decision === "MUS")
  ) {
    steps.push(
      makeStep(base, {
        durationMs: scaleDurationMs(CORRIDO_DECK_SLIDE_MS, speed),
        deckStage: "PASSING_CORRIDO",
        holdShowdown: false,
      })
    );
  }

  appendTransitionBeats(steps, {
    playerView,
    hand,
    recentEvents,
    speed,
    epoch,
    base,
  });

  return steps;
}
