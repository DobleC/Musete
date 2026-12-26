import type { CardId, EffectiveRank, PlayerHand } from "../types/cards.types.js";
import type { RoomRulesConfig } from "../types/config.types.js";
import type { SignalCode } from "../types/state.types.js";
import { getOpposingTeam, getPartnerSeat, getSeatPrecedenceIndex, getTeamOfSeat } from "../core/turn-order.js";
import { LA_REBONITA_CARD_IDS, getEffectiveRank, isLaRealHand } from "../evaluators/card-ranks.js";
import { evaluateHandPoints } from "../evaluators/juego-punto.js";
import { evaluatePares } from "../evaluators/pares.js";
import type { BotTurnView } from "./bot-types.js";
import { CALIBRATED_EXTREME_PARAMS, type ExtremeCpuParams } from "./extreme-params.js";
import {
  DISTINCT_RANKS_4, DISTINCT_RANKS_8, baseDeckCount, combSmall, evaluateRankTupleEv, type EndgameDiscardMode,
} from "./optimal-hand-model.js";
import { evaluateHandCompositeEv } from "./optimal-mus-discard.js";
import { getPosteriorSeatProfile } from "./public-table-memory.js";

type SynergyKind = "NONE" | "PARTNER_GRANDE" | "PARTNER_CHICA" | "PARTNER_PARES" | "PARTNER_JUEGO";
const SYNERGY_CODE: Readonly<Record<SynergyKind, number>> = {
  NONE: 0, PARTNER_GRANDE: 1, PARTNER_CHICA: 2, PARTNER_PARES: 3, PARTNER_JUEGO: 4,
};

interface DiscardPlanEntry { readonly bestDiscardIndices: readonly number[]; readonly bestDrawEv: number; }
const EXTREME_DISCARD_CACHE = new Map<number, DiscardPlanEntry>();

function resolveEndgameMode(view: BotTurnView): EndgameDiscardMode {
  const myTeam = getTeamOfSeat(view.seat);
  if (view.config.targetScore - view.scores[getOpposingTeam(myTeam)] <= 2) return "STOPPER";
  if (view.config.targetScore - view.scores[myTeam] <= 2) return "CLOSE_FAST";
  return "NORMAL";
}

function resolvePartnerSynergy(partnerSignal: SignalCode | null | undefined): SynergyKind {
  if (partnerSignal === "TRES_REYES" || partnerSignal === "DOS_REYES") return "PARTNER_GRANDE";
  if (partnerSignal === "TRES_ASES" || partnerSignal === "DOS_ASES") return "PARTNER_CHICA";
  if (partnerSignal === "DUPLES" || partnerSignal === "MEDIAS") return "PARTNER_PARES";
  if (partnerSignal === "TREINTA_Y_UNA") return "PARTNER_JUEGO";
  return "NONE";
}

function evaluateSynergyTupleEv(
  r0: EffectiveRank, r1: EffectiveRank, r2: EffectiveRank, r3: EffectiveRank,
  config: RoomRulesConfig, precIndex: number, mode: EndgameDiscardMode, synergy: SynergyKind
): number {
  const baseEv = evaluateRankTupleEv(r0, r1, r2, r3, config, precIndex, mode);
  if (synergy === "NONE") return baseEv;
  const kings = (r0 === 12 ? 1 : 0) + (r1 === 12 ? 1 : 0) + (r2 === 12 ? 1 : 0) + (r3 === 12 ? 1 : 0);
  const pitos = (r0 === 1 ? 1 : 0) + (r1 === 1 ? 1 : 0) + (r2 === 1 ? 1 : 0) + (r3 === 1 ? 1 : 0);
  const sum = (r0 >= 10 ? 10 : r0) + (r1 >= 10 ? 10 : r1) + (r2 >= 10 ? 10 : r2) + (r3 >= 10 ? 10 : r3);
  const hasPair = r0 === r1 || r0 === r2 || r0 === r3 || r1 === r2 || r1 === r3 || r2 === r3;

  if (synergy === "PARTNER_GRANDE") {
    const pen = kings === 1 && sum < 31 ? -0.32 : kings === 2 && sum < 31 && pitos === 0 ? -0.22 : 0;
    return baseEv + pen + (pitos >= 2 ? 0.42 : pitos === 1 ? 0.14 : 0) + (sum >= 31 ? 0.28 : 0) + (hasPair && kings === 0 ? 0.20 : 0);
  }
  if (synergy === "PARTNER_CHICA") {
    const pen = pitos === 1 && sum !== 31 ? -0.28 : pitos === 2 && kings === 0 ? -0.20 : 0;
    return baseEv + pen + (kings >= 2 ? 0.40 : 0) + (sum >= 31 ? 0.32 : 0);
  }
  if (synergy === "PARTNER_PARES") return baseEv + (kings >= 2 ? 0.24 : 0) + (pitos >= 2 ? 0.24 : 0) + (sum === 31 ? 0.30 : 0);
  return baseEv + (kings >= 2 ? 0.26 : 0) + (pitos >= 2 ? 0.30 : 0) + (hasPair ? 0.16 : 0);
}

function computeSynergyKeepEv(
  kept: readonly EffectiveRank[], ranks: readonly EffectiveRank[], unseenCounts: readonly number[],
  config: RoomRulesConfig, precIndex: number, mode: EndgameDiscardMode, synergy: SynergyKind
): number {
  const needed = 4 - kept.length;
  const totalWays = combSmall(36, needed);
  const scratch: EffectiveRank[] = [...kept];
  let weightedSum = 0;

  function dfs(idx: number, rem: number, ways: number): void {
    if (rem === 0) {
      weightedSum += ways * evaluateSynergyTupleEv(scratch[0] ?? 1, scratch[1] ?? 1, scratch[2] ?? 1, scratch[3] ?? 1, config, precIndex, mode, synergy);
      return;
    }
    if (idx >= ranks.length) return;
    const rank = ranks[idx]!;
    const avail = unseenCounts[idx] ?? 0;
    const maxTake = rem < avail ? rem : avail;
    for (let take = 0; take <= maxTake; take++) {
      for (let t = 0; t < take; t++) scratch.push(rank);
      dfs(idx + 1, rem - take, ways * combSmall(avail, take));
      scratch.length -= take;
    }
  }
  dfs(0, needed, 1);
  return weightedSum / totalWays;
}

function solveExtremeDiscardPlan(
  hand: PlayerHand, config: RoomRulesConfig, precIndex: number, mode: EndgameDiscardMode, synergy: SynergyKind
): DiscardPlanEntry {
  let i0 = 0, i1 = 1, i2 = 2, i3 = 3;
  let r0 = getEffectiveRank(hand[0], config.deckMode), r1 = getEffectiveRank(hand[1], config.deckMode);
  let r2 = getEffectiveRank(hand[2], config.deckMode), r3 = getEffectiveRank(hand[3], config.deckMode);
  if (r0 < r1) { const tr = r0; r0 = r1; r1 = tr; const ti = i0; i0 = i1; i1 = ti; }
  if (r2 < r3) { const tr = r2; r2 = r3; r3 = tr; const ti = i2; i2 = i3; i3 = ti; }
  if (r0 < r2) { const tr = r0; r0 = r2; r2 = tr; const ti = i0; i0 = i2; i2 = ti; }
  if (r1 < r3) { const tr = r1; r1 = r3; r3 = tr; const ti = i1; i1 = i3; i3 = ti; }
  if (r1 < r2) { const tr = r1; r1 = r2; r2 = tr; const ti = i1; i1 = i2; i2 = ti; }

  const origIdx = [i0, i1, i2, i3];
  const sortedRanks: readonly EffectiveRank[] = [r0, r1, r2, r3];
  const posCode = precIndex === 0 ? 0 : precIndex === 3 ? 2 : 1;
  const modeCode = mode === "NORMAL" ? 0 : mode === "STOPPER" ? 1 : 2;
  const smiKey =
    (SYNERGY_CODE[synergy] << 23) | ((config.enablePerete ? 1 : 0) << 22) | (modeCode << 20) |
    (posCode << 18) | ((config.deckMode === "4_REYES" ? 1 : 0) << 17) | ((config.enableLaReal ? 1 : 0) << 16) |
    (r0 << 12) | (r1 << 8) | (r2 << 4) | r3;

  const cached = EXTREME_DISCARD_CACHE.get(smiKey);
  if (cached) return { bestDiscardIndices: cached.bestDiscardIndices.map((sp) => origIdx[sp]!), bestDrawEv: cached.bestDrawEv };

  const posBucket = precIndex === 0 ? 0 : precIndex === 3 ? 3 : 1;
  const ranks = config.deckMode === "8_REYES" ? DISTINCT_RANKS_8 : DISTINCT_RANKS_4;
  const unseenCounts = ranks.map((r) => baseDeckCount(r, config.deckMode) - ((r0 === r ? 1 : 0) + (r1 === r ? 1 : 0) + (r2 === r ? 1 : 0) + (r3 === r ? 1 : 0)));

  const seenKeepKeys = new Map<number, number>();
  let bestEv = -Infinity;
  let bestSortedDiscard: number[] = [3];

  for (let mask = 1; mask <= 15; mask++) {
    const kept: EffectiveRank[] = [];
    const discardedSortedPos: number[] = [];
    let keepCode = 1;
    for (let pos = 0; pos < 4; pos++) {
      if ((mask & (1 << pos)) !== 0) discardedSortedPos.push(pos);
      else { const rk = sortedRanks[pos]!; kept.push(rk); keepCode = (keepCode << 4) | rk; }
    }
    let ev = seenKeepKeys.get(keepCode);
    if (ev === undefined) {
      ev = computeSynergyKeepEv(kept, ranks, unseenCounts, config, posBucket, mode, synergy);
      seenKeepKeys.set(keepCode, ev);
    }
    if (ev > bestEv) { bestEv = ev; bestSortedDiscard = discardedSortedPos; }
  }

  if (EXTREME_DISCARD_CACHE.size < 8192) EXTREME_DISCARD_CACHE.set(smiKey, { bestDiscardIndices: bestSortedDiscard, bestDrawEv: bestEv });
  return { bestDiscardIndices: bestSortedDiscard.map((sp) => origIdx[sp]!), bestDrawEv: bestEv };
}

export function selectExtremeCpuDiscards(
  view: BotTurnView,
  _params: ExtremeCpuParams = CALIBRATED_EXTREME_PARAMS
): readonly CardId[] {
  const mode = resolveEndgameMode(view);
  if (view.config.enableLaReal) {
    const nonRebonita = view.myHand.filter((c) => !LA_REBONITA_CARD_IDS.has(c.id));
    if (nonRebonita.length === 1 && (mode === "NORMAL" || getEffectiveRank(nonRebonita[0]!, view.config.deckMode) !== 12)) {
      return [nonRebonita[0]!.id];
    }
  }
  const precIndex = view.musCorridoActive ? 1 : getSeatPrecedenceIndex(view.seat, view.manoSeat ?? view.seat);
  const plan = solveExtremeDiscardPlan(view.myHand, view.config, precIndex, mode, resolvePartnerSynergy(view.partnerSignal));
  return plan.bestDiscardIndices.map((idx) => view.myHand[idx]!.id);
}

export function shouldExtremeCpuCutMus(
  view: BotTurnView,
  params: ExtremeCpuParams = CALIBRATED_EXTREME_PARAMS,
  unitFloat = 0.5
): boolean {
  const corrido = view.musCorridoActive === true;
  const manoSeat = view.manoSeat ?? view.seat;
  const precIfCut = corrido ? 0 : getSeatPrecedenceIndex(view.seat, manoSeat);
  const precAfterDraw = corrido ? 1 : precIfCut;
  const discardRounds = view.discardRoundCount ?? 0;
  const is4R = view.config.deckMode === "4_REYES";
  const myTeam = getTeamOfSeat(view.seat);
  const myRem = view.config.targetScore - view.scores[myTeam];
  const oppRem = view.config.targetScore - view.scores[getOpposingTeam(myTeam)];

  const pares = evaluatePares(view.myHand, view.config.deckMode);
  const pts = evaluateHandPoints(view.myHand, view.config);
  const laReal = isLaRealHand(view.myHand, view.config);
  let kings = 0, pitos = 0;
  for (const c of view.myHand) {
    const r = getEffectiveRank(c, view.config.deckMode);
    if (r === 12) kings++; else if (r === 1) pitos++;
  }

  if ((myRem <= 2 || oppRem <= 2) && (kings >= 3 || (kings >= 2 && (precIfCut === 0 || is4R)))) return true;
  if (oppRem <= 2 && pitos >= 3 && kings >= 1) return true;

  const isV1 = params.legacyV1 === true;
  const earlyLancesExposed = kings <= 1 && pitos <= 1 && pares.categoryStrength < 2;
  const partnerSig = view.partnerSignal ?? null;
  const partnerSeat = getPartnerSeat(view.seat);
  const partnerProf = view.tableMemory ? getPosteriorSeatProfile(view.tableMemory, partnerSeat, !isV1) : null;

  if (partnerSig === "TREINTA_Y_UNA" || partnerSig === "DUPLES" || partnerSig === "TRES_REYES" || partnerSig === "TRES_ASES" || partnerSig === "MEDIAS") {
    const dangerousLateCut = oppRem <= 2 && !corrido && earlyLancesExposed && partnerSig !== "TRES_REYES";
    if (!dangerousLateCut) return true;
  }
  if (oppRem <= 2 && earlyLancesExposed && !pts.hasJuego && !corrido) return false;

  const rivalSig = view.interceptedRivalSignal ?? null;
  const rivalSigPrec = view.interceptedRivalSeat != null ? getSeatPrecedenceIndex(view.interceptedRivalSeat, manoSeat) : 1;
  const weBeatRival31 = laReal || (pts.hasJuego && pts.sum === 31 && precIfCut < rivalSigPrec);
  const weBeatRivalDuples = kings === 4 || (pares.category === "DUPLES" && pares.primaryRank === 12 && (pares.secondaryRank === 12 || precIfCut < rivalSigPrec));

  if (rivalSig === "TREINTA_Y_UNA" && weBeatRival31 && !(oppRem === 1 && kings === 0)) return true;
  if ((rivalSig === "DUPLES" && weBeatRivalDuples) || (rivalSig === "MEDIAS" && (pares.category === "DUPLES" || kings === 4))) return true;
  if (rivalSig === "TRES_REYES" && (kings === 4 || (kings === 3 && precIfCut === 0))) return true;
  if (rivalSig === "TRES_ASES" && (pitos === 4 || (pitos === 3 && precIfCut === 0))) return true;

  const rivalDomJuego = rivalSig === "TREINTA_Y_UNA" && !weBeatRival31;
  const rivalDomPares = rivalSig === "DUPLES" && !weBeatRivalDuples;
  const mode = resolveEndgameMode(view);
  const currentEv = evaluateHandCompositeEv(view.myHand, view.config, precIfCut, mode);
  const drawPlan = solveExtremeDiscardPlan(view.myHand, view.config, precAfterDraw, mode, resolvePartnerSynergy(partnerSig));
  const upgradeGain = Math.max(0, drawPlan.bestDrawEv - currentEv);

  const manoPartner = getPartnerSeat(manoSeat);
  const rivalsBothSaidMus = !corrido && myTeam !== getTeamOfSeat(manoSeat) && view.musResponses?.[manoSeat] === "MUS" && view.musResponses?.[manoPartner] === "MUS";
  if (
    rivalsBothSaidMus && myRem > 8 && oppRem > 8 && discardRounds === 0 &&
    pts.sum !== 31 && pares.category !== "DUPLES" &&
    drawPlan.bestDiscardIndices.length === 1 && drawPlan.bestDrawEv >= currentEv - 0.38 && unitFloat < params.musNegroTrapProb
  ) return false;

  if (pts.sum === 31 && !rivalDomJuego && !(oppRem === 1 && kings === 0 && pitos === 0)) return true;
  if (pares.category === "DUPLES" && !rivalDomPares && !(oppRem === 1 && kings === 0 && pitos <= 1)) return true;
  if (pts.sum === 32 && !rivalDomJuego && !(oppRem <= 2 && earlyLancesExposed) && (precIfCut <= 1 || corrido || kings >= 2 || pares.category !== "NONE")) return true;

  const cutMano = is4R ? params.cutMano4R : params.cutMano8R;
  const cutPostre = is4R ? params.cutPostre4R : params.cutPostre8R;
  let threshold = corrido
    ? cutMano + params.cutCorridoOffset - Math.max(0, discardRounds - 1) * params.corridoRoundDecay
    : precIfCut === 0 ? cutMano : precIfCut === 3 ? cutPostre : (cutMano + cutPostre) * (precIfCut === 2 ? 0.48 : 0.54);

  if (view.config.targetScore === 30) threshold /= params.score30TempoScale;
  if (!isV1 && !corrido && precIfCut >= 2 && kings === 0 && !pts.hasJuego) {
    threshold += params.cutterGrandeOutPosTax;
  }
  if (!corrido && view.musResponses) {
    if (view.musResponses[partnerSeat] === "MUS") threshold += params.partnerMusRespect;
    if (rivalsBothSaidMus) threshold -= 0.14;
  }
  if (partnerProf && partnerProf.sampleWeight > 0) {
    if (partnerProf.cutRate > 0.42) threshold += params.partnerCompensationGain * partnerProf.sampleWeight * (partnerProf.cutRate - 0.42) * 2.0;
    else if (partnerProf.cutRate < 0.18) threshold -= params.partnerCompensationGain * partnerProf.sampleWeight * (0.18 - partnerProf.cutRate) * 2.2;
  }
  if (partnerSig === "DOS_REYES" || partnerSig === "DOS_ASES" || partnerSig === "TREINTA_PUNTO") threshold -= 0.65;
  else if (partnerSig === "CIEGO") threshold += 0.85;

  if (rivalDomJuego && upgradeGain > 0.25) threshold += 1.35 * params.cazaExploitConfidence;
  else if (rivalDomPares && upgradeGain > 0.25) threshold += 1.10 * params.cazaExploitConfidence;
  else if (rivalSig === "CIEGO") threshold -= 0.70 * params.cazaExploitConfidence;

  return currentEv - upgradeGain * (is4R ? params.drawUpgradeDiscount4R : params.drawUpgradeDiscount8R) + (unitFloat - 0.5) * 0.20 >= threshold;
}
