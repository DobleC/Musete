import { DEFAULT_ROOM_RULES, type RoomRulesConfig } from "../types/config.types.js";
import type {
  EngineDomainEvent,
  EngineResult,
  GameAction,
} from "../types/actions.types.js";
import type { MatchState, SeatIndex } from "../types/state.types.js";
import { getTeamOfSeat, nextSeat } from "../core/turn-order.js";
import { generateCryptoSeed } from "../core/deck.js";
import { isSignalValidForHand } from "../evaluators/signals.js";
import { dealNewHand, handleSpeakMus } from "../phases/mus-phase.js";
import { handleSubmitDiscard } from "../phases/discard-phase.js";
import {
  handleLanceEnvidoOrReenvido,
  handleLanceNoQuiero,
  handleLanceOrdago,
  handleLancePaso,
  handleLanceQuiero,
} from "../phases/betting-machine.js";

export interface CreateMatchOptions {
  readonly config?: Partial<RoomRulesConfig>;
  readonly rngSeed?: number;
  readonly initialManoSeat?: SeatIndex;
}

/**
 * Creates a clean deterministic MatchState in the LOBBY phase.
 */
export function createMatch(options: CreateMatchOptions = {}): MatchState {
  const config: RoomRulesConfig = {
    ...DEFAULT_ROOM_RULES,
    ...options.config,
  };
  const initialSeed =
    options.rngSeed !== undefined ? options.rngSeed | 0 : generateCryptoSeed();

  return {
    config,
    phase: "LOBBY",
    rngSeed: initialSeed,
    gameNumber: 1,
    scores: { TEAM_A: 0, TEAM_B: 0 },
    gamesWon: { TEAM_A: 0, TEAM_B: 0 },
    vacasWon: { TEAM_A: 0, TEAM_B: 0 },
    nextInitialManoSeat: options.initialManoSeat ?? 0,
    hand: null,
    lastSignal: null,
    matchWinnerTeam: null,
  };
}

function handleStartMatch(state: MatchState): EngineResult {
  if (state.phase !== "LOBBY") {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: `Cannot START_MATCH from phase ${state.phase}`,
    };
  }
  const events: EngineDomainEvent[] = [];
  const isInitialMusCorrido = state.config.enableMusCorridoFirstHand;
  const nextState = dealNewHand(
    state,
    1,
    state.nextInitialManoSeat,
    isInitialMusCorrido,
    events
  );
  return { ok: true, state: nextState, events };
}

function handleContinueAfterShowdown(state: MatchState): EngineResult {
  if (
    state.phase !== "HAND_SHOWDOWN" &&
    state.phase !== "ORDAGO_SHOWDOWN" &&
    state.phase !== "GAME_FINISHED" &&
    state.phase !== "MATCH_FINISHED"
  ) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: `Cannot CONTINUE_AFTER_SHOWDOWN from phase ${state.phase}`,
    };
  }

  const events: EngineDomainEvent[] = [];
  const hand = state.hand;

  if (state.matchWinnerTeam !== null || state.phase === "MATCH_FINISHED") {
    const nextVacaMano = hand
      ? nextSeat(hand.manoSeat)
      : nextSeat(state.nextInitialManoSeat);
    const preservedVacas =
      state.vacasWon ??
      (state.matchWinnerTeam
        ? {
            TEAM_A: state.matchWinnerTeam === "TEAM_A" ? 1 : 0,
            TEAM_B: state.matchWinnerTeam === "TEAM_B" ? 1 : 0,
          }
        : { TEAM_A: 0, TEAM_B: 0 });
    const resetVacaState: MatchState = {
      ...state,
      gameNumber: 1,
      scores: { TEAM_A: 0, TEAM_B: 0 },
      gamesWon: { TEAM_A: 0, TEAM_B: 0 },
      vacasWon: preservedVacas,
      nextInitialManoSeat: nextVacaMano,
      matchWinnerTeam: null,
      lastSignal: null,
    };
    const nextState = dealNewHand(
      resetVacaState,
      1,
      nextVacaMano,
      state.config.enableMusCorridoFirstHand,
      events
    );
    return { ok: true, state: nextState, events };
  }

  const gameJustEnded = hand?.showdown?.gameWinnerTeam !== null;

  if (gameJustEnded) {
    const nextGameMano = hand
      ? nextSeat(hand.manoSeat)
      : nextSeat(state.nextInitialManoSeat);
    const resetGameState: MatchState = {
      ...state,
      gameNumber: state.gameNumber + 1,
      scores: { TEAM_A: 0, TEAM_B: 0 },
      nextInitialManoSeat: nextGameMano,
    };
    const nextState = dealNewHand(
      resetGameState,
      1,
      nextGameMano,
      false,
      events
    );
    return { ok: true, state: nextState, events };
  }

  const prevMano = hand ? hand.manoSeat : state.nextInitialManoSeat;
  const prevHandNum = hand ? hand.handNumber : 0;
  const nextState = dealNewHand(
    state,
    prevHandNum + 1,
    nextSeat(prevMano),
    false,
    events
  );
  return { ok: true, state: nextState, events };
}

function handleEmitSignal(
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
  if (!state.hand || state.phase === "LOBBY" || state.phase === "MATCH_FINISHED") {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      message: `Cannot emit signal during phase ${state.phase}`,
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

function handleInterceptSignal(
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

/**
 * Pure deterministic root reducer for `@musete/mus-engine`.
 */
export function applyGameAction(
  state: MatchState,
  action: GameAction
): EngineResult {
  switch (action.type) {
    case "START_MATCH":
      return handleStartMatch(state);
    case "SPEAK_MUS":
      return handleSpeakMus(state, action.seat, action.decision);
    case "SUBMIT_DISCARD":
      return handleSubmitDiscard(state, action.seat, action.cardIds);
    case "LANCE_PASO":
      return handleLancePaso(state, action.seat);
    case "LANCE_ENVIDO":
      return handleLanceEnvidoOrReenvido(state, action.seat, action.amount, false);
    case "LANCE_REENVIDO":
      return handleLanceEnvidoOrReenvido(state, action.seat, action.amount, true);
    case "LANCE_ORDAGO":
      return handleLanceOrdago(state, action.seat);
    case "LANCE_QUIERO":
      return handleLanceQuiero(state, action.seat);
    case "LANCE_NO_QUIERO":
      return handleLanceNoQuiero(state, action.seat);
    case "EMIT_SIGNAL":
      return handleEmitSignal(state, action.seat, action.signal);
    case "INTERCEPT_SIGNAL":
      return handleInterceptSignal(state, action.seat);
    case "CONTINUE_AFTER_SHOWDOWN":
      return handleContinueAfterShowdown(state);
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}
