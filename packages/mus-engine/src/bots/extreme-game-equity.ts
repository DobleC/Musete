import type { TargetScore } from "../types/config.types.js";
import { SEATS, type LanceId } from "../types/state.types.js";
import { getOpposingTeam, getSeatPrecedenceIndex, getTeamOfSeat } from "../core/turn-order.js";
import { evaluatePares } from "../evaluators/pares.js";
import type { BotTurnView } from "./bot-types.js";
import { encodePlayerHand, type EncodedLanceKeys } from "./optimal-hand-model.js";

export interface GameEquityCallThresholdArgs {
  readonly myScore: number;
  readonly oppScore: number;
  readonly targetScore: TargetScore;
  readonly dejadaLoss: number;
  readonly totalBet: number;
  readonly myExtraBonus: number;
  readonly oppExtraBonus: number;
}

export interface EndgameSettlementHorizon {
  readonly lance: LanceId;
  readonly myRemaining: number;
  readonly oppRemaining: number;
  readonly myExpectedPriorStones: number;
  readonly oppDangerPriorStones: number;
  readonly oppThreatensEarlyExit: number;
  readonly myGuaranteedPriorExit: boolean;
  readonly dejadaWinsGameForUs: boolean;
  readonly dejadaLosesGameToRival: boolean;
}

/**
 * Symmetric per-scoring-event stone award distribution `(stones, probability)`.
 * Sums to 1.0 (~5.6 stones/hand across teams + rare accepted Ordago tail).
 * Guarantees exact `W_T(s, s) = 0.50` and exact boundary curvature near `T - 5 .. T - 1`.
 */
const AWARD_KERNEL: readonly (readonly [number, number])[] = [
  [1, 0.40], [2, 0.24], [3, 0.15], [4, 0.09], [5, 0.05], [6, 0.03], [8, 0.02], [40, 0.02],
];

function buildWinProbTable(target: TargetScore): readonly (readonly number[])[] {
  const rows: number[][] = Array.from({ length: target + 1 }, () => new Array<number>(target + 1).fill(0));
  for (let o = 0; o < target; o++) rows[target]![o] = 1;
  rows[target]![target] = 0.5;

  for (let s = target - 1; s >= 0; s--) {
    const row = rows[s]!;
    row[target] = 0;
    for (let o = target - 1; o >= 0; o--) {
      if (s === o) { row[o] = 0.5; continue; }
      let acc = 0;
      for (const [d, p] of AWARD_KERNEL) {
        const nextMy = s + d >= target ? target : s + d;
        const nextOpp = o + d >= target ? target : o + d;
        acc += 0.5 * p * (rows[nextMy]![o]! + row[nextOpp]!);
      }
      row[o] = acc;
    }
  }
  return rows;
}

const WIN_PROB_40 = buildWinProbTable(40);
const WIN_PROB_30 = buildWinProbTable(30);

export function getGameWinProbability(myScore: number, oppScore: number, targetScore: TargetScore): number {
  if (myScore >= targetScore && oppScore >= targetScore) return 0.5;
  if (myScore >= targetScore) return 1;
  if (oppScore >= targetScore) return 0;
  const s = Math.max(0, Math.floor(myScore));
  const o = Math.max(0, Math.floor(oppScore));
  return (targetScore === 30 ? WIN_PROB_30 : WIN_PROB_40)[s]?.[o] ?? 0.5;
}

export function computeGameEquityCallThreshold(args: GameEquityCallThresholdArgs): number {
  const wWin = getGameWinProbability(args.myScore + args.totalBet + args.myExtraBonus, args.oppScore, args.targetScore);
  const wLose = getGameWinProbability(args.myScore, args.oppScore + args.totalBet + args.oppExtraBonus, args.targetScore);
  const foldImmediateExit = args.oppScore + args.dejadaLoss >= args.targetScore;
  const wFold = foldImmediateExit
    ? 0
    : getGameWinProbability(args.myScore, args.oppScore + args.dejadaLoss + args.oppExtraBonus, args.targetScore);
  const denom = wWin - wLose;
  if (denom <= 1e-9) return wFold <= wLose ? 0 : 1;
  return Math.min(1, Math.max(0, (wFold - wLose) / denom));
}

export function computeOrdagoWinThreshold(
  myScore: number,
  oppScore: number,
  targetScore: TargetScore,
  dejadaLoss: number
): number {
  return getGameWinProbability(myScore, oppScore + Math.max(0, dejadaLoss), targetScore);
}

function estimateTeamLanceWinProb(
  view: BotTurnView,
  myEnc: EncodedLanceKeys,
  priorLance: "GRANDE" | "CHICA" | "PARES",
  contestedQuiero: boolean
): { readonly pMyWin: number; readonly guaranteedMyWin: boolean } {
  const isMano = getSeatPrecedenceIndex(view.seat, view.manoSeat ?? view.seat) === 0;
  const is4R = view.config.deckMode === "4_REYES";
  const partnerSig = view.partnerSignal;
  const rivalSig = view.interceptedRivalSignal;

  if (priorLance === "GRANDE" || priorLance === "CHICA") {
    const cnt = priorLance === "GRANDE" ? myEnc.kings : myEnc.pitos;
    const topSig = priorLance === "GRANDE" ? "TRES_REYES" : "TRES_ASES";
    const pairSig = priorLance === "GRANDE" ? "DOS_REYES" : "DOS_ASES";
    if (cnt === 4 || (cnt === 3 && isMano && is4R)) return { pMyWin: 1, guaranteedMyWin: true };
    let p = cnt === 3 ? 0.89 : cnt === 2 ? 0.64 : cnt === 1 ? 0.41 : 0.29;
    if (partnerSig === topSig) p = Math.max(p, 0.90);
    else if (partnerSig === pairSig) p = Math.max(p, 0.68);
    if (rivalSig === topSig) p = Math.min(p, 0.12);
    if (contestedQuiero) p *= 0.90;
    return { pMyWin: Math.min(0.98, Math.max(0.02, p)), guaranteedMyWin: false };
  }

  const pCat = myEnc.paresKey >> 8;
  const pPri = (myEnc.paresKey >> 4) & 15;
  if (pCat === 3 && pPri === 12 && (isMano || is4R)) return { pMyWin: 1, guaranteedMyWin: true };
  let p = pCat === 3 ? 0.87 : pCat === 2 ? 0.68 : pCat === 1 ? (pPri === 12 ? 0.52 : 0.34) : 0.30;
  if (partnerSig === "DUPLES") p = Math.max(p, 0.88);
  else if (partnerSig === "MEDIAS") p = Math.max(p, 0.68);
  if (rivalSig === "DUPLES") p = Math.min(p, 0.14);
  if (contestedQuiero) p *= 0.88;
  return { pMyWin: Math.min(0.98, Math.max(0.02, p)), guaranteedMyWin: false };
}

function foldRivalStoneEvent(pmf: Float64Array, oppRemaining: number, probRivalScores: number, stones: number): number {
  if (stones <= 0 || probRivalScores <= 0) return 0;
  let exitMass = 0;
  for (let cur = oppRemaining - 1; cur >= 0; cur--) {
    const mass = pmf[cur] ?? 0;
    if (mass <= 0) continue;
    pmf[cur] = mass * (1 - probRivalScores);
    const next = cur + stones;
    if (next >= oppRemaining) exitMass += mass * probRivalScores;
    else pmf[next] = (pmf[next] ?? 0) + mass * probRivalScores;
  }
  return exitMass;
}

const SETTLEMENT_INDEX: Readonly<Record<LanceId, number>> = { GRANDE: 0, CHICA: 1, PARES: 2, JUEGO: 3, PUNTO: 3 };

export function computeEndgameHorizon(view: BotTurnView, lance: LanceId): EndgameSettlementHorizon {
  const myTeam = getTeamOfSeat(view.seat);
  const oppTeam = getOpposingTeam(myTeam);
  const target = view.config.targetScore;
  const myScore = view.scores[myTeam];
  const oppScore = view.scores[oppTeam];
  const myRemaining = Math.max(0, target - myScore);
  const oppRemaining = Math.max(0, target - oppScore);

  const prevBet = view.currentBetting?.previousCommittedBet ?? 0;
  const activeOffer = view.currentBetting?.currentOffer;
  const dejadaGain =
    view.currentBetting?.status === "AWAITING_DEFENSE" && typeof activeOffer === "number" ? prevBet + activeOffer : 1;
  const dejadaWinsGameForUs = myScore + dejadaGain >= target;
  const dejadaLosesGameToRival = oppScore + Math.max(1, prevBet) >= target;

  const stage = SETTLEMENT_INDEX[lance];
  const myEnc = encodePlayerHand(view.myHand, view.config);
  const pmf = new Float64Array(oppRemaining + 1);
  if (oppRemaining > 0) pmf[0] = 1;

  let myExpectedPriorStones = 0;
  let oppDangerPriorStones = 0;
  let myGuaranteedStones = 0;
  let oppExitProb = oppRemaining <= 0 ? 1 : 0;

  const priorOrder: readonly ("GRANDE" | "CHICA")[] = ["GRANDE", "CHICA"];
  for (let idx = 0; idx < priorOrder.length; idx++) {
    if (stage <= idx) break;
    const pl = priorOrder[idx]!;
    const rec = view.completedLances?.[pl];
    if (!rec || (rec.resolution !== "PASS" && rec.resolution !== "QUIERO")) continue;
    const pts = rec.resolution === "PASS" ? 1 : rec.committedBet;
    const { pMyWin, guaranteedMyWin } = estimateTeamLanceWinProb(view, myEnc, pl, rec.resolution === "QUIERO");
    myExpectedPriorStones += pts * pMyWin;
    oppDangerPriorStones += pts * (1 - pMyWin);
    if (guaranteedMyWin) myGuaranteedStones += pts;
    oppExitProb += foldRivalStoneEvent(pmf, oppRemaining, 1 - pMyWin, pts);
  }

  if (stage > 2) {
    const pRec = view.completedLances?.PARES;
    const decls = view.paresDeclarations;
    let myParesMin = 0;
    let oppParesCount = 0;
    if (decls) {
      for (const s of SEATS) {
        if (!decls[s]) continue;
        if (getTeamOfSeat(s) === myTeam) {
          myParesMin += s === view.seat ? evaluatePares(view.myHand, view.config.deckMode).intrinsicPoints : 1;
        } else oppParesCount += 1;
      }
    }
    const estOppBonus = Math.max(1, Math.round(Math.max(1, oppParesCount) * (view.config.deckMode === "4_REYES" ? 1.4 : 1.8)));
    if (pRec?.resolution === "UNCONTESTED") {
      if (myParesMin > 0) { myExpectedPriorStones += myParesMin; myGuaranteedStones += myParesMin; }
      else if (oppParesCount > 0) {
        oppDangerPriorStones += estOppBonus;
        oppExitProb += foldRivalStoneEvent(pmf, oppRemaining, 1, estOppBonus);
      }
    } else if (pRec?.resolution === "DEJADA") {
      if (pRec.dejadaWinnerTeam === myTeam) {
        const pts = Math.max(1, myParesMin);
        myExpectedPriorStones += pts;
        myGuaranteedStones += pts;
      } else if (pRec.dejadaWinnerTeam === oppTeam) {
        oppDangerPriorStones += estOppBonus;
        oppExitProb += foldRivalStoneEvent(pmf, oppRemaining, 1, estOppBonus);
      }
    } else if (pRec && (pRec.resolution === "PASS" || pRec.resolution === "QUIERO")) {
      const { pMyWin, guaranteedMyWin } = estimateTeamLanceWinProb(view, myEnc, "PARES", pRec.resolution === "QUIERO");
      const myTot = pRec.committedBet + Math.max(1, myParesMin);
      const oppTot = pRec.committedBet + estOppBonus;
      myExpectedPriorStones += myTot * pMyWin;
      oppDangerPriorStones += oppTot * (1 - pMyWin);
      if (guaranteedMyWin) myGuaranteedStones += myTot;
      oppExitProb += foldRivalStoneEvent(pmf, oppRemaining, 1 - pMyWin, oppTot);
    }
  }

  return {
    lance,
    myRemaining,
    oppRemaining,
    myExpectedPriorStones,
    oppDangerPriorStones,
    oppThreatensEarlyExit: Math.min(1, Math.max(0, oppExitProb)),
    myGuaranteedPriorExit: myRemaining > 0 && myGuaranteedStones >= myRemaining,
    dejadaWinsGameForUs,
    dejadaLosesGameToRival,
  };
}
