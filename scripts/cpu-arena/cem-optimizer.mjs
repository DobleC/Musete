import { TRAINING_MASTER_SEED, createDeterministicRng, deriveSubSeed } from "./domain-randomizer.mjs";
import { computeCompositeMinimaxFitness } from "./stats-and-elo.mjs";

const [DEFAULT_INIT_STD_RATIO, MIN_STD_RATIO, MAX_STD_RATIO, ALPHA_MEAN, ALPHA_STD] = [0.09, 0.02, 0.32, 0.58, 0.42];

function clampFloat(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function clampToSpec(val, spec) {
  const clamped = clampFloat(val, spec.min, spec.max);
  return spec.integer === true ? Math.round(clamped) : clamped;
}

function createBoxMullerSampler(rng) {
  let spare = null;
  return function nextStandardNormal() {
    if (spare !== null) {
      const out = spare;
      spare = null;
      return out;
    }
    const radius = Math.sqrt(-2 * Math.log(Math.max(1e-12, rng.nextFloat())));
    const angle = 2 * Math.PI * rng.nextFloat();
    spare = radius * Math.sin(angle);
    return radius * Math.cos(angle);
  };
}

function normalizeEvaluation(raw) {
  if (typeof raw === "number") {
    return { fitness: raw, meanWinRate: raw, cvar25WinRate: raw, minStratumWinRate: raw, worstStratumKey: "SYNTHETIC", meanGameDiff: 0, stratumResults: null };
  }
  if (Array.isArray(raw?.stratumResults) && raw.stratumResults.length > 0) {
    return { ...raw, ...computeCompositeMinimaxFitness(raw.stratumResults) };
  }
  return {
    fitness: raw?.fitness ?? 0, meanWinRate: raw?.meanWinRate ?? 0, cvar25WinRate: raw?.cvar25WinRate ?? 0,
    minStratumWinRate: raw?.minStratumWinRate ?? 0, worstStratumKey: raw?.worstStratumKey ?? "UNKNOWN",
    meanGameDiff: raw?.meanGameDiff ?? 0, stratumResults: null,
  };
}

function accumulateStratum(byKey, s) {
  const key = s.stratumKey ?? s.key;
  const total = typeof s.total === "number" ? s.total : typeof s.totalVacas === "number" ? s.totalVacas : 1;
  const wins = typeof s.wins === "number" ? s.wins : typeof s.vacaWins === "number" ? s.vacaWins : (s.winRate ?? 0) * total;
  let acc = byKey.get(key);
  if (!acc) {
    acc = { stratumKey: key, wins: 0, total: 0, gamesWon: 0, gamesLost: 0, bothWon: 0, split: 0, bothLost: 0 };
    byKey.set(key, acc);
  }
  acc.wins += wins; acc.total += total;
  acc.gamesWon += s.gamesWon ?? 0; acc.gamesLost += s.gamesLost ?? 0;
  acc.bothWon += s.bothWon ?? 0; acc.split += s.split ?? 0; acc.bothLost += s.bothLost ?? 0;
}

/** Merges Stage 1 + Stage 2 counts per stratum before computing Minimax-CVaR fitness. */
export function mergeStratumEvaluations(stage1Eval, stage2Eval, weight1 = 1, weight2 = 1) {
  const [s1List, s2List] = [stage1Eval?.stratumResults, stage2Eval?.stratumResults];
  if (Array.isArray(s1List) && Array.isArray(s2List) && s1List.length > 0 && s2List.length > 0) {
    const byKey = new Map();
    for (const s of s1List) accumulateStratum(byKey, s);
    for (const s of s2List) accumulateStratum(byKey, s);
    const mergedStrata = [...byKey.values()].map((it) => ({ ...it, winRate: it.total > 0 ? it.wins / it.total : 0 }));
    return { ...computeCompositeMinimaxFitness(mergedStrata), stratumResults: mergedStrata };
  }
  const wSum = Math.max(1e-9, weight1 + weight2);
  const blend = (a, b) => (weight1 * (a ?? 0) + weight2 * (b ?? 0)) / wSum;
  return {
    fitness: blend(stage1Eval.fitness, stage2Eval.fitness),
    meanWinRate: blend(stage1Eval.meanWinRate, stage2Eval.meanWinRate),
    cvar25WinRate: blend(stage1Eval.cvar25WinRate, stage2Eval.cvar25WinRate),
    minStratumWinRate: blend(stage1Eval.minStratumWinRate, stage2Eval.minStratumWinRate),
    worstStratumKey: stage2Eval.worstStratumKey ?? stage1Eval.worstStratumKey ?? "SYNTHETIC",
    meanGameDiff: blend(stage1Eval.meanGameDiff, stage2Eval.meanGameDiff),
    stratumResults: null,
  };
}

function compareCandidatesDesc(a, b) {
  const [ea, eb] = [a.finalEval ?? a.stage1Eval, b.finalEval ?? b.stage1Eval];
  if (eb.fitness !== ea.fitness) return eb.fitness - ea.fitness;
  if (eb.cvar25WinRate !== ea.cvar25WinRate) return eb.cvar25WinRate - ea.cvar25WinRate;
  if (eb.minStratumWinRate !== ea.minStratumWinRate) return eb.minStratumWinRate - ea.minStratumWinRate;
  if (eb.meanWinRate !== ea.meanWinRate) return eb.meanWinRate - ea.meanWinRate;
  return (b.isChampion ? 1 : 0) - (a.isChampion ? 1 : 0);
}

/**
 * Antithetic Separable Cross-Entropy Method (`Sep-CEM / Diagonal NES`)
 * with Two-Stage Successive Halving (*Racing*) and CMA-ES log-rank Polyak updates.
 */
export async function runSepCemOptimizer({
  paramSpecs, initialVector, generations = 12, pairsStage1 = 2, pairsStage2 = 4, initStdRatio = DEFAULT_INIT_STD_RATIO,
  numAntitheticPairs = 12, eliteCount = 6, evaluateCandidateFn, seed = TRAINING_MASTER_SEED, onGenerationDone,
}) {
  if (!Array.isArray(paramSpecs) || paramSpecs.length === 0) throw new Error("paramSpecs must be non-empty.");
  if (!Array.isArray(initialVector) || initialVector.length !== paramSpecs.length) throw new Error("initialVector length mismatch.");
  if (typeof evaluateCandidateFn !== "function") throw new Error("evaluateCandidateFn must be a function.");

  const dim = paramSpecs.length;
  const ranges = paramSpecs.map((s) => Math.max(1e-9, s.max - s.min));
  const [minStds, maxStds] = [ranges.map((r) => MIN_STD_RATIO * r), ranges.map((r) => MAX_STD_RATIO * r)];
  const mean = paramSpecs.map((s, d) => clampToSpec(initialVector[d], s));
  const std = ranges.map((r, d) => clampFloat(initStdRatio * r, minStds[d], maxStds[d]));

  let [championVector, bestFitnessSummary] = [[...mean], null];
  const [history, archive, rng] = [[], [], createDeterministicRng(seed)];
  const nextNormal = createBoxMullerSampler(rng);

  for (let g = 0; g < generations; g++) {
    const [stage1Seed, stage2Seed] = [deriveSubSeed(seed, g * 2 + 1), deriveSubSeed(seed, g * 2 + 2)];
    const candidates = [{ id: "champion", isChampion: true, vector: [...championVector] }];

    for (let k = 0; k < numAntitheticPairs; k++) {
      const [posVec, negVec] = [new Array(dim), new Array(dim)];
      for (let d = 0; d < dim; d++) {
        const active = initStdRatio > 0.12 || rng.nextFloat() < 0.5;
        const eps = active ? nextNormal() : 0;
        posVec[d] = clampToSpec(mean[d] + std[d] * eps, paramSpecs[d]);
        negVec[d] = clampToSpec(mean[d] - std[d] * eps, paramSpecs[d]);
      }
      candidates.push({ id: `g${g + 1}-pos-${k + 1}`, isChampion: false, vector: posVec }, { id: `g${g + 1}-neg-${k + 1}`, isChampion: false, vector: negVec });
    }

    const stage1Raw = await Promise.all(
      candidates.map((c, idx) => evaluateCandidateFn(c.vector, { generation: g, stage: 1, numPairs: pairsStage1, pairOffset: 0, seed: stage1Seed, candidateIndex: idx, candidateId: c.id, isChampion: c.isChampion }))
    );
    candidates.forEach((c, i) => { c.stage1Eval = normalizeEvaluation(stage1Raw[i]); });
    const stage1Ranked = [...candidates].sort(compareCandidatesDesc);

    const stage2Pool = stage1Ranked.slice(0, Math.min(stage1Ranked.length, Math.max(eliteCount + 2, 8)));
    const champEntry = stage1Ranked.find((c) => c.isChampion);
    if (champEntry && !stage2Pool.includes(champEntry)) stage2Pool.push(champEntry);

    if (pairsStage2 > 0) {
      const stage2Raw = await Promise.all(
        stage2Pool.map((c, idx) => evaluateCandidateFn(c.vector, { generation: g, stage: 2, numPairs: pairsStage2, pairOffset: pairsStage1, seed: stage2Seed, candidateIndex: idx, candidateId: c.id, isChampion: c.isChampion, stage1Result: c.stage1Eval }))
      );
      stage2Pool.forEach((c, i) => { c.finalEval = mergeStratumEvaluations(c.stage1Eval, normalizeEvaluation(stage2Raw[i]), pairsStage1, pairsStage2); });
    } else {
      for (const c of stage2Pool) c.finalEval = c.stage1Eval;
    }

    const stage2Ranked = [...stage2Pool].sort(compareCandidatesDesc);
    const winner = stage2Ranked[0];
    const champEval = champEntry?.finalEval ?? null;
    const championReplaced = !winner.isChampion && (!champEval || winner.finalEval.fitness >= champEval.fitness + 0.0025);
    if (championReplaced || bestFitnessSummary === null) {
      championVector = [...winner.vector];
      bestFitnessSummary = winner.finalEval;
    } else {
      bestFitnessSummary = champEval;
    }
    archive.push({ generation: g + 1, fitness: winner.finalEval.fitness, meanWinRate: winner.finalEval.meanWinRate, vector: [...winner.vector] });

    const m = Math.min(eliteCount, stage2Ranked.length);
    const elites = stage2Ranked.slice(0, m);
    const rawWeights = elites.map((_, j) => Math.log(m + 0.5) - Math.log(j + 1));
    const weightSum = rawWeights.reduce((acc, w) => acc + w, 0);
    const weights = rawWeights.map((w) => w / weightSum);

    for (let d = 0; d < dim; d++) {
      const oldMeanD = mean[d];
      let [eliteMeanD, eliteVarD] = [0, 0];
      for (let j = 0; j < m; j++) {
        const val = elites[j].vector[d];
        eliteMeanD += weights[j] * val;
        eliteVarD += weights[j] * (val - oldMeanD) * (val - oldMeanD);
      }
      mean[d] = clampToSpec((1 - ALPHA_MEAN) * oldMeanD + ALPHA_MEAN * eliteMeanD, paramSpecs[d]);
      std[d] = clampFloat((1 - ALPHA_STD) * std[d] + ALPHA_STD * Math.sqrt(Math.max(0, eliteVarD)), minStds[d], maxStds[d]);
    }

    const genSummary = {
      generation: g + 1, generationIndex: g, stage1Seed, stage2Seed,
      candidatesStage1: candidates.length, candidatesStage2: stage2Pool.length,
      fitness: bestFitnessSummary.fitness, meanWinRate: bestFitnessSummary.meanWinRate,
      cvar25WinRate: bestFitnessSummary.cvar25WinRate, minStratumWinRate: bestFitnessSummary.minStratumWinRate,
      worstStratumKey: bestFitnessSummary.worstStratumKey, meanGameDiff: bestFitnessSummary.meanGameDiff,
      championReplaced, meanRelativeStd: std.reduce((acc, s, d) => acc + s / ranges[d], 0) / dim,
      bestVector: [...championVector],
    };
    history.push(genSummary);
    if (typeof onGenerationDone === "function") await onGenerationDone(genSummary);
  }

  archive.sort((a, b) => b.fitness - a.fitness || b.meanWinRate - a.meanWinRate);
  return { bestVector: championVector, bestFitnessSummary, finalMean: [...mean], finalStd: [...std], topGenVectors: archive.slice(0, 3), history };
}
