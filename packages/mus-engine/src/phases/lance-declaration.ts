import type { EngineDomainEvent } from "../types/actions.types.js";
import type {
  CompletedLanceRecord,
  LanceBettingState,
  LanceId,
  MatchPhase,
  MatchState,
  SeatIndex,
  SeatMap,
} from "../types/state.types.js";
import {
  getSpeakingOrder,
  getTeamOfSeat,
  orderSeatsByMano,
} from "../core/turn-order.js";
import { evaluatePares } from "../evaluators/pares.js";
import { evaluateHandPoints } from "../evaluators/juego-punto.js";
import { settleHandShowdown } from "./scoring-settlement.js";

function createInitialBettingStateWithOrder(
  lance: LanceId,
  ordered: readonly SeatIndex[]
): LanceBettingState {
  const firstSeat = ordered[0];
  if (firstSeat === undefined) {
    throw new Error(`Cannot start betting on ${lance} with zero eligible seats`);
  }

  return {
    lance,
    eligibleSeats: ordered,
    activeSeat: firstSeat,
    status: "NO_BET",
    attackingTeam: null,
    defendingResponses: {},
    previousCommittedBet: 0,
    currentOffer: null,
    committedBet: 0,
    dejadaWinnerTeam: null,
    dejadaPointsAwarded: 0,
  };
}

export function createInitialBettingState(
  lance: LanceId,
  eligibleSeats: readonly SeatIndex[],
  manoSeat: SeatIndex
): LanceBettingState {
  return createInitialBettingStateWithOrder(
    lance,
    orderSeatsByMano(eligibleSeats, manoSeat)
  );
}

function transitionToContestedLance(
  state: MatchState,
  targetPhase: MatchPhase,
  lance: LanceId,
  eligibleSeats: readonly SeatIndex[],
  events: EngineDomainEvent[],
  preserveOrder = false
): MatchState {
  const hand = state.hand;
  if (!hand) return state;

  const betting = preserveOrder
    ? createInitialBettingStateWithOrder(lance, eligibleSeats)
    : createInitialBettingState(lance, eligibleSeats, hand.manoSeat);
  events.push({ type: "PHASE_CHANGED", from: state.phase, to: targetPhase });

  return {
    ...state,
    phase: targetPhase,
    hand: {
      ...hand,
      activeSeat: betting.activeSeat,
      currentBetting: betting,
    },
  };
}

export function enterGrandeLance(
  state: MatchState,
  events: EngineDomainEvent[],
  openingSeat?: SeatIndex
): MatchState {
  const hand = state.hand;
  if (!hand) return state;
  const startSeat = openingSeat ?? hand.manoSeat;
  return transitionToContestedLance(
    state,
    "LANCE_GRANDE",
    "GRANDE",
    getSpeakingOrder(startSeat),
    events,
    true
  );
}

export function enterChicaLance(
  state: MatchState,
  events: EngineDomainEvent[]
): MatchState {
  const hand = state.hand;
  if (!hand) return state;
  return transitionToContestedLance(
    state,
    "LANCE_CHICA",
    "CHICA",
    getSpeakingOrder(hand.manoSeat),
    events
  );
}

export function advanceAfterChica(
  state: MatchState,
  events: EngineDomainEvent[]
): MatchState {
  const hand = state.hand;
  if (!hand) return state;

  const order = getSpeakingOrder(hand.manoSeat);
  const decls: Record<SeatIndex, boolean> = { 0: false, 1: false, 2: false, 3: false };
  const paresSeats: SeatIndex[] = [];

  for (const seat of order) {
    const hasPares = evaluatePares(hand.hands[seat], state.config.deckMode).category !== "NONE";
    decls[seat] = hasPares;
    if (hasPares) paresSeats.push(seat);
    events.push({ type: "PARES_DECLARED", seat, hasPares });
  }

  const paresDeclarations: SeatMap<boolean> = decls;
  const hasTeamA = paresSeats.some((s) => getTeamOfSeat(s) === "TEAM_A");
  const hasTeamB = paresSeats.some((s) => getTeamOfSeat(s) === "TEAM_B");

  const stateWithDecls: MatchState = {
    ...state,
    hand: { ...hand, paresDeclarations },
  };

  if (hasTeamA && hasTeamB) {
    return transitionToContestedLance(
      stateWithDecls,
      "LANCE_PARES",
      "PARES",
      paresSeats,
      events
    );
  }

  const paresEligibleTeam = hasTeamA ? "TEAM_A" : hasTeamB ? "TEAM_B" : null;
  events.push({
    type: "LANCE_OMITTED",
    lance: "PARES",
    reason: paresSeats.length === 0 ? "NONE_ELIGIBLE" : "SINGLE_TEAM_ELIGIBLE",
    eligibleTeam: paresEligibleTeam,
    nextTarget: "JUEGO",
  });

  const record: CompletedLanceRecord = {
    lance: "PARES",
    resolution: paresSeats.length === 0 ? "SKIPPED" : "UNCONTESTED",
    committedBet: 0,
    dejadaWinnerTeam: null,
    dejadaPointsAwarded: 0,
  };

  const withCompletedPares: MatchState = {
    ...stateWithDecls,
    hand: {
      ...hand,
      paresDeclarations,
      completedLances: { ...hand.completedLances, PARES: record },
    },
  };

  return advanceAfterPares(withCompletedPares, events);
}

export function advanceAfterPares(
  state: MatchState,
  events: EngineDomainEvent[]
): MatchState {
  const hand = state.hand;
  if (!hand) return state;

  const order = getSpeakingOrder(hand.manoSeat);
  const decls: Record<SeatIndex, boolean> = { 0: false, 1: false, 2: false, 3: false };
  const juegoSeats: SeatIndex[] = [];

  for (const seat of order) {
    const hasJuego = evaluateHandPoints(hand.hands[seat], state.config).hasJuego;
    decls[seat] = hasJuego;
    if (hasJuego) juegoSeats.push(seat);
    events.push({ type: "JUEGO_DECLARED", seat, hasJuego });
  }

  const juegoDeclarations: SeatMap<boolean> = decls;
  const stateWithDecls: MatchState = {
    ...state,
    hand: { ...hand, juegoDeclarations },
  };

  if (juegoSeats.length === 0) {
    const skippedJuego: CompletedLanceRecord = {
      lance: "JUEGO",
      resolution: "SKIPPED",
      committedBet: 0,
      dejadaWinnerTeam: null,
      dejadaPointsAwarded: 0,
    };
    const stateWithSkippedJuego: MatchState = {
      ...stateWithDecls,
      hand: {
        ...hand,
        juegoDeclarations,
        completedLances: { ...hand.completedLances, JUEGO: skippedJuego },
      },
    };
    events.push({
      type: "LANCE_OMITTED",
      lance: "JUEGO",
      reason: "NONE_ELIGIBLE",
      eligibleTeam: null,
      nextTarget: "PUNTO",
    });
    return transitionToContestedLance(
      stateWithSkippedJuego,
      "LANCE_PUNTO",
      "PUNTO",
      order,
      events
    );
  }

  const hasTeamA = juegoSeats.some((s) => getTeamOfSeat(s) === "TEAM_A");
  const hasTeamB = juegoSeats.some((s) => getTeamOfSeat(s) === "TEAM_B");

  if (hasTeamA && hasTeamB) {
    return transitionToContestedLance(
      stateWithDecls,
      "LANCE_JUEGO",
      "JUEGO",
      juegoSeats,
      events
    );
  }

  events.push({
    type: "LANCE_OMITTED",
    lance: "JUEGO",
    reason: "SINGLE_TEAM_ELIGIBLE",
    eligibleTeam: hasTeamA ? "TEAM_A" : "TEAM_B",
    nextTarget: "HAND_SHOWDOWN",
  });

  const record: CompletedLanceRecord = {
    lance: "JUEGO",
    resolution: "UNCONTESTED",
    committedBet: 0,
    dejadaWinnerTeam: null,
    dejadaPointsAwarded: 0,
  };

  const readyForShowdown: MatchState = {
    ...stateWithDecls,
    hand: {
      ...hand,
      juegoDeclarations,
      completedLances: { ...hand.completedLances, JUEGO: record },
    },
  };

  return settleHandShowdown(readyForShowdown, events);
}

export function advanceToNextStageAfterLance(
  state: MatchState,
  finishedLance: LanceId,
  events: EngineDomainEvent[]
): MatchState {
  switch (finishedLance) {
    case "GRANDE":
      return enterChicaLance(state, events);
    case "CHICA":
      return advanceAfterChica(state, events);
    case "PARES":
      return advanceAfterPares(state, events);
    case "JUEGO":
    case "PUNTO":
      return settleHandShowdown(state, events);
  }
}
