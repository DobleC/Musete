/**
 * Structured 32-parameter genome for the "EXTREMA" CPU profile.
 * Grouped into 4 orthogonal cognitive blocks for Sep-CEM optimization.
 */
export interface ExtremeCpuParams {
  // Block A — Mus & Discard (10)
  readonly cutMano8R: number;
  readonly cutPostre8R: number;
  readonly cutMano4R: number;
  readonly cutPostre4R: number;
  readonly cutCorridoOffset: number;
  readonly corridoRoundDecay: number;
  readonly drawUpgradeDiscount8R: number;
  readonly drawUpgradeDiscount4R: number;
  readonly musNegroTrapProb: number;
  readonly partnerMusRespect: number;

  // Block B — Betting & Endgame Game-Equity (10)
  readonly openValueEdge8R: number;
  readonly openValueEdge4R: number;
  readonly postCheckStealEdge: number;
  readonly bluffRateBase: number;
  readonly callMarginBase: number;
  readonly firstDefenderDeferMargin: number;
  readonly reenvidoEdge: number;
  readonly ordagoAttackWinProb: number;
  readonly ordagoCallWinProb: number;
  readonly endgameDesperationBoost: number;

  // Block C — Bayesian Opponent & Partner Adaptation (6)
  readonly baseRivalBetSkew: number;
  readonly baseRivalPassCap: number;
  readonly adaptBluffCatchGain: number;
  readonly adaptFoldExploitGain: number;
  readonly adaptTightRespectGain: number;
  readonly partnerCompensationGain: number;

  // Block D — Information Warfare, Cutter Tax & Tempo (6)
  readonly signalEmitMinUtility: number;
  readonly manoSilencePenalty: number;
  readonly cutterGrandeOutPosTax: number;
  readonly cazaExploitConfidence: number;
  readonly partnerBaitBetFreq: number;
  readonly score30TempoScale: number;
  readonly legacyV1?: boolean | undefined;
}

export interface ExtremeParamSpec {
  readonly key: keyof ExtremeCpuParams;
  readonly min: number;
  readonly max: number;
  readonly init: number;
}

export const EXTREME_PARAM_SPECS: readonly ExtremeParamSpec[] = [
  // Block A (0..9) — init = EXTREMA v1 baseline
  { key: "cutMano8R", min: 1.40, max: 3.50, init: 1.8794 },
  { key: "cutPostre8R", min: 1.80, max: 4.10, init: 2.4867 },
  { key: "cutMano4R", min: 1.40, max: 3.60, init: 1.9521 },
  { key: "cutPostre4R", min: 1.80, max: 4.20, init: 2.9045 },
  { key: "cutCorridoOffset", min: -0.60, max: 0.80, init: 0.2092 },
  { key: "corridoRoundDecay", min: 0.00, max: 0.65, init: 0.2022 },
  { key: "drawUpgradeDiscount8R", min: 0.10, max: 0.90, init: 0.3026 },
  { key: "drawUpgradeDiscount4R", min: 0.05, max: 0.85, init: 0.1117 },
  { key: "musNegroTrapProb", min: 0.00, max: 0.35, init: 0.0644 },
  { key: "partnerMusRespect", min: 0.00, max: 0.90, init: 0.2270 },

  // Block B (10..19)
  { key: "openValueEdge8R", min: 0.48, max: 0.80, init: 0.6297 },
  { key: "openValueEdge4R", min: 0.42, max: 0.78, init: 0.4799 },
  { key: "postCheckStealEdge", min: 0.34, max: 0.68, init: 0.4436 },
  { key: "bluffRateBase", min: 0.00, max: 0.35, init: 0.1087 },
  { key: "callMarginBase", min: -0.06, max: 0.18, init: 0.1374 },
  { key: "firstDefenderDeferMargin", min: 0.00, max: 0.28, init: 0.1132 },
  { key: "reenvidoEdge", min: 0.68, max: 0.96, init: 0.8164 },
  { key: "ordagoAttackWinProb", min: 0.74, max: 0.99, init: 0.9072 },
  { key: "ordagoCallWinProb", min: 0.55, max: 0.94, init: 0.8731 },
  { key: "endgameDesperationBoost", min: 0.00, max: 0.45, init: 0.2482 },

  // Block C (20..25)
  { key: "baseRivalBetSkew", min: 1.20, max: 4.80, init: 4.1713 },
  { key: "baseRivalPassCap", min: 0.20, max: 0.90, init: 0.3022 },
  { key: "adaptBluffCatchGain", min: 0.00, max: 0.80, init: 0.3442 },
  { key: "adaptFoldExploitGain", min: 0.00, max: 0.80, init: 0.4270 },
  { key: "adaptTightRespectGain", min: 0.00, max: 0.80, init: 0.5426 },
  { key: "partnerCompensationGain", min: 0.00, max: 0.60, init: 0.1544 },

  // Block D (26..31)
  { key: "signalEmitMinUtility", min: 0.05, max: 0.85, init: 0.3063 },
  { key: "manoSilencePenalty", min: 0.00, max: 0.95, init: 0.7371 },
  { key: "cutterGrandeOutPosTax", min: 0.00, max: 0.55, init: 0.0000 },
  { key: "cazaExploitConfidence", min: 0.35, max: 1.35, init: 0.9360 },
  { key: "partnerBaitBetFreq", min: 0.00, max: 0.75, init: 0.5616 },
  { key: "score30TempoScale", min: 0.80, max: 1.35, init: 1.1398 },
];

function clampSpecAt(vec: readonly number[], index: number): number {
  const spec = EXTREME_PARAM_SPECS[index]!;
  const candidate = vec[index];
  const raw = candidate !== undefined && Number.isFinite(candidate) ? candidate : spec.init;
  return Math.min(spec.max, Math.max(spec.min, raw));
}

export function vectorToExtremeParams(vec: readonly number[]): ExtremeCpuParams {
  return {
    cutMano8R: clampSpecAt(vec, 0),
    cutPostre8R: clampSpecAt(vec, 1),
    cutMano4R: clampSpecAt(vec, 2),
    cutPostre4R: clampSpecAt(vec, 3),
    cutCorridoOffset: clampSpecAt(vec, 4),
    corridoRoundDecay: clampSpecAt(vec, 5),
    drawUpgradeDiscount8R: clampSpecAt(vec, 6),
    drawUpgradeDiscount4R: clampSpecAt(vec, 7),
    musNegroTrapProb: clampSpecAt(vec, 8),
    partnerMusRespect: clampSpecAt(vec, 9),
    openValueEdge8R: clampSpecAt(vec, 10),
    openValueEdge4R: clampSpecAt(vec, 11),
    postCheckStealEdge: clampSpecAt(vec, 12),
    bluffRateBase: clampSpecAt(vec, 13),
    callMarginBase: clampSpecAt(vec, 14),
    firstDefenderDeferMargin: clampSpecAt(vec, 15),
    reenvidoEdge: clampSpecAt(vec, 16),
    ordagoAttackWinProb: clampSpecAt(vec, 17),
    ordagoCallWinProb: clampSpecAt(vec, 18),
    endgameDesperationBoost: clampSpecAt(vec, 19),
    baseRivalBetSkew: clampSpecAt(vec, 20),
    baseRivalPassCap: clampSpecAt(vec, 21),
    adaptBluffCatchGain: clampSpecAt(vec, 22),
    adaptFoldExploitGain: clampSpecAt(vec, 23),
    adaptTightRespectGain: clampSpecAt(vec, 24),
    partnerCompensationGain: clampSpecAt(vec, 25),
    signalEmitMinUtility: clampSpecAt(vec, 26),
    manoSilencePenalty: clampSpecAt(vec, 27),
    cutterGrandeOutPosTax: clampSpecAt(vec, 28),
    cazaExploitConfidence: clampSpecAt(vec, 29),
    partnerBaitBetFreq: clampSpecAt(vec, 30),
    score30TempoScale: clampSpecAt(vec, 31),
  };
}

export function extremeParamsToVector(params: ExtremeCpuParams): number[] {
  return EXTREME_PARAM_SPECS.map((spec) => params[spec.key] as number);
}

export const paramsToVector = extremeParamsToVector;
export const vectorToParams = vectorToExtremeParams;

/** Frozen EXTREMA v1 baseline genome (Dec 23) kept for direct self-play benchmarking. */
export const LEGACY_EXTREME_V1_PARAMS: ExtremeCpuParams = {
  cutMano8R: 1.8794,
  cutPostre8R: 2.4867,
  cutMano4R: 1.9521,
  cutPostre4R: 2.9045,
  cutCorridoOffset: 0.2092,
  corridoRoundDecay: 0.2022,
  drawUpgradeDiscount8R: 0.3026,
  drawUpgradeDiscount4R: 0.1117,
  musNegroTrapProb: 0.0644,
  partnerMusRespect: 0.2270,
  openValueEdge8R: 0.6297,
  openValueEdge4R: 0.4799,
  postCheckStealEdge: 0.4436,
  bluffRateBase: 0.1087,
  callMarginBase: 0.1374,
  firstDefenderDeferMargin: 0.1132,
  reenvidoEdge: 0.8164,
  ordagoAttackWinProb: 0.9072,
  ordagoCallWinProb: 0.8731,
  endgameDesperationBoost: 0.2482,
  baseRivalBetSkew: 4.1713,
  baseRivalPassCap: 0.3022,
  adaptBluffCatchGain: 0.3442,
  adaptFoldExploitGain: 0.4270,
  adaptTightRespectGain: 0.5426,
  partnerCompensationGain: 0.1544,
  signalEmitMinUtility: 0.3063,
  manoSilencePenalty: 0.7371,
  cutterGrandeOutPosTax: 0,
  cazaExploitConfidence: 0.9360,
  partnerBaitBetFreq: 0.5616,
  score30TempoScale: 1.1398,
  legacyV1: true,
};

export const CALIBRATED_EXTREME_PARAMS: ExtremeCpuParams = {
  cutMano8R: 1.8640,
  cutPostre8R: 2.4452,
  cutMano4R: 1.9400,
  cutPostre4R: 2.8158,
  cutCorridoOffset: 0.2400,
  corridoRoundDecay: 0.2259,
  drawUpgradeDiscount8R: 0.2585,
  drawUpgradeDiscount4R: 0.1105,
  musNegroTrapProb: 0.0750,
  partnerMusRespect: 0.2259,
  openValueEdge8R: 0.6002,
  openValueEdge4R: 0.4691,
  postCheckStealEdge: 0.4428,
  bluffRateBase: 0.1109,
  callMarginBase: 0.1383,
  firstDefenderDeferMargin: 0.1076,
  reenvidoEdge: 0.8125,
  ordagoAttackWinProb: 0.9018,
  ordagoCallWinProb: 0.8866,
  endgameDesperationBoost: 0.2474,
  baseRivalBetSkew: 4.2558,
  baseRivalPassCap: 0.3097,
  adaptBluffCatchGain: 0.3581,
  adaptFoldExploitGain: 0.3978,
  adaptTightRespectGain: 0.5224,
  partnerCompensationGain: 0.1474,
  signalEmitMinUtility: 0.2767,
  manoSilencePenalty: 0.7440,
  cutterGrandeOutPosTax: 0.0670,
  cazaExploitConfidence: 1.0142,
  partnerBaitBetFreq: 0.4951,
  score30TempoScale: 1.1135,
};
