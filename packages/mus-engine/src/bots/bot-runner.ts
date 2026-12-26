import type { GameAction } from "../types/actions.types.js";
import type { MatchState, SeatIndex, SignalCode } from "../types/state.types.js";
import { nextRandomStep } from "../core/deck.js";
import {
  getEligibleMusSpeakers,
  getPartnerSeat,
  getSpeakingOrder,
  getTeamOfSeat,
} from "../core/turn-order.js";
import { isPereteCards } from "../evaluators/hand-names.js";
import {
  CALIBRATED_OPTIMAL_PARAMS,
  type BotProfile,
  type BotTurnView,
  type OptimalCpuParams,
} from "./bot-types.js";
import { CALIBRATED_EXTREME_PARAMS, type ExtremeCpuParams } from "./extreme-params.js";
import { evaluateBotLanceStrength, selectBotDiscards, shouldBotCutMus } from "./bot-strategy.js";
import { selectExtremeCpuDiscards, shouldExtremeCpuCutMus } from "./extreme-mus-discard.js";
import { chooseExtremeCpuBettingAction } from "./extreme-betting.js";
import { selectOptimalCpuDiscards, shouldOptimalCpuCutMus } from "./optimal-mus-discard.js";
import { chooseOptimalCpuBettingAction } from "./optimal-betting.js";
import type { PublicTableMemory } from "./public-table-memory.js";

export type { BotTurnView } from "./bot-types.js";

export interface BotExecutionOptions {
  readonly extremeParams?: ExtremeCpuParams | undefined;
  readonly tableMemory?: PublicTableMemory | null | undefined;
  readonly decisionSeedOverride?: number | undefined;
}

function computePublicOwnHandSeed(state: MatchState, seat: SeatIndex): number {
  const hand = state.hand!;
  const musVotes = Object.values(hand.musResponses).filter((v) => v !== null).length;
  const offerCode =
    typeof hand.currentBetting?.currentOffer === "number"
      ? hand.currentBetting.currentOffer
      : hand.currentBetting?.currentOffer === "ORDAGO" ? 41 : 0;
  const lanceStage =
    Object.keys(hand.completedLances).length * 13 +
    (hand.currentBetting?.previousCommittedBet ?? 0) * 3 +
    offerCode;

  let h =
    Math.imul(state.gameNumber + 1, 2654435761) ^
    Math.imul(hand.handNumber + 1, 2246822519) ^
    Math.imul(hand.discardRoundCount + 1, 3266489917) ^
    Math.imul(state.scores.TEAM_A * 64 + state.scores.TEAM_B + 1, 668265263) ^
    Math.imul(musVotes + 1, 374761393) ^
    Math.imul(lanceStage + 1, 1597334677) ^
    Math.imul(seat + 1, 1103515245);

  for (const card of hand.hands[seat]) {
    for (let i = 0; i < card.id.length; i++) h = Math.imul(h ^ card.id.charCodeAt(i), 16777619);
  }
  return h | 0;
}

/**
 * Computes a guaranteed-legal GameAction for `view.seat` using strictly single-player visible info.
 */
export function chooseBotActionFromView(
  view: BotTurnView,
  profile: BotProfile = "ESTANDAR",
  optimalParams: OptimalCpuParams = CALIBRATED_OPTIMAL_PARAMS,
  extremeParams: ExtremeCpuParams = CALIBRATED_EXTREME_PARAMS
): GameAction {
  const { unitFloat } = nextRandomStep(view.decisionSeed);

  if (view.phase === "SPEAK_MUS") {
    const cut =
      profile === "EXTREMA" ? shouldExtremeCpuCutMus(view, extremeParams, unitFloat)
      : profile === "OPTIMA" ? shouldOptimalCpuCutMus(view, optimalParams, unitFloat)
      : shouldBotCutMus(view.myHand, view.config, profile, unitFloat);
    return { type: "SPEAK_MUS", seat: view.seat, decision: cut ? "CORTAR_MUS" : "MUS" };
  }

  if (view.phase === "DISCARD") {
    if (view.pereteForcedMus && !isPereteCards(view.myHand)) {
      const cut =
        profile === "EXTREMA" ? shouldExtremeCpuCutMus(view, extremeParams, unitFloat)
        : profile === "OPTIMA" ? shouldOptimalCpuCutMus(view, optimalParams, unitFloat)
        : shouldBotCutMus(view.myHand, view.config, profile, unitFloat);
      if (cut) return { type: "SUBMIT_DISCARD", seat: view.seat, cardIds: [] };
    }
    const cardIds =
      profile === "EXTREMA" ? selectExtremeCpuDiscards(view, extremeParams)
      : profile === "OPTIMA" ? selectOptimalCpuDiscards(view)
      : selectBotDiscards(view.myHand, view.config, profile);
    return { type: "SUBMIT_DISCARD", seat: view.seat, cardIds };
  }

  const betting = view.currentBetting;
  if (!betting) return { type: "CONTINUE_AFTER_SHOWDOWN" };

  if (profile === "EXTREMA") return chooseExtremeCpuBettingAction(view, extremeParams, unitFloat);
  if (profile === "OPTIMA") return chooseOptimalCpuBettingAction(view, optimalParams, unitFloat);

  const strength = evaluateBotLanceStrength(view.myHand, betting.lance, view.config);
  const myTeam = getTeamOfSeat(view.seat);
  const remainingToWin = view.config.targetScore - view.scores[myTeam];
  const bluffBonus = profile === "FAROLERO" ? 0.18 : profile === "PRUDENTE" ? -0.1 : 0;
  const effectiveStrength = Math.min(1, Math.max(0, strength + bluffBonus));

  if (betting.status === "NO_BET") {
    if (effectiveStrength >= 0.93 && unitFloat > 0.65) return { type: "LANCE_ORDAGO", seat: view.seat };
    if (effectiveStrength >= 0.62 || (profile === "FAROLERO" && unitFloat > 0.8)) {
      return { type: "LANCE_ENVIDO", seat: view.seat, amount: effectiveStrength >= 0.85 ? 4 : 2 };
    }
    return { type: "LANCE_PASO", seat: view.seat };
  }

  if (betting.status === "AWAITING_ORDAGO_DEFENSE") {
    return effectiveStrength >= 0.82 || remainingToWin <= 3
      ? { type: "LANCE_QUIERO", seat: view.seat }
      : { type: "LANCE_NO_QUIERO", seat: view.seat };
  }

  const offer = typeof betting.currentOffer === "number" ? betting.currentOffer : 2;
  const partnerSeat = getPartnerSeat(view.seat);
  const partnerStillToDefend =
    betting.eligibleSeats.includes(partnerSeat) && betting.defendingResponses[partnerSeat] === undefined;
  if (effectiveStrength >= 0.9 && betting.previousCommittedBet < 6 && unitFloat > 0.5) {
    return { type: "LANCE_REENVIDO", seat: view.seat, amount: 2 };
  }
  const minQuickCall = betting.lance === "PUNTO" && partnerStillToDefend && !view.partnerSignal ? 0.55 : 0.42;
  if (effectiveStrength >= 0.55 || (offer <= 2 && effectiveStrength >= minQuickCall)) {
    return { type: "LANCE_QUIERO", seat: view.seat };
  }
  return { type: "LANCE_NO_QUIERO", seat: view.seat };
}

/**
 * Queries the legal CPU action for a specific `seat` using strictly public + own-seat state.
 */
export function chooseBotActionForSeat(
  state: MatchState,
  seat: SeatIndex,
  profile: BotProfile = "ESTANDAR",
  optimalParams: OptimalCpuParams = CALIBRATED_OPTIMAL_PARAMS,
  options?: BotExecutionOptions
): GameAction | null {
  if (
    state.phase === "HAND_SHOWDOWN" ||
    state.phase === "ORDAGO_SHOWDOWN" ||
    state.phase === "GAME_FINISHED" ||
    state.phase === "MATCH_FINISHED"
  ) {
    return { type: "CONTINUE_AFTER_SHOWDOWN" };
  }

  const hand = state.hand;
  if (!hand) return null;

  if (state.phase === "DISCARD") {
    if (hand.pendingDiscards[seat] !== null) return null;
  } else if (state.phase === "SPEAK_MUS") {
    const eligible = getEligibleMusSpeakers(hand.manoSeat, hand.musCorridoActive, hand.musResponses, hand.peretePrioritySeats);
    if (!eligible.includes(seat)) return null;
  } else if (hand.activeSeat !== seat) {
    return null;
  }

  const partnerSeat = getPartnerSeat(seat);
  const sig = state.lastSignal;
  const sameTeam = sig !== null && getTeamOfSeat(sig.fromSeat) === getTeamOfSeat(seat);
  const isIntercepted = sig !== null && sig.interceptedBySeat !== null;
  const mem = options?.tableMemory ?? null;

  const partnerSignal: SignalCode | null =
    (sig && sig.fromSeat === partnerSeat ? sig.signal : null) ?? mem?.partnerSignalInRound ?? null;
  const interceptedRivalSignal: SignalCode | null =
    (sig && isIntercepted && !sameTeam ? sig.signal : null) ?? mem?.interceptedRivalSignalInRound?.signal ?? null;
  const interceptedRivalSeat: SeatIndex | null =
    (sig && isIntercepted && !sameTeam ? sig.fromSeat : null) ?? mem?.interceptedRivalSignalInRound?.fromSeat ?? null;

  const decisionSeed = options?.decisionSeedOverride ?? computePublicOwnHandSeed(state, seat);

  return chooseBotActionFromView(
    {
      config: state.config,
      phase: state.phase,
      scores: state.scores,
      seat,
      myHand: hand.hands[seat],
      currentBetting: hand.currentBetting,
      decisionSeed,
      manoSeat: hand.manoSeat,
      musCorridoActive: hand.musCorridoActive,
      musResponses: hand.musResponses,
      discardRoundCount: hand.discardRoundCount,
      pereteForcedMus: hand.pereteForcedMus === true,
      paresDeclarations: hand.paresDeclarations,
      juegoDeclarations: hand.juegoDeclarations,
      completedLances: hand.completedLances,
      partnerSignal,
      interceptedRivalSignal,
      interceptedRivalSeat,
      tableMemory: mem,
    },
    profile,
    optimalParams,
    options?.extremeParams ?? CALIBRATED_EXTREME_PARAMS
  );
}

export function chooseBotDiscardForSeat(
  state: MatchState,
  seat: SeatIndex,
  profile: BotProfile = "ESTANDAR",
  optimalParams: OptimalCpuParams = CALIBRATED_OPTIMAL_PARAMS,
  options?: BotExecutionOptions
): Extract<GameAction, { type: "SUBMIT_DISCARD" }> | null {
  if (state.phase !== "DISCARD") return null;
  const action = chooseBotActionForSeat(state, seat, profile, optimalParams, options);
  return action?.type === "SUBMIT_DISCARD" ? action : null;
}

export function chooseBotActionForMatchState(
  state: MatchState,
  profile: BotProfile = "ESTANDAR",
  optimalParams: OptimalCpuParams = CALIBRATED_OPTIMAL_PARAMS,
  options?: BotExecutionOptions
): GameAction | null {
  if (
    state.phase === "HAND_SHOWDOWN" ||
    state.phase === "ORDAGO_SHOWDOWN" ||
    state.phase === "GAME_FINISHED" ||
    state.phase === "MATCH_FINISHED"
  ) {
    return { type: "CONTINUE_AFTER_SHOWDOWN" };
  }

  const hand = state.hand;
  if (!hand) return null;

  if (state.phase === "DISCARD") {
    const pendingSeat = getSpeakingOrder(hand.manoSeat).find((s) => hand.pendingDiscards[s] === null) ?? null;
    return pendingSeat === null ? null : chooseBotActionForSeat(state, pendingSeat, profile, optimalParams, options);
  }

  return hand.activeSeat === null ? null : chooseBotActionForSeat(state, hand.activeSeat, profile, optimalParams, options);
}
