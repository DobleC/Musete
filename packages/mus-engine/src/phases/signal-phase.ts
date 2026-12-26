import type { EngineResult, GameAction } from "../types/actions.types.js";
import type { MatchState, SeatIndex } from "../types/state.types.js";
import { getTeamOfSeat } from "../core/turn-order.js";
import { isSignalValidForHand } from "../evaluators/signals.js";

function isNonSignalPhase(phase: MatchState["phase"]): boolean {
  return (
    phase === "LOBBY" ||
    phase === "HAND_SHOWDOWN" ||
    phase === "ORDAGO_SHOWDOWN" ||
    phase === "GAME_FINISHED" ||
    phase === "MATCH_FINISHED"
  );
}

export function handleEmitSignal(
  state: MatchState,
  seat: SeatIndex,
  signal: Extract<GameAction, { type: "EMIT_SIGNAL" }>["signal"]
): EngineResult {
  if (state.config.signalsMode !== "DIGITAL_TACTIL") {
    return {
      ok: false,
      errorCode: "SIGNALS_DISABLED",
      message: "Digital signals are disabled in PRESENCIAL_FISICO mode",
    };
  }
  if (!state.hand || isNonSignalPhase(state.phase)) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: `Cannot emit signal during phase ${state.phase}`,
    };
  }
  if (state.phase === "DISCARD" && state.hand.pendingDiscards[seat] !== null) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: "Cannot emit signal after submitting discards in this round",
    };
  }
  if (state.hand.signalsProhibited || state.hand.musCorridoActive) {
    return {
      ok: false,
      errorCode: "SIGNALS_PROHIBITED_MUS_CORRIDO",
      message: "Sin señas en mano de mus corrido",
    };
  }
  if (!isSignalValidForHand(state.hand.hands[seat], state.config, signal)) {
    return {
      ok: false,
      errorCode: "UNTRUTHFUL_SIGNAL",
      message: "No se puede mentir en las señas: la seña no corresponde a tus cartas",
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      lastSignal: { fromSeat: seat, signal, interceptedBySeat: null },
    },
    events: [{ type: "SIGNAL_EMITTED", fromSeat: seat, signal }],
  };
}

export function handleInterceptSignal(
  state: MatchState,
  seat: SeatIndex
): EngineResult {
  if (!state.lastSignal || state.lastSignal.interceptedBySeat !== null) {
    return {
      ok: false,
      errorCode: "NO_SIGNAL_TO_INTERCEPT",
      message: "No active un-intercepted signal exists",
    };
  }
  if (!state.hand || isNonSignalPhase(state.phase)) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: `Cannot intercept signal during phase ${state.phase}`,
    };
  }
  if (getTeamOfSeat(seat) === getTeamOfSeat(state.lastSignal.fromSeat)) {
    return {
      ok: false,
      errorCode: "CANNOT_INTERCEPT_OWN_TEAM",
      message: "Cannot intercept a signal from your own team",
    };
  }

  const updatedSignal = { ...state.lastSignal, interceptedBySeat: seat };
  return {
    ok: true,
    state: { ...state, lastSignal: updatedSignal },
    events: [
      {
        type: "SIGNAL_INTERCEPTED",
        bySeat: seat,
        fromSeat: updatedSignal.fromSeat,
        signal: updatedSignal.signal,
      },
    ],
  };
}
