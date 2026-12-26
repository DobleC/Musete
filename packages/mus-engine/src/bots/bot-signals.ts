import type { PlayerHand } from "../types/cards.types.js";
import type { RoomRulesConfig } from "../types/config.types.js";
import type { GameAction } from "../types/actions.types.js";
import type { MatchState, SeatIndex, SignalCode } from "../types/state.types.js";
import { nextRandomStep } from "../core/deck.js";
import { getOpposingTeam, getPartnerSeat, getSeatPrecedenceIndex, getTeamOfSeat } from "../core/turn-order.js";
import { getEffectiveRank } from "../evaluators/card-ranks.js";
import { isMusNegroHand } from "../evaluators/hand-names.js";
import { evaluateHandPoints } from "../evaluators/juego-punto.js";
import { evaluatePares } from "../evaluators/pares.js";
import { getValidSignalsForHand } from "../evaluators/signals.js";
import type { BotProfile, BotTurnView } from "./bot-types.js";
import { CALIBRATED_EXTREME_PARAMS, type ExtremeCpuParams } from "./extreme-params.js";
import { evaluateHandCompositeEv } from "./optimal-mus-discard.js";
import type { PublicTableMemory } from "./public-table-memory.js";

export interface TruthfulHandSignal {
  readonly signal: SignalCode;
  readonly baseUtility: number;
}

export interface SignalInterceptionCheckParams {
  readonly viewerSeat: SeatIndex;
  readonly signalFromSeat: SeatIndex;
  readonly canIntercept: boolean;
  readonly profile: BotProfile;
  readonly randomUnit: number;
  readonly overrideProb?: number | undefined;
}

const BASE_INTERCEPT_PROB: Readonly<Record<BotProfile, number>> = {
  PRUDENTE: 0.16,
  FAROLERO: 0.20,
  ESTANDAR: 0.24,
  OPTIMA: 0.30,
  EXTREMA: 0.34,
};

const STRONG_SIGNALS = new Set<SignalCode>(["TREINTA_Y_UNA", "DUPLES", "TRES_REYES", "TRES_ASES", "MEDIAS"]);

function hashOwnPublicSignalSeed(state: MatchState, seat: SeatIndex): number {
  const hand = state.hand!;
  let h =
    Math.imul(state.gameNumber + 1, 2654435761) ^
    Math.imul(hand.handNumber + 1, 2246822519) ^
    Math.imul(hand.discardRoundCount + 1, 3266489917) ^
    Math.imul(seat + 1, 668265263);
  for (const card of hand.hands[seat]) {
    for (let i = 0; i < card.id.length; i++) h = Math.imul(h ^ card.id.charCodeAt(i), 16777619);
  }
  return h | 0;
}

export function detectTruthfulHandSignal(hand: PlayerHand, config: RoomRulesConfig): TruthfulHandSignal | null {
  const pts = evaluateHandPoints(hand, config);
  const pares = evaluatePares(hand, config.deckMode);
  let kings = 0;
  let pitos = 0;
  for (const card of hand) {
    const r = getEffectiveRank(card, config.deckMode);
    if (r === 12) kings++;
    else if (r === 1) pitos++;
  }

  if (pts.hasJuego && pts.sum === 31) return { signal: "TREINTA_Y_UNA", baseUtility: 0.78 };
  if (pares.category === "DUPLES") return { signal: "DUPLES", baseUtility: 0.75 };
  if (kings >= 3) return { signal: "TRES_REYES", baseUtility: 0.70 };
  if (pitos >= 3) return { signal: "TRES_ASES", baseUtility: 0.68 };
  if (pares.category === "MEDIAS") return { signal: "MEDIAS", baseUtility: 0.62 };
  if (!pts.hasJuego && pts.sum === 30) return { signal: "TREINTA_PUNTO", baseUtility: 0.54 };
  if (kings === 2) return { signal: "DOS_REYES", baseUtility: 0.46 };
  if (pitos === 2) return { signal: "DOS_ASES", baseUtility: 0.44 };
  if (isMusNegroHand(hand, config)) return { signal: "CIEGO", baseUtility: 0.50 };
  return null;
}

export function chooseBotSignalForView(
  view: BotTurnView,
  profile: BotProfile,
  extremeParams: ExtremeCpuParams = CALIBRATED_EXTREME_PARAMS
): SignalCode | null {
  if (view.config.signalsMode !== "DIGITAL_TACTIL" || view.musCorridoActive === true || view.phase !== "SPEAK_MUS") {
    return null;
  }
  if (view.tableMemory?.emittedSignalBySeatInRound[view.seat] === true) return null;

  const r1 = nextRandomStep(view.decisionSeed ^ 0x516e4153);
  const r2 = nextRandomStep(r1.nextSeed);
  const u1 = r1.unitFloat;
  const u2 = r2.unitFloat;
  const truthful = detectTruthfulHandSignal(view.myHand, view.config);

  const partnerSeat = getPartnerSeat(view.seat);
  const myMus = view.musResponses?.[view.seat] ?? null;
  const partnerMus = view.musResponses?.[partnerSeat] ?? null;
  const myTeam = getTeamOfSeat(view.seat);
  const myScore = view.scores[myTeam];
  const oppScore = view.scores[getOpposingTeam(myTeam)];
  const myRem = view.config.targetScore - myScore;
  const oppRem = view.config.targetScore - oppScore;
  const precIndex = getSeatPrecedenceIndex(view.seat, view.manoSeat ?? view.seat);

  if (profile === "PRUDENTE") {
    if (!truthful) return null;
    if (STRONG_SIGNALS.has(truthful.signal)) return u1 < 0.62 ? truthful.signal : null;
    return truthful.signal === "CIEGO" && u1 < 0.45 ? "CIEGO" : null;
  }

  if (profile === "FAROLERO") {
    if (!truthful) return null;
    if (truthful.signal === "CIEGO") return u2 < 0.55 ? "CIEGO" : null;
    return u1 < (STRONG_SIGNALS.has(truthful.signal) ? 0.86 : 0.70) ? truthful.signal : null;
  }

  if (profile === "ESTANDAR" || profile === "OPTIMA") {
    if (!truthful) return null;
    if (myMus === "MUS" && partnerMus === "MUS" && myRem > 6 && oppRem > 6) return null;
    const isMajor = STRONG_SIGNALS.has(truthful.signal) || truthful.signal === "CIEGO";
    const baseProb = isMajor ? (profile === "OPTIMA" ? 0.80 : 0.72) : profile === "OPTIMA" ? 0.56 : 0.46;
    const coordBoost = partnerMus === null || myRem <= 8 || oppRem <= 8 ? 0.08 : -0.10;
    const manoDiscount = profile === "OPTIMA" && precIndex === 0 && myRem > 6 && oppRem > 6 ? 0.25 : 0;
    return u1 < baseProb + coordBoost - manoDiscount ? truthful.signal : null;
  }

  if (!truthful) return null;

  let chosenTruthful = truthful;
  if (extremeParams.legacyV1 !== true && view.partnerSignal === truthful.signal) {
    const alts = getValidSignalsForHand(view.myHand, view.config).filter((s) => s !== truthful.signal && s !== "CIEGO");
    if (alts.includes("TRES_REYES")) chosenTruthful = { signal: "TRES_REYES", baseUtility: 0.70 };
    else if (alts.includes("TRES_ASES")) chosenTruthful = { signal: "TRES_ASES", baseUtility: 0.68 };
    else if (alts.includes("DUPLES")) chosenTruthful = { signal: "DUPLES", baseUtility: 0.75 };
    else if (alts.includes("DOS_REYES")) chosenTruthful = { signal: "DOS_REYES", baseUtility: 0.48 };
    else if (alts.includes("DOS_ASES")) chosenTruthful = { signal: "DOS_ASES", baseUtility: 0.46 };
  }

  const tempoScale = view.config.targetScore === 30 ? extremeParams.score30TempoScale : 1;
  const closeEndgame = myRem <= 6 || oppRem <= 6;

  const cutThreshold = view.config.deckMode === "8_REYES" ? extremeParams.cutMano8R : extremeParams.cutMano4R;
  const manoCanCutAlone =
    precIndex === 0 &&
    (chosenTruthful.signal === "TREINTA_Y_UNA" ||
      chosenTruthful.signal === "DUPLES" ||
      evaluateHandCompositeEv(view.myHand, view.config, 0) >= cutThreshold);

  const manoSelfCutPenalty = manoCanCutAlone && !closeEndgame ? extremeParams.manoSilencePenalty : 0;
  const isMajor = STRONG_SIGNALS.has(chosenTruthful.signal);
  const endgameCoordinationBonus = closeEndgame
    ? 0.26 * tempoScale
    : partnerMus === null ? 0.06 : myMus === "MUS" ? -0.26 : 0;
  const mem = view.tableMemory;
  const posteriorCazaRisk = mem
    ? (mem.ownTeamSignalsIntercepted + 3 * 0.36) / (mem.ownTeamSignalsEmitted + 3)
    : 0.36;
  const estInterceptRisk = mem?.ownSignalInterceptedInRound ? Math.max(0.58, posteriorCazaRisk) : posteriorCazaRisk;
  const leakCost = isMajor ? 0.36 : 0.42;
  const netUtility = chosenTruthful.baseUtility + endgameCoordinationBonus - manoSelfCutPenalty - estInterceptRisk * leakCost;

  return netUtility >= extremeParams.signalEmitMinUtility ? chosenTruthful.signal : null;
}

export function chooseBotSignalForSeat(
  state: MatchState,
  seat: SeatIndex,
  profile: BotProfile,
  tableMemory?: PublicTableMemory | null,
  extremeParams?: ExtremeCpuParams,
  signalSeed?: number
): Extract<GameAction, { type: "EMIT_SIGNAL" }> | null {
  const hand = state.hand;
  if (
    state.config.signalsMode !== "DIGITAL_TACTIL" ||
    !hand ||
    hand.signalsProhibited ||
    hand.musCorridoActive ||
    state.phase !== "SPEAK_MUS" ||
    state.lastSignal?.fromSeat === seat ||
    tableMemory?.emittedSignalBySeatInRound[seat] === true
  ) {
    return null;
  }

  const partnerSeat = getPartnerSeat(seat);
  const sig = state.lastSignal;
  const sameTeam = sig !== null && getTeamOfSeat(sig.fromSeat) === getTeamOfSeat(seat);
  const isIntercepted = sig !== null && sig.interceptedBySeat !== null;

  const partnerSignal = (sig && sig.fromSeat === partnerSeat ? sig.signal : null) ?? tableMemory?.partnerSignalInRound ?? null;
  const interceptedRivalSignal =
    (sig && isIntercepted && !sameTeam ? sig.signal : null) ?? tableMemory?.interceptedRivalSignalInRound?.signal ?? null;
  const interceptedRivalSeat =
    (sig && isIntercepted && !sameTeam ? sig.fromSeat : null) ?? tableMemory?.interceptedRivalSignalInRound?.fromSeat ?? null;

  const seed =
    signalSeed !== undefined
      ? (signalSeed ^ Math.imul(seat + 1, 2246822519) ^ Math.imul(hand.discardRoundCount + 1, 3266489917)) | 0
      : hashOwnPublicSignalSeed(state, seat);

  const chosen = chooseBotSignalForView(
    {
      config: state.config,
      phase: state.phase,
      scores: state.scores,
      seat,
      myHand: hand.hands[seat],
      currentBetting: hand.currentBetting,
      decisionSeed: seed,
      manoSeat: hand.manoSeat,
      musCorridoActive: hand.musCorridoActive,
      musResponses: hand.musResponses,
      discardRoundCount: hand.discardRoundCount,
      pereteForcedMus: hand.pereteForcedMus === true,
      previousDiscardsCount: hand.previousDiscards.length,
      paresDeclarations: hand.paresDeclarations,
      juegoDeclarations: hand.juegoDeclarations,
      completedLances: hand.completedLances,
      partnerSignal,
      interceptedRivalSignal,
      interceptedRivalSeat,
      tableMemory: tableMemory ?? null,
    },
    profile,
    extremeParams
  );

  return chosen ? { type: "EMIT_SIGNAL", seat, signal: chosen } : null;
}

export function getBotInterceptProbability(profile: BotProfile, overrideBaseProb?: number): number {
  const base = BASE_INTERCEPT_PROB[profile];
  if (overrideBaseProb === undefined) return base;
  return Math.min(1, Math.max(0, overrideBaseProb * (base / BASE_INTERCEPT_PROB.ESTANDAR)));
}

export function shouldAttemptSignalInterception(params: SignalInterceptionCheckParams): boolean {
  if (!params.canIntercept || getTeamOfSeat(params.viewerSeat) === getTeamOfSeat(params.signalFromSeat)) {
    return false;
  }
  const prob = params.overrideProb !== undefined ? Math.min(1, Math.max(0, params.overrideProb)) : getBotInterceptProbability(params.profile);
  return params.randomUnit < prob;
}
