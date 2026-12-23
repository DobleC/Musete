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

  const generations = isQuick ? 2 : 14;
  const numAntitheticPairs = isQuick ? 3 : 10;
  const eliteCount = isQuick ? 3 : 6;
  const pairsStage1 = isQuick ? 2 : 8;
  const pairsStage2 = isQuick ? 2 : 16;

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
  // strictly using a disjoint TRAINING_MASTER_SEED sub-seed (never touching HOLDOUT_MASTER_SEED).
  const valPairs = isQuick ? 8 : 48;
  const valTasks = buildTrainingStrataTasks(BASELINE_4_PROFILES, valPairs, deriveSubSeed(TRAINING_MASTER_SEED, 77777), "EXTREMA");
  const finalists = [
    { label: "POLYAK_FINAL_MEAN", vec: cemResult.finalMean },
    { label: "LAST_GEN_CHAMPION", vec: cemResult.bestVector },
    { label: "PRIOR_INIT_VECTOR", vec: initVec },
  ];
  const finalistRuns = await Promise.all(
    finalists.map(async (f) => {
      const b = await pool.runBatch({ tasks: valTasks, candidateVector: f.vec, chunkSize: 8 });
      trainingVacas += b.vacasCompleted;
      return { ...f, eval: computeCompositeMinimaxFitness(b.stratumResults), stratumResults: b.stratumResults };
    })
  );
  finalistRuns.sort((a, b) => b.eval.fitness - a.eval.fitness);
  const chosen = finalistRuns[0];
  console.log(
    `  [Runoff ${valPairs * 32} vacas/cand] Winner: ${chosen.label} -> ` +
    `J=${chosen.eval.fitness.toFixed(4)} | meanW=${(chosen.eval.meanWinRate * 100).toFixed(2)}% | ` +
    `CVaR25=${(chosen.eval.cvar25WinRate * 100).toFixed(2)}% | minW=${(chosen.eval.minStratumWinRate * 100).toFixed(2)}%`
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
      finalistRunoff: finalistRuns.map((f) => ({ label: f.label, fitnessSummary: f.eval })),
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
