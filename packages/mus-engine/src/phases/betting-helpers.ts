import type {
  EngineDomainEvent,
  EngineResult,
} from "../types/actions.types.js";
import type {
  CompletedLanceRecord,
  LanceBettingState,
  MatchState,
  SeatIndex,
  TeamId,
} from "../types/state.types.js";
import {
  getOpposingTeam,
  getSpeakingOrder,
  getTeamOfSeat,
  nextSeat,
} from "../core/turn-order.js";
import { advanceToNextStageAfterLance } from "./lance-declaration.js";

export function isLancePhase(phase: MatchState["phase"]): boolean {
  return (
    phase === "LANCE_GRANDE" ||
    phase === "LANCE_CHICA" ||
    phase === "LANCE_PARES" ||
    phase === "LANCE_JUEGO" ||
    phase === "LANCE_PUNTO"
  );
}

export function getTeamEligibleSeats(
  betting: LanceBettingState,
  team: TeamId
): SeatIndex[] {
  return betting.eligibleSeats.filter((s) => getTeamOfSeat(s) === team);
}

/**
 * Returns the eligible seats of the opposing team ordered counter-clockwise
 * starting immediately to the physical right of `actorSeat` (`nextSeat(actorSeat)` first,
 * then `prevSeat(actorSeat)`).
 */
export function getOpposingEligibleSeatsFromRight(
  betting: LanceBettingState,
  actorSeat: SeatIndex
): SeatIndex[] {
  const opposingTeam = getOpposingTeam(getTeamOfSeat(actorSeat));
  const eligibleSet = new Set(betting.eligibleSeats);
  return getSpeakingOrder(nextSeat(actorSeat)).filter(
    (s) => getTeamOfSeat(s) === opposingTeam && eligibleSet.has(s)
  );
}

export function validateBettingTurn(
  state: MatchState,
  seat: SeatIndex
): { readonly ok: true; readonly betting: LanceBettingState } | EngineResult {
  if (!isLancePhase(state.phase) || !state.hand?.currentBetting) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: `Betting action not allowed in phase ${state.phase}`,
    };
  }
  const betting = state.hand.currentBetting;
  if (betting.activeSeat !== seat) {
    return {
      ok: false,
      errorCode: "NOT_PLAYERS_TURN",
      message: `Expected seat ${betting.activeSeat} to act in ${betting.lance}, got ${seat}`,
    };
  }
  return { ok: true, betting };
}

export function completeLanceAndAdvance(
  state: MatchState,
  record: CompletedLanceRecord,
  events: EngineDomainEvent[]
): MatchState {
  const hand = state.hand;
  if (!hand) return state;

  const updated: MatchState = {
    ...state,
    hand: {
      ...hand,
      activeSeat: null,
      currentBetting: null,
      completedLances: {
        ...hand.completedLances,
        [record.lance]: record,
      },
    },
  };
  return advanceToNextStageAfterLance(updated, record.lance, events);
}
