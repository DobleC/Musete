import type {
  EngineDomainEvent,
  EngineResult,
} from "../types/actions.types.js";
import type { HandState, MatchState, SeatIndex } from "../types/state.types.js";
import { createMusDeck, toPlayerHand } from "../core/deck.js";
import { resolveMatchRngState, shuffleCards256 } from "../core/prng-256.js";
import {
  getCutterSeat,
  getDealerSeat,
  getEligibleMusSpeakers,
  getSpeakingOrder,
} from "../core/turn-order.js";
import { isPereteCards } from "../evaluators/hand-names.js";
import { enterGrandeLance } from "./lance-declaration.js";

/**
 * Shuffles the 40-card Mus deck and deals 4 cards to each seat to start a hand.
 */
export function dealNewHand(
  state: MatchState,
  handNumber: number,
  manoSeat: SeatIndex,
  isInitialMusCorrido: boolean,
  events: EngineDomainEvent[]
): MatchState {
  const activeRngState = resolveMatchRngState(state.rngSeed, state.rngState);
  const { shuffled, nextState: nextRngState } = shuffleCards256(
    createMusDeck(),
    activeRngState
  );

  const hands = {
    0: toPlayerHand(shuffled.slice(0, 4)),
    1: toPlayerHand(shuffled.slice(4, 8)),
    2: toPlayerHand(shuffled.slice(8, 12)),
    3: toPlayerHand(shuffled.slice(12, 16)),
  };

  const drawPile = shuffled.slice(16);
  const dealerSeat = getDealerSeat(manoSeat);
  const cutterSeat = getCutterSeat(dealerSeat);

  events.push({
    type: "HAND_DEALT",
    handNumber,
    manoSeat,
    dealerSeat,
    cutterSeat,
    isMusCorrido: isInitialMusCorrido,
  });

  const pereteSeats = state.config.enablePerete
    ? getSpeakingOrder(manoSeat).filter((s) => isPereteCards(hands[s]))
    : [];
  const firstSpeaker = pereteSeats[0] ?? manoSeat;

  const handState: HandState = {
    handNumber,
    manoSeat,
    musCorridoActive: isInitialMusCorrido,
    signalsProhibited: isInitialMusCorrido,
    discardRoundCount: 0,
    peretePrioritySeats: pereteSeats,
    pereteForcedMus: false,
    drawPile,
    previousDiscards: [],
    hands,
    musResponses: { 0: null, 1: null, 2: null, 3: null },
    pendingDiscards: { 0: null, 1: null, 2: null, 3: null },
    paresDeclarations: null,
    juegoDeclarations: null,
    activeSeat: firstSpeaker,
    currentBetting: null,
    completedLances: {},
    showdown: null,
  };

  if (pereteSeats.length > 0) {
    events.push({ type: "PERETE_FORCED_MUS", seats: pereteSeats });
  }
  events.push({ type: "PHASE_CHANGED", from: state.phase, to: "SPEAK_MUS" });

  return {
    ...state,
    phase: "SPEAK_MUS",
    rngSeed: nextRngState[0] | 0,
    rngState: nextRngState,
    hand: handState,
    lastSignal: null,
  };
}

export function handleSpeakMus(
  state: MatchState,
  seat: SeatIndex,
  decision: "MUS" | "CORTAR_MUS"
): EngineResult {
  if (state.phase !== "SPEAK_MUS" || !state.hand) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: `Cannot speak Mus during phase ${state.phase}`,
    };
  }

  const hand = state.hand;
  const eligibleSpeakers = getEligibleMusSpeakers(
    hand.manoSeat,
    hand.musCorridoActive,
    hand.musResponses,
    hand.peretePrioritySeats
  );
  if (!eligibleSpeakers.includes(seat)) {
    return {
      ok: false,
      errorCode: "NOT_PLAYERS_TURN",
      message: `Expected one of [${eligibleSpeakers.join(", ")}] to speak Mus, got seat ${seat}`,
    };
  }

  const events: EngineDomainEvent[] = [{ type: "MUS_SPOKEN", seat, decision }];

  if (decision === "CORTAR_MUS") {
    const effectiveMano = hand.musCorridoActive ? seat : hand.manoSeat;
    const updatedState: MatchState = {
      ...state,
      nextInitialManoSeat: hand.musCorridoActive ? seat : state.nextInitialManoSeat,
      hand: {
        ...hand,
        manoSeat: effectiveMano,
        musCorridoActive: false,
        signalsProhibited: hand.signalsProhibited,
        peretePrioritySeats: [],
        pereteForcedMus: false,
        musResponses: { ...hand.musResponses, [seat]: "CORTAR_MUS" },
      },
    };
    const nextState = enterGrandeLance(updatedState, events, seat);
    return { ok: true, state: nextState, events };
  }

  const nextResponses = { ...hand.musResponses, [seat]: "MUS" as const };
  const isPereteHolder =
    state.config.enablePerete &&
    ((hand.peretePrioritySeats?.includes(seat) ?? false) ||
      isPereteCards(hand.hands[seat]));

  if (isPereteHolder) {
    events.push({ type: "PHASE_CHANGED", from: "SPEAK_MUS", to: "DISCARD" });
    return {
      ok: true,
      state: {
        ...state,
        phase: "DISCARD",
        hand: {
          ...hand,
          peretePrioritySeats: [],
          pereteForcedMus: true,
          musResponses: nextResponses,
          pendingDiscards: { 0: null, 1: null, 2: null, 3: null },
          activeSeat: null,
        },
      },
      events,
    };
  }

  const nextEligible = getEligibleMusSpeakers(
    hand.manoSeat,
    hand.musCorridoActive,
    nextResponses,
    hand.peretePrioritySeats
  );
  const nextSpeaker = nextEligible[0] ?? null;

  if (nextSpeaker !== null) {
    return {
      ok: true,
      state: {
        ...state,
        hand: {
          ...hand,
          musResponses: nextResponses,
          activeSeat: nextSpeaker,
        },
      },
      events,
    };
  }

  events.push({ type: "PHASE_CHANGED", from: "SPEAK_MUS", to: "DISCARD" });
  return {
    ok: true,
    state: {
      ...state,
      phase: "DISCARD",
      hand: {
        ...hand,
        peretePrioritySeats: [],
        pereteForcedMus: false,
        musResponses: nextResponses,
        pendingDiscards: { 0: null, 1: null, 2: null, 3: null },
        activeSeat: null,
      },
    },
    events,
  };
}
