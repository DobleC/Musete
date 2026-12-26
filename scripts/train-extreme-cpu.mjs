#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { BASELINE_4_PROFILES, runBaselineColosseum, runSignalCazaSweep } from "./cpu-arena/colosseum-and-sweep.mjs";
import { TRAINING_MASTER_SEED, buildTrainingStrataTasks, deriveSubSeed } from "./cpu-arena/domain-randomizer.mjs";
import { buildParamTable, runEvolutionStage } from "./cpu-arena/evolution-runner.mjs";
import { runHoldoutEvaluation } from "./cpu-arena/holdout-evaluator.mjs";
import { ARTIFACTS_ARENA_DIR, ROOT_DIR, loadMusEngine } from "./cpu-arena/ts-loader-hook.mjs";
import { ArenaWorkerPool, DEFAULT_ARENA_THREADS, resolveArenaThreadCount } from "./cpu-arena/worker-pool.mjs";

function parseCliArgs(argv) {
  let [mode, isQuick, threads, outDir] = ["all", false, DEFAULT_ARENA_THREADS, ARTIFACTS_ARENA_DIR];
  for (const arg of argv) {
    if (arg === "--quick") isQuick = true;
    else if (arg.startsWith("--mode=")) mode = arg.slice("--mode=".length).trim().toLowerCase();
    else if (arg.startsWith("--threads=")) threads = resolveArenaThreadCount(arg.slice("--threads=".length));
    else if (arg.startsWith("--out=")) outDir = path.resolve(ROOT_DIR, arg.slice("--out=".length));
  }
  if (!["all", "colosseum", "train", "evaluate"].includes(mode)) {
    throw new Error(`Unsupported --mode=${mode}. Expected all|colosseum|train|evaluate.`);
  }
  return { mode, isQuick, threads, outDir };
}

function writeJsonArtifact(outDir, filename, payload) {
  fs.mkdirSync(outDir, { recursive: true });
  const target = path.join(outDir, filename);
  fs.writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  return target;
}

function readJsonArtifactIfExists(outDir, filename) {
  const target = path.join(outDir, filename);
  if (!fs.existsSync(target)) return null;
  try { return JSON.parse(fs.readFileSync(target, "utf8")); } catch { return null; }
}

async function runWarmupProbe(pool, initialVector) {
  const probeTasks = buildTrainingStrataTasks(BASELINE_4_PROFILES, 8, deriveSubSeed(TRAINING_MASTER_SEED, 99999), "EXTREMA");
  const t0 = performance.now();
  const res = await pool.runBatch({ tasks: probeTasks, candidateVector: initialVector, chunkSize: 4 });
  const elapsedSec = Math.max(0.001, (performance.now() - t0) / 1000);
  return {
    vacas: res.vacasCompleted,
    hands: res.handsCompleted,
    elapsedSec: Number(elapsedSec.toFixed(3)),
    vacasPerSec: Math.round(res.vacasCompleted / elapsedSec),
    handsPerSec: Math.round(res.handsCompleted / elapsedSec),
  };
}

function printExecutiveSummary(colosseum, holdout, sweep) {
  if (colosseum) {
    console.log("\n--- Baseline 4-CPU Colosseum Elo (ESTANDAR = 1500) ---");
    for (const r of colosseum.eloGlobal.ranking) {
      console.log(`  ${r.profile.padEnd(10)} Elo ${r.elo.toFixed(1)} [${r.ci95Low.toFixed(1)}, ${r.ci95High.toFixed(1)}] | W=${(r.vacaWinRate * 100).toFixed(2)}%`);
    }
  }
  if (holdout) {
    console.log("\n--- Out-of-Sample 5-CPU Holdout Elo (ESTANDAR = 1500) ---");
    for (const r of holdout.elo.global.ranking) {
      console.log(`  ${r.profile.padEnd(10)} Elo ${r.elo.toFixed(1)} [${r.ci95Low.toFixed(1)}, ${r.ci95High.toFixed(1)}] | W=${(r.vacaWinRate * 100).toFixed(2)}%`);
    }
    if (holdout.eloWithV1?.global?.ranking) {
      console.log("\n--- Out-of-Sample 6-Way Elo Including EXTREMA_V1 (ESTANDAR = 1500) ---");
      for (const r of holdout.eloWithV1.global.ranking) {
        console.log(`  ${r.profile.padEnd(12)} Elo ${r.elo.toFixed(1)} [${r.ci95Low.toFixed(1)}, ${r.ci95High.toFixed(1)}] | W=${(r.vacaWinRate * 100).toFixed(2)}%`);
      }
    }
    console.log("\n--- EXTREMA Pure 2v2 & Mixed-Partner Holdout Headlines ---");
    for (const [label, s] of Object.entries(holdout.extremaHeadline)) {
      console.log(
        `  ${label.padEnd(30)} ${(s.winRate * 100).toFixed(2)}% ` +
        `[${(s.ci95Low * 100).toFixed(2)}%, ${(s.ci95High * 100).toFixed(2)}%] ` +
        `(${s.wins}/${s.total} vacas | mirror +${s.bothWon}/=${s.split}/-${s.bothLost} | p=${s.pValue.toExponential(2)})`
      );
    }
  }
  if (sweep) {
    console.log("\n--- 8-Point Signal & Interception Sweep (EXTREMA Win-Rate) ---");
    for (const pt of sweep.points) {
      const [ex, vsOpt] = [pt.extremaOverall, pt.extremaPureVsOptima];
      console.log(
        `  ${pt.pointKey.padEnd(18)} overall=${(ex.winRate * 100).toFixed(2)}% | ` +
        `vsOPTIMA=${(vsOpt.winRate * 100).toFixed(2)}% | teamCaza=${(pt.empiricalTeamInterceptRate * 100).toFixed(1)}%`
      );
    }
  }
}

async function main() {
  const { mode, isQuick, threads, outDir } = parseCliArgs(process.argv.slice(2));
  const globalT0 = performance.now();
  const engine = await loadMusEngine();
  const pool = new ArenaWorkerPool(threads);
  await pool.init();

  try {
    const sourceVec = engine.extremeParamsToVector(engine.CALIBRATED_EXTREME_PARAMS);
    const warmup = await runWarmupProbe(pool, sourceVec);
    console.log(
      `=== MUSETE EXTREMA ARENA [mode=${mode} | quick=${isQuick} | threads=${pool.numThreads}] ===\n` +
      `Warmup Throughput: ${warmup.vacasPerSec.toLocaleString("en-US")} vacas/s (${warmup.handsPerSec.toLocaleString("en-US")} hands/s)`
    );

    let colosseum = readJsonArtifactIfExists(outDir, "baseline-colosseum.json");
    let evolution = readJsonArtifactIfExists(outDir, "evolution-history.json");
    let bestParams = readJsonArtifactIfExists(outDir, "best-extreme-params.json");
    let holdout = readJsonArtifactIfExists(outDir, "holdout-evaluation.json");
    let sweep = readJsonArtifactIfExists(outDir, "signal-caza-sweep.json");

    if (mode === "all" || mode === "colosseum") {
      console.log("\n[Stage 1] Running 4-CPU Multi-Modal Colosseum across all 128 rule configs...");
      colosseum = await runBaselineColosseum(pool, { mirroredPairs: isQuick ? 256 : 6000 });
      writeJsonArtifact(outDir, "baseline-colosseum.json", colosseum);
      console.log(`  Completed ${colosseum.totalVacas} vacas in ${colosseum.elapsedSec}s (${colosseum.distinctRuleConfigsCovered}/128 rules).`);
    }

    let activeEvalVector = null;
    if (mode === "all" || mode === "train") {
      console.log("\n[Stage 2] Running Antithetic Sep-CEM Minimax-CVaR Co-Evolution (32 parameters x 20 strata incl. EXTREMA_V1)...");
      const trained = await runEvolutionStage(pool, engine, { isQuick });
      evolution = trained.evolutionArtifact;
      bestParams = trained.bestParamsArtifact;
      activeEvalVector = trained.roundedBestVector;
      writeJsonArtifact(outDir, "evolution-history.json", evolution);
      writeJsonArtifact(outDir, "best-extreme-params.json", bestParams);
      console.log(`  Completed ${evolution.totalTrainingVacas} training vacas in ${evolution.elapsedSec}s.`);
    }

    if (mode === "all" || mode === "evaluate") {
      const evalVec = mode === "evaluate" ? null : activeEvalVector;
      const effectiveVec = evalVec ?? sourceVec;
      console.log(`\n[Stage 3a] Running Out-of-Sample 5-CPU Holdout Evaluation (${evalVec ? "evolved vector" : "CALIBRATED_EXTREME_PARAMS"})...`);
      holdout = await runHoldoutEvaluation(pool, evalVec, { isQuick });
      writeJsonArtifact(outDir, "holdout-evaluation.json", holdout);
      console.log(`  Completed ${holdout.totalVacas} holdout vacas in ${holdout.elapsedSec}s.`);

      console.log("\n[Stage 3b] Running 8-Point Signal & Interception Sweep...");
      sweep = await runSignalCazaSweep(pool, evalVec, {
        focusedPairsPerPoint: isQuick ? 64 : 512,
        colosseumPairsPerPoint: isQuick ? 32 : 192,
      });
      writeJsonArtifact(outDir, "signal-caza-sweep.json", sweep);
      console.log(`  Completed ${sweep.totalVacas} sweep vacas in ${sweep.elapsedSec}s.`);

      bestParams = {
        ...(bestParams ?? {}),
        activeEvaluatedSource: evalVec ? "EVOLVED_SESSION_VECTOR" : "SOURCE_CALIBRATED_EXTREME_PARAMS",
        activeVector: effectiveVec.map((v) => Number(v.toFixed(4))),
        activeParams: engine.vectorToExtremeParams(effectiveVec),
        parameterTable: buildParamTable(engine.EXTREME_PARAM_SPECS, effectiveVec),
      };
      writeJsonArtifact(outDir, "best-extreme-params.json", bestParams);
    }

    const totalElapsedSec = Number(((performance.now() - globalT0) / 1000).toFixed(2));
    writeJsonArtifact(outDir, "final-report.json", {
      generatedAt: new Date().toISOString(),
      mode, isQuick, threads: pool.numThreads, totalElapsedSec,
      totalVacasProcessedInRun: pool.totalVacasProcessed,
      totalHandsProcessedInRun: pool.totalHandsProcessed,
      warmupBenchmark: warmup,
      activeExtremeParams: bestParams,
      baselineColosseum: colosseum,
      evolutionHistory: evolution,
      holdoutEvaluation: holdout,
      signalCazaSweep: sweep,
    });

    printExecutiveSummary(colosseum, holdout, sweep);
    console.log(`\nDone in ${totalElapsedSec}s. Total vacas simulated: ${pool.totalVacasProcessed.toLocaleString("en-US")}. Artifacts written to ${outDir}`);
  } finally {
    await pool.close();
  }
}

await main();
