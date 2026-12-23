import type { LanceId, SeatIndex, SignalCode } from "../types/state.types.js";
import { getOpposingTeam, getPartnerSeat, getSpeakingOrder, getTeamOfSeat } from "../core/turn-order.js";
import { getEffectiveRank } from "../evaluators/card-ranks.js";
import type { BotTurnView } from "./bot-types.js";
import { CALIBRATED_EXTREME_PARAMS, type ExtremeCpuParams } from "./extreme-params.js";
import {
  DISTINCT_RANKS_4, baseDeckCount, combSmall, encodePlayerHand, getHandUniverse, getLanceKey,
  type CanonicalHand, type EncodedLanceKeys,
} from "./optimal-hand-model.js";
import { getPosteriorSeatProfile, type PosteriorSeatProfile } from "./public-table-memory.js";

export interface ExtremeLanceEquityResult {
  readonly equity: number;
  readonly soloEquity: number;
  readonly allRivalsChecked: boolean;
  readonly eligibleRivalCount: number;
  readonly avgRivalFoldRate: number;
  readonly avgRivalAggrRate: number;
  readonly avgRivalBluffRate: number;
  readonly avgRivalSampleWeight: number;
}

const DEFAULT_PROFILE: PosteriorSeatProfile = {
  cutRate: 0.30, aggrRate: 0.32, foldRate: 0.74, bluffRate: 0.12, sampleWeight: 0,
};

interface RivalBucketProbs {
  readonly pSN: number; readonly pTN: number; readonly pSC: number; readonly pSA: number; readonly pTA: number;
}

const BUCKET_CACHE = new Map<string, RivalBucketProbs>();

export function matchesCanonicalSignal(h: CanonicalHand, sig: SignalCode): boolean {
  switch (sig) {
    case "TREINTA_Y_UNA": return h.hasJuego && (h.juegoKey >> 1) === 8;
    case "TREINTA_PUNTO": return !h.hasJuego && h.puntoKey === 30;
    case "DUPLES": return (h.paresKey >> 8) === 3;
    case "MEDIAS": return (h.paresKey >> 8) === 2;
    case "TRES_REYES": return h.kings >= 3;
    case "DOS_REYES": return h.kings === 2;
    case "TRES_ASES": return h.pitos >= 3;
    case "DOS_ASES": return h.pitos === 2;
    case "CIEGO": return h.kings === 0 && h.pitos === 0 && !h.hasPares && !h.hasJuego;
  }
}

function buildSpilloverDeck(rem: readonly number[], sig: SignalCode | null, conf: number): readonly number[] {
  if (!sig) return rem;
  const copy = [...rem];
  if (sig === "TRES_REYES" || sig === "DOS_REYES") {
    copy[12] = Math.max(0, (copy[12] ?? 0) - Math.round((sig === "TRES_REYES" ? 3 : 2) * conf));
  } else if (sig === "TRES_ASES" || sig === "DOS_ASES") {
    copy[1] = Math.max(0, (copy[1] ?? 0) - Math.round((sig === "TRES_ASES" ? 3 : 2) * conf));
  }
  return copy;
}

function evalExtremeRivalBucket(
  view: BotTurnView, lance: LanceId, params: ExtremeCpuParams, betIntensity: number,
  discardRounds: number, grandeSignalMode: number, myEnc: EncodedLanceKeys, myKey: number, rem: readonly number[],
  paresFilter: boolean | null, rivalProfile: PosteriorSeatProfile, directSignal: SignalCode | null, falseSignalEps: number,
  canUseCache: boolean
): RivalBucketProbs {
  const sw = rivalProfile.sampleWeight;
  const bluffExcess = Math.max(0, rivalProfile.bluffRate - 0.16) * 2.6 + Math.max(0, rivalProfile.aggrRate - 0.38) * 1.1;
  const tightExcess = Math.max(0, 0.24 - rivalProfile.aggrRate) * 2.0 + Math.max(0, 0.08 - rivalProfile.bluffRate) * 2.0;
  const skewMult = Math.max(0.22, 1 - params.adaptBluffCatchGain * sw * bluffExcess + params.adaptTightRespectGain * sw * tightExcess);
  const seatBetSkew = betIntensity > 0 ? Math.round(betIntensity * skewMult * 4) / 4 : 0;
  const bluffFloor = betIntensity > 0 ? Math.round((0.08 + sw * Math.max(0, rivalProfile.bluffRate - 0.16) * params.adaptBluffCatchGain * 3.4) * 25) / 25 : 0.08;
  const seatPassCap = Math.round(Math.min(0.92, Math.max(0.15, params.baseRivalPassCap + sw * (rivalProfile.aggrRate - 0.32) * 0.80)) * 20) / 20;

  let cacheKey = "";
  if (canUseCache && directSignal === null) {
    cacheKey = `${view.config.deckMode === "4_REYES" ? 1 : 0}:${view.config.enableLaReal ? 1 : 0}:${lance}:${myEnc.grandeKey}:${myEnc.juegoKey & 1}:${discardRounds}:${grandeSignalMode}:${paresFilter === null ? 2 : paresFilter ? 1 : 0}:${seatBetSkew}:${bluffFloor}:${seatPassCap}`;
    const hit = BUCKET_CACHE.get(cacheKey);
    if (hit) return hit;
  }

  const is4R = view.config.deckMode === "4_REYES";
  let totNorm = 0, strictNorm = 0, tieNorm = 0, totChk = 0, strictChk = 0, totAtt = 0, strictAtt = 0, tieAtt = 0;
  for (const h of getHandUniverse(view.config)) {
    if ((lance === "PARES" && !h.hasPares) || (lance === "JUEGO" && !h.hasJuego) || (lance === "PUNTO" && h.hasJuego)) continue;
    if (paresFilter !== null && h.hasPares !== paresFilter) continue;

    let ways = 1;
    for (const [rk, cnt] of h.counts) { ways *= combSmall(rem[rk] ?? 0, cnt); if (ways === 0) break; }
    if (ways === 0) continue;

    let w = ways * h.wayScale * (1 + discardRounds * 0.32 * h.quality);
    if (grandeSignalMode === 1 && h.kings >= (is4R ? 1 : 2)) w *= 1.35;
    else if (grandeSignalMode === -1 && h.kings >= (is4R ? 2 : 3)) w *= 0.38;
    if (directSignal !== null) w *= matchesCanonicalSignal(h, directSignal) ? 1.0 : falseSignalEps;

    let str = h.lanceStrength[lance];
    if (is4R) {
      if (lance === "GRANDE") str = h.kings >= 2 ? 0.92 : h.kings === 1 ? 0.64 : (h.grandeKey >> 12) === 11 ? 0.36 : 0.10;
      else if (lance === "CHICA") str = h.pitos >= 2 ? 0.92 : h.pitos === 1 ? 0.62 : (h.grandeKey & 15) === 2 ? 0.50 : 0.12;
      else if (lance === "PARES" && (h.paresKey >> 8) === 1) str = ((h.paresKey >> 4) & 15) >= 10 ? 0.66 : 0.48;
    }
    const wChk = w * Math.max(0.08, 1 - seatPassCap * Math.max(0, str - 0.52));
    const wAtt = seatBetSkew > 0 ? w * (bluffFloor + Math.exp(seatBetSkew * str)) : w;
    const hKey = getLanceKey(h, lance);

    totNorm += w; totChk += wChk; totAtt += wAtt;
    if (myKey > hKey) { strictNorm += w; strictChk += wChk; strictAtt += wAtt; }
    if (myKey >= hKey) { tieNorm += w; tieAtt += wAtt; }
  }

  const res: RivalBucketProbs = totNorm <= 0
    ? { pSN: 0.5, pTN: 0.5, pSC: 0.5, pSA: 0.5, pTA: 0.5 }
    : { pSN: strictNorm / totNorm, pTN: tieNorm / totNorm, pSC: totChk > 0 ? strictChk / totChk : strictNorm / totNorm, pSA: totAtt > 0 ? strictAtt / totAtt : strictNorm / totNorm, pTA: totAtt > 0 ? tieAtt / totAtt : tieNorm / totNorm };
  if (cacheKey) { if (BUCKET_CACHE.size >= 32768) BUCKET_CACHE.clear(); BUCKET_CACHE.set(cacheKey, res); }
  return res;
}

function combineBuckets(b0: RivalBucketProbs, b1: RivalBucketProbs, cnt: number, ahead: number, behind: number, betInt: number): number {
  if (cnt === 1) return ahead === 1 ? (betInt <= 0 ? b0.pSC : b0.pSA) : (betInt <= 0 ? b0.pTN : b0.pTA);
  if (betInt <= 0) return ahead === 2 ? b0.pSC * b1.pSC : behind === 2 ? b0.pTN * b1.pTN : b0.pSC * b1.pTN;
  if (ahead === 2) return 0.5 * (b0.pSA * b1.pSN + b0.pSN * b1.pSA);
  if (behind === 2) return 0.5 * (b0.pTA * b1.pTN + b0.pTN * b1.pTA);
  return 0.5 * (b0.pSA * b1.pTN + b0.pSN * b1.pTA);
}

function applyCalibratedPartnerBoost(
  soloEq: number, view: BotTurnView, lance: LanceId, pSeat: SeatIndex, pEligible: boolean, betIntensity: number
): number {
  if (!pEligible || !view.partnerSignal) return soloEq;
  const betting = view.currentBetting;
  const partnerAlreadyFolded = betIntensity > 0 && betting?.defendingResponses[pSeat] === "NO_QUIERO";
  if (partnerAlreadyFolded && (betting?.status === "AWAITING_ORDAGO_DEFENSE" || betIntensity >= 3.2)) return soloEq;

  const sig = view.partnerSignal;
  const is4R = view.config.deckMode === "4_REYES";
  let baseEq = 0;
  if (
    (lance === "GRANDE" && sig === "TRES_REYES") || (lance === "CHICA" && sig === "TRES_ASES") ||
    (lance === "PARES" && sig === "DUPLES") || (lance === "JUEGO" && sig === "TREINTA_Y_UNA") ||
    (lance === "PUNTO" && sig === "TREINTA_PUNTO")
  ) baseEq = betting?.status === "AWAITING_ORDAGO_DEFENSE" && !is4R && (lance === "GRANDE" || lance === "CHICA") ? 0.74 : 0.88;
  else if ((lance === "GRANDE" && sig === "DOS_REYES") || (lance === "CHICA" && sig === "DOS_ASES")) {
    baseEq = betting?.status === "AWAITING_ORDAGO_DEFENSE" ? 0.25 : is4R ? 0.74 : betIntensity > 0 ? 0.58 : 0.68;
  } else if (lance === "PARES" && (sig === "MEDIAS" || sig === "TRES_REYES" || sig === "TRES_ASES")) {
    baseEq = betting?.status === "AWAITING_ORDAGO_DEFENSE" ? 0.55 : 0.72;
  } else if (lance === "JUEGO" && sig === "TRES_REYES") {
    baseEq = betIntensity > 0 ? 0.52 : 0.62;
  }
  if (baseEq <= 0) return soloEq;

  const pProf = view.tableMemory ? getPosteriorSeatProfile(view.tableMemory, pSeat) : DEFAULT_PROFILE;
  const trust = Math.max(0.55, 1 - pProf.sampleWeight * Math.max(0, pProf.bluffRate - 0.18) * 1.45);
  const effPartner = baseEq * trust * (partnerAlreadyFolded ? 0.72 : 1);
  return Math.max(effPartner, 1 - (1 - soloEq) * (1 - effPartner * 0.42));
}

export function computeExtremeLanceEquity(
  view: BotTurnView,
  lance: LanceId,
  params: ExtremeCpuParams = CALIBRATED_EXTREME_PARAMS,
  betIntensity = 0,
  preEncoded?: EncodedLanceKeys
): ExtremeLanceEquityResult {
  const myEnc = preEncoded ?? encodePlayerHand(view.myHand, view.config);
  if ((lance === "PARES" && !myEnc.hasPares) || (lance === "JUEGO" && !myEnc.hasJuego)) {
    return { equity: 0, soloEquity: 0, allRivalsChecked: false, eligibleRivalCount: 1, avgRivalFoldRate: 0.74, avgRivalAggrRate: 0.32, avgRivalBluffRate: 0.12, avgRivalSampleWeight: 0 };
  }

  const myTeam = getTeamOfSeat(view.seat);
  const oppTeam = getOpposingTeam(myTeam);
  const betting = view.currentBetting;
  const eligible: readonly SeatIndex[] = betting?.eligibleSeats ?? getSpeakingOrder(view.manoSeat ?? 0);
  const myIdx = Math.max(0, eligible.indexOf(view.seat));

  let ahead = 0, behind = 0;
  const rivalSeats: SeatIndex[] = [];
  for (let i = 0; i < eligible.length; i++) {
    const s = eligible[i]!;
    if (getTeamOfSeat(s) === myTeam) continue;
    rivalSeats.push(s);
    if (i < myIdx) ahead++; else if (i > myIdx) behind++;
  }

  const cnt = rivalSeats.length;
  if (cnt === 0) return { equity: 1, soloEquity: 1, allRivalsChecked: true, eligibleRivalCount: 0, avgRivalFoldRate: 0.74, avgRivalAggrRate: 0.32, avgRivalBluffRate: 0.12, avgRivalSampleWeight: 0 };

  const [r0Seat, r1Seat] = [rivalSeats[0]!, rivalSeats[1] ?? rivalSeats[0]!];
  const r0Prof = view.tableMemory ? getPosteriorSeatProfile(view.tableMemory, r0Seat) : DEFAULT_PROFILE;
  const r1Prof = cnt > 1 && view.tableMemory ? getPosteriorSeatProfile(view.tableMemory, r1Seat) : r0Prof;
  const avgRivalFoldRate = cnt === 1 ? r0Prof.foldRate : 0.5 * (r0Prof.foldRate + r1Prof.foldRate);
  const avgRivalAggrRate = cnt === 1 ? r0Prof.aggrRate : 0.5 * (r0Prof.aggrRate + r1Prof.aggrRate);
  const avgRivalBluffRate = cnt === 1 ? r0Prof.bluffRate : 0.5 * (r0Prof.bluffRate + r1Prof.bluffRate);
  const avgRivalSampleWeight = cnt === 1 ? r0Prof.sampleWeight : 0.5 * (r0Prof.sampleWeight + r1Prof.sampleWeight);

  const rem = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const r of DISTINCT_RANKS_4) rem[r] = baseDeckCount(r, view.config.deckMode);
  for (const card of view.myHand) { const r = getEffectiveRank(card, view.config.deckMode); rem[r] = Math.max(0, (rem[r] ?? 0) - 1); }

  const paresDecls = lance === "PUNTO" || lance === "JUEGO" ? (view.paresDeclarations ?? null) : null;
  const r0Pares: boolean | null = paresDecls ? paresDecls[r0Seat] : null;
  const r1Pares: boolean | null = paresDecls ? paresDecls[r1Seat] : r0Pares;
  const discardRounds = Math.min(3, view.discardRoundCount ?? 0);
  const gRec = view.completedLances?.GRANDE;
  const grandeSignalMode =
    lance !== "CHICA" || !gRec ? 0
    : gRec.committedBet >= 2 || gRec.dejadaWinnerTeam === oppTeam ? 1
    : gRec.resolution === "PASS" ? -1 : 0;
  const myKey = getLanceKey(myEnc, lance);

  const sig = view.interceptedRivalSignal ?? null;
  const sigSeat = view.interceptedRivalSeat ?? null;
  const senderBluff = sigSeat !== null && view.tableMemory ? getPosteriorSeatProfile(view.tableMemory, sigSeat).bluffRate : avgRivalBluffRate;
  const falseEps = Math.min(1, Math.max(0.02, 1 - params.cazaExploitConfidence + 0.35 * Math.max(0, senderBluff - 0.16)));
  const remSpill = buildSpilloverDeck(rem, sig, params.cazaExploitConfidence);

  const evalFor = (deckRem: readonly number[], prof: PosteriorSeatProfile, pFilt: boolean | null, dSig: SignalCode | null, cacheOk: boolean): RivalBucketProbs =>
    evalExtremeRivalBucket(view, lance, params, betIntensity, discardRounds, grandeSignalMode, myEnc, myKey, deckRem, pFilt, prof, dSig, falseEps, cacheOk);

  let soloEquity: number;
  if (sig === null) {
    const b0 = evalFor(rem, r0Prof, r0Pares, null, true);
    const sameProf = cnt === 1 || (r0Pares === r1Pares && Math.abs(r0Prof.aggrRate - r1Prof.aggrRate) < 1e-3 && Math.abs(r0Prof.bluffRate - r1Prof.bluffRate) < 1e-3);
    soloEquity = combineBuckets(b0, sameProf ? b0 : evalFor(rem, r1Prof, r1Pares, null, true), cnt, ahead, behind, betIntensity);
  } else if (sigSeat !== null && rivalSeats.includes(sigSeat)) {
    const b0 = evalFor(sigSeat === r0Seat ? rem : remSpill, r0Prof, r0Pares, sigSeat === r0Seat ? sig : null, false);
    const b1 = cnt === 1 ? b0 : evalFor(sigSeat === r1Seat ? rem : remSpill, r1Prof, r1Pares, sigSeat === r1Seat ? sig : null, false);
    soloEquity = combineBuckets(b0, b1, cnt, ahead, behind, betIntensity);
  } else {
    const nonEligDeclaredOut =
      sigSeat !== null &&
      ((lance === "JUEGO" && view.juegoDeclarations?.[sigSeat] === false && sig !== "TREINTA_Y_UNA") ||
        (lance === "PARES" && view.paresDeclarations?.[sigSeat] === false && sig !== "DUPLES" && sig !== "MEDIAS"));
    if (nonEligDeclaredOut) {
      const b0 = evalFor(remSpill, r0Prof, r0Pares, null, false);
      const b1 = cnt === 1 ? b0 : evalFor(remSpill, r1Prof, r1Pares, null, false);
      soloEquity = combineBuckets(b0, b1, cnt, ahead, behind, betIntensity);
    } else if (cnt === 1) {
      const b0 = evalFor(rem, r0Prof, r0Pares, sig, false);
      soloEquity = combineBuckets(b0, b0, 1, ahead, behind, betIntensity);
    } else {
      const b0Sig = evalFor(rem, r0Prof, r0Pares, sig, false), b1Spill = evalFor(remSpill, r1Prof, r1Pares, null, false);
      const b0Spill = evalFor(remSpill, r0Prof, r0Pares, null, false), b1Sig = evalFor(rem, r1Prof, r1Pares, sig, false);
      soloEquity = 0.5 * combineBuckets(b0Sig, b1Spill, 2, ahead, behind, betIntensity) + 0.5 * combineBuckets(b0Spill, b1Sig, 2, ahead, behind, betIntensity);
    }
  }

  const partnerSeat = getPartnerSeat(view.seat);
  const partnerEligible = eligible.includes(partnerSeat);
  let equity = applyCalibratedPartnerBoost(soloEquity, view, lance, partnerSeat, partnerEligible, betIntensity);
  if (betIntensity > 0 && partnerEligible && betting?.defendingResponses[partnerSeat] === "NO_QUIERO") {
    equity = 1 - (1 - equity) * 0.95;
    soloEquity = 1 - (1 - soloEquity) * 0.95;
  }

  return {
    equity, soloEquity, allRivalsChecked: behind === 0, eligibleRivalCount: cnt,
    avgRivalFoldRate, avgRivalAggrRate, avgRivalBluffRate, avgRivalSampleWeight,
  };
}
