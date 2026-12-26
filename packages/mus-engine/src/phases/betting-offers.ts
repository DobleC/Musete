import type {
  EngineDomainEvent,
  EngineResult,
} from "../types/actions.types.js";
import type {
  LanceBettingState,
  MatchState,
  SeatIndex,
} from "../types/state.types.js";
import { getTeamOfSeat } from "../core/turn-order.js";
import {
  completeLanceAndAdvance,
  getOpposingEligibleSeatsFromRight,
  validateBettingTurn,
} from "./betting-helpers.js";

export function handleLancePaso(
  state: MatchState,
  seat: SeatIndex
): EngineResult {
  const check = validateBettingTurn(state, seat);
  if (!("betting" in check)) return check;
  const { betting } = check;

  if (betting.status !== "NO_BET") {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: "Cannot PASO when facing an active bet",
    };
  }

  const pasoEvent: EngineDomainEvent = {
    type: "LANCE_PASO_SPOKEN",
    lance: betting.lance,
    seat,
  };
  const idx = betting.eligibleSeats.indexOf(seat);
  const nextSpeaker = betting.eligibleSeats[idx + 1];

  if (nextSpeaker !== undefined) {
    return {
      ok: true,
      state: {
        ...state,
        hand: {
          ...state.hand!,
          activeSeat: nextSpeaker,
          currentBetting: { ...betting, activeSeat: nextSpeaker },
        },
      },
      events: [pasoEvent],
    };
  }

  const events: EngineDomainEvent[] = [pasoEvent];
  const nextState = completeLanceAndAdvance(
    state,
    {
      lance: betting.lance,
      resolution: "PASS",
      committedBet: 0,
      dejadaWinnerTeam: null,
      dejadaPointsAwarded: 0,
    },
    events
  );
  return { ok: true, state: nextState, events };
}

export function handleLanceEnvidoOrReenvido(
  state: MatchState,
  seat: SeatIndex,
  amount: number,
  isReenvido: boolean
): EngineResult {
  const check = validateBettingTurn(state, seat);
  if (!("betting" in check)) return check;
  const { betting } = check;

  if (!Number.isInteger(amount) || amount < 2 || amount > 40) {
    return {
      ok: false,
      errorCode: "INVALID_BET_AMOUNT",
      message: `Bet amount must be an integer between 2 and 40, received ${amount}`,
    };
  }
  if (!isReenvido && betting.status !== "NO_BET") {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: "ENVIDO is only valid when no bet is active; use REENVIDO",
    };
  }
  if (isReenvido && betting.status !== "AWAITING_DEFENSE") {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: "REENVIDO is only valid when facing a numeric bet",
    };
  }

  const newPrevCommitted =
    isReenvido && typeof betting.currentOffer === "number"
      ? betting.previousCommittedBet + betting.currentOffer
      : 0;

  const attackingTeam = getTeamOfSeat(seat);
  const defenders = getOpposingEligibleSeatsFromRight(betting, seat);
  const firstDefender = defenders[0];
  if (firstDefender === undefined) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: "No eligible defender found on opposing team",
    };
  }

  const nextBetting: LanceBettingState = {
    ...betting,
    status: "AWAITING_DEFENSE",
    attackingTeam,
    defendingResponses: {},
    previousCommittedBet: newPrevCommitted,
    currentOffer: amount,
    activeSeat: firstDefender,
  };

  return {
    ok: true,
    state: {
      ...state,
      hand: { ...state.hand!, activeSeat: firstDefender, currentBetting: nextBetting },
    },
    events: [{ type: "BET_PLACED", lance: betting.lance, seat, offer: amount }],
  };
}

export function handleLanceOrdago(
  state: MatchState,
  seat: SeatIndex
): EngineResult {
  const check = validateBettingTurn(state, seat);
  if (!("betting" in check)) return check;
  const { betting } = check;

  if (betting.status !== "NO_BET" && betting.status !== "AWAITING_DEFENSE") {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: "ORDAGO cannot be launched on top of another ORDAGO",
    };
  }

  const newPrevCommitted =
    betting.status === "AWAITING_DEFENSE" && typeof betting.currentOffer === "number"
      ? betting.previousCommittedBet + betting.currentOffer
      : 0;

  const attackingTeam = getTeamOfSeat(seat);
  const defenders = getOpposingEligibleSeatsFromRight(betting, seat);
  const firstDefender = defenders[0];
  if (firstDefender === undefined) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: "No eligible defender found for Ordago",
    };
  }

  const nextBetting: LanceBettingState = {
    ...betting,
    status: "AWAITING_ORDAGO_DEFENSE",
    attackingTeam,
    defendingResponses: {},
    previousCommittedBet: newPrevCommitted,
    currentOffer: "ORDAGO",
    activeSeat: firstDefender,
  };

  return {
    ok: true,
    state: {
      ...state,
      hand: { ...state.hand!, activeSeat: firstDefender, currentBetting: nextBetting },
    },
    events: [{ type: "BET_PLACED", lance: betting.lance, seat, offer: "ORDAGO" }],
  };
}
