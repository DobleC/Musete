import type { LanceId, SeatIndex } from "../types/state.types.js";
import {
  getOpposingTeam,
  getPartnerSeat,
  getSpeakingOrder,
  getTeamOfSeat,
} from "../core/turn-order.js";
import { getEffectiveRank } from "../evaluators/card-ranks.js";
import { CALIBRATED_OPTIMAL_PARAMS, type BotTurnView, type OptimalCpuParams } from "./bot-types.js";
import {
  DISTINCT_RANKS_4,
  baseDeckCount,
  combSmall,
  encodePlayerHand,
  getHandUniverse,
  getLanceKey,
  type EncodedLanceKeys,
} from "./optimal-hand-model.js";

const EQUITY_CACHE = new WeakMap<OptimalCpuParams, Map<number, number>>();
const LANCE_CODE: Readonly<Record<LanceId, number>> = { GRANDE: 0, CHICA: 1, PARES: 2, JUEGO: 3, PUNTO: 4 };

function applySignalFloor(equity: number, view: BotTurnView, lance: LanceId, partnerEligible: boolean): number {
  if (!partnerEligible || !view.partnerSignal) return equity;
  const sig = view.partnerSignal;
  if (
    (lance === "GRANDE" && sig === "TRES_REYES") || (lance === "CHICA" && sig === "TRES_ASES") ||
    (lance === "PARES" && sig === "DUPLES") || (lance === "JUEGO" && sig === "TREINTA_Y_UNA") ||
    (lance === "PUNTO" && sig === "TREINTA_PUNTO")
  ) return Math.max(equity, 0.88);
  if (
    (lance === "GRANDE" && sig === "DOS_REYES") || (lance === "CHICA" && sig === "DOS_ASES") ||
    (lance === "PARES" && sig === "MEDIAS")
  ) return Math.max(equity, 0.70);
  return equity;
}

interface RivalBucketProbs {
  readonly pSN: number;
  readonly pTN: number;
  readonly pSC: number;
  readonly pSA: number;
  readonly pTA: number;
}

function evalRivalBucket(
  view: BotTurnView,
  lance: LanceId,
  params: OptimalCpuParams,
  betIntensity: number,
  discardRounds: number,
  oppHeavyKings: boolean,
  myKey: number,
  rem: readonly number[],
  paresFilter: boolean | null
): RivalBucketProbs {
  let totNorm = 0, strictNorm = 0, tieNorm = 0, totChk = 0, strictChk = 0, totAtt = 0, strictAtt = 0, tieAtt = 0;
  for (const h of getHandUniverse(view.config)) {
    if ((lance === "PARES" && !h.hasPares) || (lance === "JUEGO" && !h.hasJuego) || (lance === "PUNTO" && h.hasJuego)) continue;
    if (paresFilter !== null && h.hasPares !== paresFilter) continue;
    let ways = 1;
    for (const [rk, cnt] of h.counts) { ways *= combSmall(rem[rk] ?? 0, cnt); if (ways === 0) break; }
    if (ways === 0) continue;

    let w = ways * h.wayScale * (1 + discardRounds * params.discardRoundSkew * h.quality);
    if (oppHeavyKings && h.kings >= 2) w *= 1.35;
    const str = h.lanceStrength[lance];
    const wChk = w * Math.max(0.08, 1 - params.rivalPassCap * Math.max(0, str - 0.52));
    const wAtt = betIntensity > 0 ? w * (0.08 + Math.exp(betIntensity * str)) : w;
    const hKey = getLanceKey(h, lance);

    totNorm += w; totChk += wChk; totAtt += wAtt;
    if (myKey > hKey) { strictNorm += w; strictChk += wChk; strictAtt += wAtt; }
    if (myKey >= hKey) { tieNorm += w; tieAtt += wAtt; }
  }
  if (totNorm <= 0) return { pSN: 0.5, pTN: 0.5, pSC: 0.5, pSA: 0.5, pTA: 0.5 };
  const pSN = strictNorm / totNorm, pTN = tieNorm / totNorm;
  return {
    pSN,
    pTN,
    pSC: totChk > 0 ? strictChk / totChk : pSN,
    pSA: totAtt > 0 ? strictAtt / totAtt : pSN,
    pTA: totAtt > 0 ? tieAtt / totAtt : pTN,
  };
}

export function computeOptimalLanceEquity(
  view: BotTurnView,
  lance: LanceId,
  params: OptimalCpuParams = CALIBRATED_OPTIMAL_PARAMS,
  betIntensity = 0,
  preEncoded?: EncodedLanceKeys
): { readonly equity: number; readonly allRivalsChecked: boolean; readonly eligibleRivalCount: number } {
  const myEnc = preEncoded ?? encodePlayerHand(view.myHand, view.config);
  if ((lance === "PARES" && !myEnc.hasPares) || (lance === "JUEGO" && !myEnc.hasJuego)) {
    return { equity: 0, allRivalsChecked: false, eligibleRivalCount: 1 };
  }

  const myTeam = getTeamOfSeat(view.seat);
  const oppTeam = getOpposingTeam(myTeam);
  const betting = view.currentBetting;
  const eligible: readonly SeatIndex[] = betting?.eligibleSeats ?? getSpeakingOrder(view.manoSeat ?? 0);
  const myIdx = Math.max(0, eligible.indexOf(view.seat));

  let aheadCount = 0, behindCount = 0;
  const rivalSeats: SeatIndex[] = [];
  for (let i = 0; i < eligible.length; i++) {
    const s = eligible[i]!;
    if (getTeamOfSeat(s) === myTeam) continue;
    rivalSeats.push(s);
    if (i < myIdx) aheadCount++;
    else if (i > myIdx) behindCount++;
  }
  const eligibleRivalCount = aheadCount + behindCount;
  if (eligibleRivalCount === 0) return { equity: 1, allRivalsChecked: true, eligibleRivalCount: 0 };

  const paresDecls = lance === "PUNTO" ? (view.paresDeclarations ?? null) : null;
  const r0Pares: boolean | null = paresDecls && rivalSeats[0] !== undefined ? paresDecls[rivalSeats[0]] : null;
  const r1Pares: boolean | null = paresDecls && rivalSeats[1] !== undefined ? paresDecls[rivalSeats[1]] : r0Pares;
  const puntoParesCode = paresDecls === null ? 0 : 1 + (r0Pares ? 2 : 0) + (r1Pares ? 1 : 0);

  const discardRounds = Math.min(3, view.discardRoundCount ?? 0);
  const gRec = view.completedLances?.GRANDE;
  const oppHeavyKings = Boolean(lance === "CHICA" && gRec && (gRec.committedBet >= 2 || gRec.dejadaWinnerTeam === oppTeam));

  let paramCache = EQUITY_CACHE.get(params);
  if (!paramCache) { paramCache = new Map<number, number>(); EQUITY_CACHE.set(params, paramCache); }
  const intBucket = betIntensity <= 0 ? 0 : Math.min(15, Math.round(betIntensity * 2));
  const stateHeader = ((((((((LANCE_CODE[lance] * 2 + (view.config.deckMode === "4_REYES" ? 1 : 0)) * 2 +
    (view.config.enableLaReal ? 1 : 0)) * 2 + (myEnc.juegoKey & 1)) * 3 + aheadCount) * 3 +
    behindCount) * 4 + discardRounds) * 2 + (oppHeavyKings ? 1 : 0)) * 16 + intBucket) * 5 + puntoParesCode;
  const numCacheKey = stateHeader * 65536 + myEnc.grandeKey;

  let rawEquity = paramCache.get(numCacheKey);
  if (rawEquity === undefined) {
    const rem = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const r of DISTINCT_RANKS_4) rem[r] = baseDeckCount(r, view.config.deckMode);
    for (const card of view.myHand) { const r = getEffectiveRank(card, view.config.deckMode); rem[r] = (rem[r] ?? 0) - 1; }

    const myKey = getLanceKey(myEnc, lance);
    const b0 = evalRivalBucket(view, lance, params, betIntensity, discardRounds, oppHeavyKings, myKey, rem, r0Pares);
    const b1 = r1Pares === r0Pares ? b0 : evalRivalBucket(view, lance, params, betIntensity, discardRounds, oppHeavyKings, myKey, rem, r1Pares);
    rawEquity =
      eligibleRivalCount === 1
        ? (aheadCount === 1 ? (betIntensity <= 0 ? b0.pSC : b0.pSA) : (betIntensity <= 0 ? b0.pTN : b0.pTA))
        : betIntensity <= 0
          ? (aheadCount === 2 ? b0.pSC * b1.pSC : behindCount === 2 ? b0.pTN * b1.pTN : b0.pSC * b1.pTN)
          : aheadCount === 2
            ? 0.5 * (b0.pSA * b1.pSN + b0.pSN * b1.pSA)
            : behindCount === 2
              ? 0.5 * (b0.pTA * b1.pTN + b0.pTN * b1.pTA)
              : 0.5 * (b0.pSA * b1.pTN + b0.pSN * b1.pTA);
    if (paramCache.size < 16384) paramCache.set(numCacheKey, rawEquity);
  }

  const partnerSeat = getPartnerSeat(view.seat);
  const partnerEligible = eligible.includes(partnerSeat);
  let equity = applySignalFloor(rawEquity, view, lance, partnerEligible);
  if (betIntensity > 0 && partnerEligible && betting?.defendingResponses[partnerSeat] === "NO_QUIERO") {
    equity = 1 - (1 - equity) * 0.95;
  }
  return { equity, allRivalsChecked: behindCount === 0, eligibleRivalCount };
}
