import os from "node:os";
import { Worker } from "node:worker_threads";
import { createTelemetryBucket, mergeTelemetryBuckets } from "./telemetry-aggregator.mjs";

const WORKER_SCRIPT_URL = new URL("./arena-worker.mjs", import.meta.url);

export const DEFAULT_ARENA_THREADS = Math.max(1, Math.min(20, os.availableParallelism() - 2));

export function resolveArenaThreadCount(requested) {
  const parsed = Number(requested);
  if (Number.isInteger(parsed) && parsed >= 1) return Math.min(64, parsed);
  return DEFAULT_ARENA_THREADS;
}

function mergeStratumLists(lists) {
  const byKey = new Map();
  for (const list of lists) {
    for (const s of list) {
      let acc = byKey.get(s.stratumKey);
      if (!acc) {
        acc = {
          stratumKey: s.stratumKey,
          wins: 0,
          total: 0,
          gamesWon: 0,
          gamesLost: 0,
          bothWon: 0,
          split: 0,
          bothLost: 0,
          handsTotal: 0,
        };
        byKey.set(s.stratumKey, acc);
      }
      acc.wins += s.wins;
      acc.total += s.total;
      acc.gamesWon += s.gamesWon;
      acc.gamesLost += s.gamesLost;
      acc.bothWon += s.bothWon;
      acc.split += s.split;
      acc.bothLost += s.bothLost;
      acc.handsTotal += s.handsTotal ?? 0;
    }
  }
  return [...byKey.values()].map((s) => ({
    ...s,
    winRate: s.total > 0 ? s.wins / s.total : 0,
  }));
}

/**
 * Persistent multi-threaded simulation pool keeping `@musete/mus-engine` caches
 * hot in V8 JIT and dynamically load-balancing fine-grained chunks across idle cores.
 */
export class ArenaWorkerPool {
  constructor(numThreads = DEFAULT_ARENA_THREADS) {
    this.numThreads = resolveArenaThreadCount(numThreads);
    this.workers = [];
    this.idleWorkers = [];
    this.pendingQueue = [];
    this.inflightByChunkId = new Map();
    this.nextChunkId = 1;
    this.closed = false;
    this.totalVacasProcessed = 0;
    this.totalHandsProcessed = 0;
  }

  async init() {
    if (this.workers.length > 0) return this;

    const readyPromises = [];
    for (let idx = 0; idx < this.numThreads; idx++) {
      const worker = new Worker(WORKER_SCRIPT_URL);
      this.workers.push(worker);

      readyPromises.push(
        new Promise((resolve, reject) => {
          const onReadyMessage = (msg) => {
            if (msg?.type === "WORKER_READY") {
              worker.off("error", onBootError);
              worker.on("message", (res) => this.#handleWorkerMessage(worker, res));
              worker.on("error", (err) => this.#handleWorkerCrash(worker, err));
              this.idleWorkers.push(worker);
              resolve();
            }
          };
          const onBootError = (err) => reject(err);
          worker.on("message", onReadyMessage);
          worker.on("error", onBootError);
        })
      );
    }

    await Promise.all(readyPromises);
    return this;
  }

  #dispatchNext() {
    while (!this.closed && this.idleWorkers.length > 0 && this.pendingQueue.length > 0) {
      const worker = this.idleWorkers.pop();
      const job = this.pendingQueue.shift();
      this.inflightByChunkId.set(job.chunkId, { worker, job });
      worker.postMessage(job.payload);
    }
  }

  #handleWorkerMessage(worker, msg) {
    if (!msg || (msg.type !== "CHUNK_DONE" && msg.type !== "CHUNK_ERROR")) return;
    const entry = this.inflightByChunkId.get(msg.chunkId);
    this.inflightByChunkId.delete(msg.chunkId);
    if (!this.closed) {
      this.idleWorkers.push(worker);
      this.#dispatchNext();
    }
    if (!entry) return;

    if (msg.type === "CHUNK_ERROR") {
      entry.job.reject(new Error(msg.errorMessage || "Unknown worker error"));
      return;
    }
    this.totalVacasProcessed += msg.vacasCompleted ?? 0;
    this.totalHandsProcessed += msg.handsCompleted ?? 0;
    entry.job.resolve(msg);
  }

  #handleWorkerCrash(_worker, err) {
    for (const [, entry] of this.inflightByChunkId) {
      entry.job.reject(err);
    }
    this.inflightByChunkId.clear();
  }

  async runBatch({
    tasks,
    candidateVector = null,
    collectTelemetry = false,
    returnOutcomes = false,
    chunkSize,
  }) {
    if (this.closed) throw new Error("ArenaWorkerPool is already closed.");
    if (this.workers.length === 0) await this.init();
    if (!Array.isArray(tasks) || tasks.length === 0) {
      return {
        stratumResults: [],
        outcomes: returnOutcomes ? [] : null,
        telemetryBucket: collectTelemetry ? createTelemetryBucket() : null,
        vacasCompleted: 0,
        handsCompleted: 0,
      };
    }

    const effectiveChunkSize =
      typeof chunkSize === "number" && chunkSize >= 1
        ? Math.floor(chunkSize)
        : Math.max(2, Math.min(10, Math.ceil(tasks.length / Math.max(4, this.numThreads))));

    const chunkPromises = [];
    for (let offset = 0; offset < tasks.length; offset += effectiveChunkSize) {
      const slice = tasks.slice(offset, offset + effectiveChunkSize);
      const chunkId = this.nextChunkId++;
      chunkPromises.push(
        new Promise((resolve, reject) => {
          this.pendingQueue.push({
            chunkId,
            resolve,
            reject,
            payload: {
              type: "RUN_CHUNK",
              chunkId,
              tasks: slice,
              candidateVector,
              collectTelemetry,
              returnOutcomes,
            },
          });
        })
      );
    }

    this.#dispatchNext();
    const results = await Promise.all(chunkPromises);

    const stratumResults = mergeStratumLists(results.map((r) => r.stratumSummaries));
    const outcomes = returnOutcomes ? results.flatMap((r) => r.outcomes ?? []) : null;
    let telemetryBucket = null;
    if (collectTelemetry) {
      telemetryBucket = createTelemetryBucket();
      for (const r of results) mergeTelemetryBuckets(telemetryBucket, r.telemetryBucket);
    }

    const vacasCompleted = results.reduce((s, r) => s + (r.vacasCompleted ?? 0), 0);
    const handsCompleted = results.reduce((s, r) => s + (r.handsCompleted ?? 0), 0);

    return { stratumResults, outcomes, telemetryBucket, vacasCompleted, handsCompleted };
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    this.pendingQueue.length = 0;
    await Promise.all(this.workers.map((w) => w.terminate()));
    this.workers.length = 0;
    this.idleWorkers.length = 0;
  }
}
