import type { Card, CardId, PlayerHand } from "../types/cards.types.js";
import type { EngineDomainEvent, EngineResult } from "../types/actions.types.js";
import { SEATS, type MatchState, type SeatIndex, type SeatMap } from "../types/state.types.js";
import { drawCardsWithRecycle256, toPlayerHand } from "../core/deck.js";
import { resolveMatchRngState } from "../core/prng-256.js";
import { getDealerSeat, getSpeakingOrder, nextSeat } from "../core/turn-order.js";
import { isPereteCards } from "../evaluators/hand-names.js";

export function handleSubmitDiscard(
  state: MatchState,
  seat: SeatIndex,
  cardIds: readonly CardId[]
): EngineResult {
  if (state.phase !== "DISCARD" || !state.hand) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: `Cannot discard during phase ${state.phase}`,
    };
  }

  const hand = state.hand;
  if (hand.pendingDiscards[seat] !== null) {
    return {
      ok: false,
      errorCode: "ALREADY_DISCARDED",
      message: `Seat ${seat} has already submitted discards for this round`,
    };
  }

  const allowZeroDiscard = hand.pereteForcedMus === true;
  const minDiscardCount = allowZeroDiscard ? 0 : 1;
  if (cardIds.length < minDiscardCount || cardIds.length > 4) {
    return {
      ok: false,
      errorCode: "INVALID_DISCARD_COUNT",
      message: `Must discard between ${minDiscardCount} and 4 cards, received ${cardIds.length}`,
    };
  }

  const uniqueIds = new Set(cardIds);
  if (uniqueIds.size !== cardIds.length) {
    return {
      ok: false,
      errorCode: "DUPLICATE_DISCARD_CARD",
      message: "Duplicate card IDs in discard selection",
    };
  }

  const playerHandIds = new Set(hand.hands[seat].map((c) => c.id));
  for (const id of cardIds) {
    if (!playerHandIds.has(id)) {
      return {
        ok: false,
        errorCode: "CARD_NOT_IN_HAND",
        message: `Card ${id} does not belong to seat ${seat}`,
      };
    }
  }

  const nextPending = { ...hand.pendingDiscards, [seat]: [...cardIds] };
  const submittedEvent: EngineDomainEvent = {
    type: "DISCARD_SUBMITTED",
    seat,
    count: cardIds.length,
  };

  if (SEATS.some((s) => nextPending[s] === null)) {
    return {
      ok: true,
      state: {
        ...state,
        hand: {
          ...hand,
          pendingDiscards: nextPending,
          activeSeat: null,
        },
      },
      events: [submittedEvent],
    };
  }

  // All 4 seats have placed their discards face-down; deal replacements strictly Mano -> Postre
  const order = getSpeakingOrder(hand.manoSeat);
  const currentRoundDiscards: Card[] = [];
  let workingDrawPile = [...hand.drawPile];
  let workingPrevDiscards = [...hand.previousDiscards];
  let workingRngState = resolveMatchRngState(state.rngSeed, state.rngState);
  let recycledAny = false;

  const updatedHands: Record<SeatIndex, PlayerHand> = { ...hand.hands };
  const counts: Record<SeatIndex, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

  for (const s of order) {
    const discardedIds = new Set(nextPending[s] ?? []);
    const currentCards = hand.hands[s];
    const keptCards: Card[] = [];

    for (const card of currentCards) {
      if (discardedIds.has(card.id)) {
        currentRoundDiscards.push(card);
      } else {
        keptCards.push(card);
      }
    }

    const needed = 4 - keptCards.length;
    counts[s] = needed;

    if (needed === 0) {
      updatedHands[s] = toPlayerHand(keptCards);
      continue;
    }

    const drawStep = drawCardsWithRecycle256(
      workingDrawPile,
      workingPrevDiscards,
      needed,
      workingRngState
    );
    workingDrawPile = drawStep.nextDrawPile;
    workingPrevDiscards = drawStep.nextPreviousDiscards;
    workingRngState = drawStep.nextState;
    if (drawStep.recycled) recycledAny = true;

    updatedHands[s] = toPlayerHand([...keptCards, ...drawStep.drawn]);
  }

  const finalPreviousDiscards = [...workingPrevDiscards, ...currentRoundDiscards];
  const nextHandsMap: SeatMap<PlayerHand> = updatedHands;
  const dealerSeat = getDealerSeat(hand.manoSeat);
  const nextManoSeat = hand.musCorridoActive ? nextSeat(hand.manoSeat) : hand.manoSeat;
  const pereteSeats = state.config.enablePerete
    ? getSpeakingOrder(nextManoSeat).filter((s) => isPereteCards(nextHandsMap[s]))
    : [];
  const firstSpeaker = pereteSeats[0] ?? nextManoSeat;

  const events: EngineDomainEvent[] = [
    submittedEvent,
    { type: "DISCARD_COMPLETED", counts, recycledDeck: recycledAny, dealerSeat },
  ];
  if (pereteSeats.length > 0) {
    events.push({ type: "PERETE_FORCED_MUS", seats: pereteSeats });
  }
  events.push({ type: "PHASE_CHANGED", from: "DISCARD", to: "SPEAK_MUS" });

  return {
    ok: true,
    state: {
      ...state,
      phase: "SPEAK_MUS",
      rngSeed: workingRngState[0] | 0,
      rngState: workingRngState,
      lastSignal: null,
      hand: {
        ...hand,
        manoSeat: nextManoSeat,
        discardRoundCount: hand.discardRoundCount + 1,
        peretePrioritySeats: pereteSeats,
        pereteForcedMus: false,
        drawPile: workingDrawPile,
        previousDiscards: finalPreviousDiscards,
        hands: nextHandsMap,
        musResponses: { 0: null, 1: null, 2: null, 3: null },
        pendingDiscards: { 0: null, 1: null, 2: null, 3: null },
        activeSeat: firstSpeaker,
      },
    },
    events,
  };
}
