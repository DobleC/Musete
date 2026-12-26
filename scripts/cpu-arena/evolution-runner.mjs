import { performance } from "node:perf_hooks";
import { runSepCemOptimizer } from "./cem-optimizer.mjs";
import { BASELINE_4_PROFILES } from "./colosseum-and-sweep.mjs";
import { TRAINING_MASTER_SEED, buildTrainingStrataTasks, deriveSubSeed } from "./domain-randomizer.mjs";
import { computeCompositeMinimaxFitness } from "./stats-and-elo.mjs";

export function buildParamTable(specs, vec) {
  return specs.map((spec, idx) => {
    const calibrated = Number((vec[idx] ?? spec.init).toFixed(4));
    return {
      index: idx,
      key: spec.key,
      min: spec.min,
      max: spec.max,
      init: spec.init,
      calibrated,
      deltaFromInit: Number((calibrated - spec.init).toFixed(4)),
    };
  });
}

export async function runEvolutionStage(pool, engine, { isQuick = false } = {}) {
  const specs = engine.EXTREME_PARAM_SPECS;
  const initVec = engine.extremeParamsToVector(engine.CALIBRATED_EXTREME_PARAMS);

  const generations = isQuick ? 2 : 16;
  const numAntitheticPairs = isQuick ? 3 : 10;
  const eliteCount = isQuick ? 3 : 6;
  const pairsStage1 = isQuick ? 2 : 10;
  const pairsStage2 = isQuick ? 2 : 20;

  const stageTaskCache = new Map();
  let trainingVacas = 0;
  const t0 = performance.now();

  const cemResult = await runSepCemOptimizer({
    paramSpecs: specs,
    initialVector: initVec,
    generations,
    pairsStage1,
    pairsStage2,
    numAntitheticPairs,
    eliteCount,
    seed: TRAINING_MASTER_SEED,
    evaluateCandidateFn: async (vector, ctx) => {
      const cacheKey = `${ctx.generation}:${ctx.stage}:${ctx.numPairs}:${ctx.seed}`;
      let tasks = stageTaskCache.get(cacheKey);
      if (!tasks) {
        tasks = buildTrainingStrataTasks(BASELINE_4_PROFILES, ctx.numPairs, ctx.seed, "EXTREMA");
        stageTaskCache.set(cacheKey, tasks);
      }
      const batch = await pool.runBatch({
        tasks,
        candidateVector: vector,
        collectTelemetry: false,
        returnOutcomes: false,
        chunkSize: isQuick ? 4 : 8,
      });
      trainingVacas += batch.vacasCompleted;
      return { stratumResults: batch.stratumResults };
    },
    onGenerationDone: (g) => {
      const tag = g.championReplaced ? "*NEW_CHAMPION*" : "hold";
      console.log(
        `  [Gen ${String(g.generation).padStart(2, "0")}/${generations}] ` +
        `J=${g.fitness.toFixed(4)} | meanW=${(g.meanWinRate * 100).toFixed(2)}% | ` +
        `CVaR25=${(g.cvar25WinRate * 100).toFixed(2)}% | minW=${(g.minStratumWinRate * 100).toFixed(2)}% (${g.worstStratumKey}) | ` +
        `relStd=${g.meanRelativeStd.toFixed(3)} ${tag}`
      );
    },
  });

  // High-precision CRN validation runoff among [Polyak finalMean, lastGenChampion, priorInit]
  // plus reference benchmark of LEGACY_EXTREME_V1 on the exact same CRN tasks.
  const valPairs = isQuick ? 8 : 96;
  const valSeed = deriveSubSeed(TRAINING_MASTER_SEED, 77777);
  const valTasks = buildTrainingStrataTasks(BASELINE_4_PROFILES, valPairs, valSeed, "EXTREMA");
  const v1Tasks = buildTrainingStrataTasks(BASELINE_4_PROFILES, valPairs, valSeed, "EXTREMA_V1");
  const rawFinalists = [
    { label: "POLYAK_FINAL_MEAN", vec: cemResult.finalMean },
    { label: "BEST_GEN_CHAMPION", vec: cemResult.bestVector },
    ...(cemResult.topGenVectors ?? []).slice(0, 2).map((g, idx) => ({ label: `PEAK_GEN_${String(g.generation).padStart(2, "0")}_${idx + 1}`, vec: g.vector })),
    { label: "WARM_START_V2_INIT", vec: initVec },
  ];
  const seenVecKeys = new Set();
  const finalists = rawFinalists.filter((f) => {
    const key = f.vec.map((x) => x.toFixed(4)).join(",");
    if (seenVecKeys.has(key)) return false;
    seenVecKeys.add(key);
    return true;
  });
  const sumV1DirectRate = (strata) => {
    let [w, t] = [0, 0];
    for (const s of strata) if (String(s.stratumKey).includes("EXTREMA_V1")) { w += s.wins; t += s.total; }
    return t > 0 ? w / t : 0.5;
  };
  const [finalistRuns, v1Batch] = await Promise.all([
    Promise.all(
      finalists.map(async (f) => {
        const b = await pool.runBatch({ tasks: valTasks, candidateVector: f.vec, chunkSize: 8 });
        trainingVacas += b.vacasCompleted;
        const ev = computeCompositeMinimaxFitness(b.stratumResults);
        const vsV1WinRate = sumV1DirectRate(b.stratumResults);
        return { ...f, eval: { ...ev, vsV1WinRate, selectionScore: 0.78 * ev.fitness + 0.22 * vsV1WinRate }, stratumResults: b.stratumResults };
      })
    ),
    pool.runBatch({ tasks: v1Tasks, candidateVector: initVec, chunkSize: 8 }),
  ]);
  trainingVacas += v1Batch.vacasCompleted;
  const legacyV1Eval = computeCompositeMinimaxFitness(v1Batch.stratumResults);
  finalistRuns.sort((a, b) => b.eval.selectionScore - a.eval.selectionScore);
  const chosen = finalistRuns[0];
  console.log(
    `  [Runoff ${valPairs * 40} vacas/cand] Winner: ${chosen.label} -> ` +
    `J=${chosen.eval.fitness.toFixed(4)} | vsV1=${(chosen.eval.vsV1WinRate * 100).toFixed(2)}% | meanW=${(chosen.eval.meanWinRate * 100).toFixed(2)}% | ` +
    `CVaR25=${(chosen.eval.cvar25WinRate * 100).toFixed(2)}% | minW=${(chosen.eval.minStratumWinRate * 100).toFixed(2)}% ` +
    `(vs LEGACY_EXTREME_V1 J=${legacyV1Eval.fitness.toFixed(4)} | meanW=${(legacyV1Eval.meanWinRate * 100).toFixed(2)}%)`
  );

  const roundedBestVector = chosen.vec.map((v) => Number(v.toFixed(4)));
  const bestParamsObj = engine.vectorToExtremeParams(roundedBestVector);
  const elapsedSec = Number(((performance.now() - t0) / 1000).toFixed(2));

  return {
    roundedBestVector,
    bestParamsObj,
    evolutionArtifact: {
      stage: "SEP_CEM_EVOLUTION",
      masterSeed: TRAINING_MASTER_SEED,
      elapsedSec,
      totalTrainingVacas: trainingVacas,
      selectedFinalist: chosen.label,
      finalistRunoff: [
        ...finalistRuns.map((f) => ({ label: f.label, fitnessSummary: f.eval })),
        { label: "LEGACY_EXTREME_V1_REFERENCE", fitnessSummary: legacyV1Eval },
      ],
      hyperparameters: {
        generations,
        numAntitheticPairs,
        candidatesPerGen: 1 + 2 * numAntitheticPairs,
        pairsStage1,
        pairsStage2,
        eliteCount,
        runoffPairsPerStratum: valPairs,
      },
      bestFitnessSummary: chosen.eval,
      finalMean: cemResult.finalMean.map((v) => Number(v.toFixed(4))),
      finalStd: cemResult.finalStd.map((v) => Number(v.toFixed(4))),
      history: cemResult.history,
    },
    bestParamsArtifact: {
      generatedAt: new Date().toISOString(),
      selectedFinalist: chosen.label,
      bestFitnessSummary: chosen.eval,
      vector: roundedBestVector,
      params: bestParamsObj,
      parameterTable: buildParamTable(specs, roundedBestVector),
    },
  };
}
