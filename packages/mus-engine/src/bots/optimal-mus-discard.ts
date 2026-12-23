import type { CardId, EffectiveRank, PlayerHand } from "../types/cards.types.js";
import type { RoomRulesConfig } from "../types/config.types.js";
import {
  getOpposingTeam,
  getPartnerSeat,
  getSeatPrecedenceIndex,
  getTeamOfSeat,
} from "../core/turn-order.js";
import {
  LA_REBONITA_CARD_IDS,
  getEffectiveRank,
  isLaRealHand,
} from "../evaluators/card-ranks.js";
import { evaluateHandPoints } from "../evaluators/juego-punto.js";
import { evaluatePares } from "../evaluators/pares.js";
import { CALIBRATED_OPTIMAL_PARAMS, type BotTurnView, type OptimalCpuParams } from "./bot-types.js";
import {
  DISTINCT_RANKS_4,
  DISTINCT_RANKS_8,
  baseDeckCount,
  combSmall,
  evaluateRankTupleEv,
  type EndgameDiscardMode,
} from "./optimal-hand-model.js";

export function evaluateHandCompositeEv(
  hand: PlayerHand,
  config: RoomRulesConfig,
  precIndex = 1,
  mode: EndgameDiscardMode = "NORMAL"
): number {
  return evaluateRankTupleEv(
    getEffectiveRank(hand[0], config.deckMode),
    getEffectiveRank(hand[1], config.deckMode),
    getEffectiveRank(hand[2], config.deckMode),
    getEffectiveRank(hand[3], config.deckMode),
    config,
    precIndex,
    mode,
    isLaRealHand(hand, config)
  );
}

interface DiscardPlanEntry {
  readonly bestDiscardIndices: readonly number[];
  readonly bestDrawEv: number;
}

const DISCARD_PLAN_CACHE = new Map<number, DiscardPlanEntry>();

function computeExactKeepEv(
  kept: readonly EffectiveRank[],
  ranks: readonly EffectiveRank[],
  unseenCounts: readonly number[],
  config: RoomRulesConfig,
  precIndex: number,
  mode: EndgameDiscardMode
): number {
  const needed = 4 - kept.length;
  const totalWays = combSmall(36, needed);
  const scratch: EffectiveRank[] = [...kept];
  let weightedSum = 0;

  function dfs(idx: number, rem: number, ways: number): void {
    if (rem === 0) {
      weightedSum += ways * evaluateRankTupleEv(scratch[0] ?? 1, scratch[1] ?? 1, scratch[2] ?? 1, scratch[3] ?? 1, config, precIndex, mode);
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

function getEndgameMode(view: BotTurnView): EndgameDiscardMode {
  const myTeam = getTeamOfSeat(view.seat);
  const oppTeam = getOpposingTeam(myTeam);
  if (view.config.targetScore - view.scores[oppTeam] <= 2) return "STOPPER";
  if (view.config.targetScore - view.scores[myTeam] <= 2) return "CLOSE_FAST";
  return "NORMAL";
}

function solveOptimalDiscardPlan(
  hand: PlayerHand,
  config: RoomRulesConfig,
  precIndex: number,
  mode: EndgameDiscardMode
): DiscardPlanEntry {
  let i0 = 0, i1 = 1, i2 = 2, i3 = 3;
  let r0 = getEffectiveRank(hand[0], config.deckMode);
  let r1 = getEffectiveRank(hand[1], config.deckMode);
  let r2 = getEffectiveRank(hand[2], config.deckMode);
  let r3 = getEffectiveRank(hand[3], config.deckMode);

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
    ((config.enablePerete ? 1 : 0) << 22) |
    (modeCode << 20) | (posCode << 18) | ((config.deckMode === "4_REYES" ? 1 : 0) << 17) |
    ((config.enableLaReal ? 1 : 0) << 16) | (r0 << 12) | (r1 << 8) | (r2 << 4) | r3;

  const cached = DISCARD_PLAN_CACHE.get(smiKey);
  if (cached) {
    return { bestDiscardIndices: cached.bestDiscardIndices.map((sp) => origIdx[sp]!), bestDrawEv: cached.bestDrawEv };
  }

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
      ev = computeExactKeepEv(kept, ranks, unseenCounts, config, posBucket, mode);
      seenKeepKeys.set(keepCode, ev);
    }
    if (ev > bestEv) { bestEv = ev; bestSortedDiscard = discardedSortedPos; }
  }

  if (DISCARD_PLAN_CACHE.size < 4096) {
    DISCARD_PLAN_CACHE.set(smiKey, { bestDiscardIndices: bestSortedDiscard, bestDrawEv: bestEv });
  }
  return { bestDiscardIndices: bestSortedDiscard.map((sp) => origIdx[sp]!), bestDrawEv: bestEv };
}

export function selectOptimalCpuDiscards(view: BotTurnView): readonly CardId[] {
  const mode = getEndgameMode(view);
  if (view.config.enableLaReal) {
    const nonRebonita = view.myHand.filter((c) => !LA_REBONITA_CARD_IDS.has(c.id));
    if (
      nonRebonita.length === 1 &&
      (mode === "NORMAL" || getEffectiveRank(nonRebonita[0]!, view.config.deckMode) !== 12)
    ) {
      return [nonRebonita[0]!.id];
    }
  }
  const manoSeat = view.manoSeat ?? view.seat;
  const precIndex = view.musCorridoActive ? 1 : getSeatPrecedenceIndex(view.seat, manoSeat);
  const plan = solveOptimalDiscardPlan(view.myHand, view.config, precIndex, mode);
  return plan.bestDiscardIndices.map((idx) => view.myHand[idx]!.id);
}

export function shouldOptimalCpuCutMus(
  view: BotTurnView,
  params: OptimalCpuParams = CALIBRATED_OPTIMAL_PARAMS,
  unitFloat = 0.5
): boolean {
  const sig = view.partnerSignal;
  if (sig === "TREINTA_Y_UNA" || sig === "DUPLES" || sig === "TRES_REYES" || sig === "TRES_ASES" || sig === "MEDIAS") {
    return true;
  }

  const corrido = view.musCorridoActive === true;
  const manoSeat = view.manoSeat ?? view.seat;
  const precIfCut = corrido ? 0 : getSeatPrecedenceIndex(view.seat, manoSeat);
  const precAfterDraw = corrido ? 1 : precIfCut;
  const discardRounds = view.discardRoundCount ?? 0;

  const myTeam = getTeamOfSeat(view.seat);
  const myRem = view.config.targetScore - view.scores[myTeam];
  const oppRem = view.config.targetScore - view.scores[getOpposingTeam(myTeam)];

  const pares = evaluatePares(view.myHand, view.config.deckMode);
  const pts = evaluateHandPoints(view.myHand, view.config);
  let kings = 0, pitos = 0;
  for (const c of view.myHand) {
    const r = getEffectiveRank(c, view.config.deckMode);
    if (r === 12) kings++;
    else if (r === 1) pitos++;
  }

  if (pts.sum === 31 || pares.category === "DUPLES") return true;
  if (pts.sum === 32 && (precIfCut <= 1 || corrido || kings >= 2 || pares.category !== "NONE")) return true;
  if (myRem === 1 && (kings >= 3 || (kings >= 2 && (precIfCut === 0 || view.config.deckMode === "4_REYES")))) return true;
  if (oppRem <= 2) {
    if (kings >= 3 || pitos >= 3 || (kings >= 2 && (precIfCut <= 1 || pitos >= 1))) return true;
    if (kings <= 1 && pitos <= 1 && !pts.hasJuego && pares.categoryStrength < 2) return false;
  }

  const mode = getEndgameMode(view);
  const currentEv = evaluateHandCompositeEv(view.myHand, view.config, precIfCut, mode);
  const drawPlan = solveOptimalDiscardPlan(view.myHand, view.config, precAfterDraw, mode);
  const upgradeGain = Math.max(0, drawPlan.bestDrawEv - currentEv);

  let threshold = corrido
    ? params.cutThresholdCorrido - Math.max(0, discardRounds - 2) * params.corridoLateRoundDiscount
    : precIfCut === 0 ? params.cutThresholdMano
    : precIfCut === 3 ? params.cutThresholdPostre
    : (params.cutThresholdMano + params.cutThresholdPostre) * (precIfCut === 2 ? 0.48 : 0.54);

  if (!corrido && view.musResponses) {
    const partnerSeat = getPartnerSeat(view.seat);
    if (view.musResponses[partnerSeat] === "MUS") {
      threshold += 0.24;
    }
    const manoPartner = getPartnerSeat(manoSeat);
    if (
      myTeam !== getTeamOfSeat(manoSeat) &&
      view.musResponses[manoSeat] === "MUS" &&
      view.musResponses[manoPartner] === "MUS"
    ) {
      threshold -= 0.12;
    }
  }

  if (sig === "DOS_REYES" || sig === "DOS_ASES" || sig === "TREINTA_PUNTO") threshold -= 0.65;
  if (sig === "CIEGO") threshold += 0.85;

  return currentEv - upgradeGain * params.drawUpgradeWeight + (unitFloat - 0.5) * 0.24 >= threshold;
}
