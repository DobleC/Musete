import { parentPort } from "node:worker_threads";
import { playMirroredPair } from "./match-driver.mjs";
import { createTelemetryBucket } from "./telemetry-aggregator.mjs";
import { loadMusEngine } from "./ts-loader-hook.mjs";

if (!parentPort) {
  throw new Error("arena-worker.mjs must be launched inside a node:worker_threads Worker.");
}

const engine = await loadMusEngine();

// Warm up canonical 4-card hand universes and V8 JIT once per worker thread
for (const deckMode of ["8_REYES", "4_REYES"]) {
  playMirroredPair({
    scenarioId: "warmup",
    stratumKey: "WARMUP",
    ruleKey: deckMode,
    tableKind: "PURE_2V2",
    matchSeed: 101,
    signalSeed: 203,
    initialManoSeat: 0,
    config: { ...engine.DEFAULT_ROOM_RULES, deckMode, enableLaReal: true },
    interceptProb: 0.25,
    teamA: ["EXTREMA", "EXTREMA"],
    teamB: ["OPTIMA", "OPTIMA"],
  });
}

parentPort.on("message", (msg) => {
  if (!msg || msg.type !== "RUN_CHUNK") return;

  try {
    const {
      chunkId,
      tasks,
      candidateVector = null,
      collectTelemetry = false,
      returnOutcomes = false,
    } = msg;

    const extremeParams = Array.isArray(candidateVector)
      ? engine.vectorToExtremeParams(candidateVector)
      : engine.CALIBRATED_EXTREME_PARAMS;

    const telemetryBucket = collectTelemetry ? createTelemetryBucket() : null;
    const byStratum = new Map();
    const outcomes = returnOutcomes ? [] : null;
    let vacasCompleted = 0;
    let handsCompleted = 0;

    for (let i = 0; i < tasks.length; i++) {
      const outcome = playMirroredPair(tasks[i], {
        extremeParams,
        collectTelemetry,
        telemetryBucket,
      });

      vacasCompleted += 2;
      handsCompleted += outcome.handsTotal;

      const sKey = outcome.stratumKey ?? "DEFAULT";
      let acc = byStratum.get(sKey);
      if (!acc) {
        acc = {
          stratumKey: sKey,
          wins: 0,
          total: 0,
          gamesWon: 0,
          gamesLost: 0,
          bothWon: 0,
          split: 0,
          bothLost: 0,
          handsTotal: 0,
        };
        byStratum.set(sKey, acc);
      }
      acc.wins += outcome.winsA;
      acc.total += outcome.total;
      acc.gamesWon += outcome.gamesWonA;
      acc.gamesLost += outcome.gamesLostA;
      acc.bothWon += outcome.bothWon;
      acc.split += outcome.split;
      acc.bothLost += outcome.bothLost;
      acc.handsTotal += outcome.handsTotal;

      if (outcomes) outcomes.push(outcome);
    }

    parentPort.postMessage({
      type: "CHUNK_DONE",
      chunkId,
      stratumSummaries: [...byStratum.values()],
      outcomes,
      telemetryBucket,
      vacasCompleted,
      handsCompleted,
    });
  } catch (err) {
    parentPort.postMessage({
      type: "CHUNK_ERROR",
      chunkId: msg.chunkId,
      errorMessage: err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err),
    });
  }
});

parentPort.postMessage({ type: "WORKER_READY" });
