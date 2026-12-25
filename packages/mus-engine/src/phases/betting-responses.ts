import type {
  EngineDomainEvent,
  EngineResult,
} from "../types/actions.types.js";
import type { MatchState, SeatIndex } from "../types/state.types.js";
import { getOpposingTeam } from "../core/turn-order.js";
import {
  completeLanceAndAdvance,
  getTeamEligibleSeats,
  validateBettingTurn,
} from "./betting-helpers.js";
import {
  applyImmediateDejadaPoints,
  resolveOrdagoShowdown,
} from "./scoring-settlement.js";

export function handleLanceQuiero(
  state: MatchState,
  seat: SeatIndex
): EngineResult {
  const check = validateBettingTurn(state, seat);
  if (!("betting" in check)) return check;
  const { betting } = check;

  if (
    betting.status !== "AWAITING_DEFENSE" &&
    betting.status !== "AWAITING_ORDAGO_DEFENSE"
  ) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: "No active bet to accept with QUIERO",
    };
  }

  const events: EngineDomainEvent[] = [
    { type: "BET_RESPONSE", lance: betting.lance, seat, response: "QUIERO" },
  ];

  if (betting.status === "AWAITING_ORDAGO_DEFENSE") {
    const resolvedState = resolveOrdagoShowdown(state, betting.lance, events);
    return { ok: true, state: resolvedState, events };
  }

  const offer = typeof betting.currentOffer === "number" ? betting.currentOffer : 0;
  const nextState = completeLanceAndAdvance(
    state,
    {
      lance: betting.lance,
      resolution: "QUIERO",
      committedBet: betting.previousCommittedBet + offer,
      dejadaWinnerTeam: null,
      dejadaPointsAwarded: 0,
    },
    events
  );
  return { ok: true, state: nextState, events };
}

export function handleLanceNoQuiero(
  state: MatchState,
  seat: SeatIndex
): EngineResult {
  const check = validateBettingTurn(state, seat);
  if (!("betting" in check)) return check;
  const { betting } = check;

  if (
    (betting.status !== "AWAITING_DEFENSE" &&
      betting.status !== "AWAITING_ORDAGO_DEFENSE") ||
    !betting.attackingTeam
  ) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: "No active bet to decline with NO_QUIERO",
    };
  }

  const events: EngineDomainEvent[] = [
    { type: "BET_RESPONSE", lance: betting.lance, seat, response: "NO_QUIERO" },
  ];

  const defenders = getTeamEligibleSeats(
    betting,
    getOpposingTeam(betting.attackingTeam)
  );
  const updatedResponses = {
    ...betting.defendingResponses,
    [seat]: "NO_QUIERO" as const,
  };

  const remainingPartner = defenders.find((d) => updatedResponses[d] === undefined);
  if (remainingPartner !== undefined) {
    return {
      ok: true,
      state: {
        ...state,
        hand: {
          ...state.hand!,
          activeSeat: remainingPartner,
          currentBetting: {
            ...betting,
            defendingResponses: updatedResponses,
            activeSeat: remainingPartner,
          },
        },
      },
      events,
    };
  }

  const wasOrdago =
    betting.status === "AWAITING_ORDAGO_DEFENSE" ||
    betting.currentOffer === "ORDAGO";
  const dejadaPoints =
    betting.previousCommittedBet === 0 ? 1 : betting.previousCommittedBet;
  const stateAfterPoints = applyImmediateDejadaPoints(
    state,
    betting.lance,
    betting.attackingTeam,
    dejadaPoints,
    events,
    wasOrdago
  );

  if (stateAfterPoints.phase === "GAME_FINISHED") {
    return { ok: true, state: stateAfterPoints, events };
  }

  const nextState = completeLanceAndAdvance(
    stateAfterPoints,
    {
      lance: betting.lance,
      resolution: "DEJADA",
      committedBet: 0,
      dejadaWinnerTeam: betting.attackingTeam,
      dejadaPointsAwarded: dejadaPoints,
      ...(wasOrdago ? { dejadaWasOrdago: true } : {}),
    },
    events
  );
  return { ok: true, state: nextState, events };
}
