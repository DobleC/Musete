import { performance } from "node:perf_hooks";
import {
  ALL_128_ROOM_CONFIGS,
  COLOSSEUM_MASTER_SEED,
  SIGNAL_CAZA_SWEEP_POINTS,
  SIGNAL_SWEEP_MASTER_SEED,
  buildColosseumBatch,
  buildSignalCazaSweepTasks,
  createDeterministicRng,
  deriveSubSeed,
  formatRuleConfigKey,
} from "./domain-randomizer.mjs";
import { fitTeamBradleyTerryElo, pairedMirrorTest, wilsonConfidenceInterval } from "./stats-and-elo.mjs";
import { finalizeTelemetryReport } from "./telemetry-aggregator.mjs";

export const BASELINE_4_PROFILES = Object.freeze(["OPTIMA", "ESTANDAR", "PRUDENTE", "FAROLERO"]);
export const ALL_5_PROFILES = Object.freeze(["EXTREMA", "OPTIMA", "ESTANDAR", "PRUDENTE", "FAROLERO"]);

export function summarizeDirectedSeries(outcomes, predicate = null) {
  let [wins, total, bothWon, split, bothLost, gamesWon, gamesLost, handsTotal] = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const o of outcomes) {
    if (predicate && !predicate(o)) continue;
    wins += o.winsA; total += o.total;
    bothWon += o.bothWon; split += o.split; bothLost += o.bothLost;
    gamesWon += o.gamesWonA; gamesLost += o.gamesLostA; handsTotal += o.handsTotal;
  }
  const ci = wilsonConfidenceInterval(wins, total);
  const mirror = pairedMirrorTest(bothWon, split, bothLost);
  return {
    wins, total, winRate: ci.rate, ci95Low: ci.low, ci95High: ci.high, ciHalfWidth: ci.halfWidth,
    bothWon, split, bothLost, zScore: mirror.zScore, pValue: mirror.pValue,
    gamesWon, gamesLost, gameWinRate: gamesWon + gamesLost > 0 ? gamesWon / (gamesWon + gamesLost) : 0,
    handsTotal,
  };
}

function summarizePurePairFromColosseum(outcomes, pA, pB) {
  let [wins, total, bothWon, split, bothLost, gamesWon, gamesLost] = [0, 0, 0, 0, 0, 0, 0];
  for (const o of outcomes) {
    if (o.tableKind !== "PURE_2V2") continue;
    const [a0, b0] = [o.teamA[0], o.teamB[0]];
    if (a0 === pA && b0 === pB) {
      wins += o.winsA; total += o.total; bothWon += o.bothWon; split += o.split; bothLost += o.bothLost;
      gamesWon += o.gamesWonA; gamesLost += o.gamesLostA;
    } else if (a0 === pB && b0 === pA) {
      wins += o.total - o.winsA; total += o.total; bothWon += o.bothLost; split += o.split; bothLost += o.bothWon;
      gamesWon += o.gamesLostA; gamesLost += o.gamesWonA;
    }
  }
  const ci = wilsonConfidenceInterval(wins, total);
  const mirror = pairedMirrorTest(bothWon, split, bothLost);
  return {
    profileA: pA, profileB: pB, winsA: wins, total, winRateA: ci.rate, ci95Low: ci.low, ci95High: ci.high,
    bothWon, split, bothLost, zScore: mirror.zScore, pValue: mirror.pValue, gamesWonA: gamesWon, gamesLostA: gamesLost,
  };
}

/**
 * Stage 1: Baseline 4-CPU Multi-Modal Colosseum across all 128 `RoomRulesConfig` combinations.
 */
export async function runBaselineColosseum(pool, { mirroredPairs = 6000 } = {}) {
  const t0 = performance.now();
  const tasks = buildColosseumBatch(BASELINE_4_PROFILES, mirroredPairs, COLOSSEUM_MASTER_SEED);
  const batch = await pool.runBatch({ tasks, collectTelemetry: true, returnOutcomes: true });
  const outcomes = batch.outcomes ?? [];

  const uniqueRuleKeys = new Set(outcomes.map((o) => o.ruleKey));
  const pureCrossMatrix = [];
  for (let i = 0; i < BASELINE_4_PROFILES.length; i++) {
    for (let j = i + 1; j < BASELINE_4_PROFILES.length; j++) {
      pureCrossMatrix.push(summarizePurePairFromColosseum(outcomes, BASELINE_4_PROFILES[i], BASELINE_4_PROFILES[j]));
    }
  }

  return {
    stage: "COLOSSEUM_4CPU_BASELINE",
    masterSeed: COLOSSEUM_MASTER_SEED,
    elapsedSec: Number(((performance.now() - t0) / 1000).toFixed(2)),
    mirroredPairs: tasks.length,
    totalVacas: batch.vacasCompleted,
    totalHands: batch.handsCompleted,
    distinctRuleConfigsCovered: uniqueRuleKeys.size,
    eloGlobal: fitTeamBradleyTerryElo(outcomes, BASELINE_4_PROFILES, "ESTANDAR", 1500),
    elo8Reyes: fitTeamBradleyTerryElo(outcomes.filter((o) => o.config.deckMode === "8_REYES"), BASELINE_4_PROFILES, "ESTANDAR", 1500),
    elo4Reyes: fitTeamBradleyTerryElo(outcomes.filter((o) => o.config.deckMode === "4_REYES"), BASELINE_4_PROFILES, "ESTANDAR", 1500),
    eloPure2v2: fitTeamBradleyTerryElo(outcomes.filter((o) => o.tableKind === "PURE_2V2"), BASELINE_4_PROFILES, "ESTANDAR", 1500),
    eloMixed2v2: fitTeamBradleyTerryElo(outcomes.filter((o) => o.tableKind === "MIXED_2V2"), BASELINE_4_PROFILES, "ESTANDAR", 1500),
    pureCrossMatrix,
    telemetry: finalizeTelemetryReport(batch.telemetryBucket),
  };
}

function buildExtremaFocusedSweepTasks(pairsPerPoint, seed) {
  const rng = createDeterministicRng(seed);
  const templates = [
    { tableKind: "PURE_2V2", teamA: ["EXTREMA", "EXTREMA"], teamB: ["OPTIMA", "OPTIMA"] },
    { tableKind: "PURE_2V2", teamA: ["EXTREMA", "EXTREMA"], teamB: ["OPTIMA", "OPTIMA"] },
    { tableKind: "PURE_2V2", teamA: ["EXTREMA", "EXTREMA"], teamB: ["ESTANDAR", "ESTANDAR"] },
    { tableKind: "PURE_2V2", teamA: ["EXTREMA", "EXTREMA"], teamB: ["PRUDENTE", "PRUDENTE"] },
    { tableKind: "PURE_2V2", teamA: ["EXTREMA", "EXTREMA"], teamB: ["FAROLERO", "FAROLERO"] },
    { tableKind: "MIXED_2V2", teamA: ["EXTREMA", "FAROLERO"], teamB: ["OPTIMA", "FAROLERO"] },
    { tableKind: "MIXED_2V2", teamA: ["EXTREMA", "PRUDENTE"], teamB: ["OPTIMA", "PRUDENTE"] },
    { tableKind: "MIXED_2V2", teamA: ["EXTREMA", "ESTANDAR"], teamB: ["OPTIMA", "ESTANDAR"] },
  ];
  const deals = Array.from({ length: pairsPerPoint }, (_, idx) => {
    const payload = rng.nextUint32() & 0x3fffffff;
    const matchSeed = ((payload === 0 ? 1 : payload) | ((seed >>> 0) & 0xc0000000)) | 0;
    return {
      idx,
      baseCfg: ALL_128_ROOM_CONFIGS[idx % 128],
      tpl: templates[idx % templates.length],
      matchSeed,
      signalSeed: (rng.nextUint32() | 1) | 0,
      initialManoSeat: idx % 4,
    };
  });

  const byPoint = new Map();
  for (const pt of SIGNAL_CAZA_SWEEP_POINTS) {
    const list = deals.map((d) => {
      const config = Object.freeze({ ...d.baseCfg, signalsMode: pt.signalsMode });
      return {
        scenarioId: `exsweep-${pt.pointKey}-${String(d.idx + 1).padStart(5, "0")}`,
        stratumKey: pt.pointKey,
        sweepPointKey: pt.pointKey,
        ruleKey: formatRuleConfigKey(config),
        tableKind: d.tpl.tableKind,
        matchSeed: d.matchSeed,
        signalSeed: d.signalSeed,
        initialManoSeat: d.initialManoSeat,
        config,
        interceptProb: pt.interceptProb,
        teamA: [...d.tpl.teamA],
        teamB: [...d.tpl.teamB],
      };
    });
    byPoint.set(pt.pointKey, list);
  }
  return byPoint;
}

/**
 * Stage 3b: 8-Point Signal & Interception Sweep (`PRESENCIAL_FISICO` + `p_caza in {0%..75%}`).
 */
export async function runSignalCazaSweep(pool, candidateVector = null, { focusedPairsPerPoint = 448, colosseumPairsPerPoint = 192 } = {}) {
  const t0 = performance.now();
  const focusedByPoint = buildExtremaFocusedSweepTasks(focusedPairsPerPoint, SIGNAL_SWEEP_MASTER_SEED);
  const colosseumTasks = buildSignalCazaSweepTasks(ALL_5_PROFILES, colosseumPairsPerPoint, deriveSubSeed(SIGNAL_SWEEP_MASTER_SEED, 91));

  const pointsReport = [];
  let totalVacas = 0;
  let totalHands = 0;

  for (const pt of SIGNAL_CAZA_SWEEP_POINTS) {
    const ptFocused = focusedByPoint.get(pt.pointKey) ?? [];
    const ptColosseum = colosseumTasks.filter((t) => t.sweepPointKey === pt.pointKey);
    const combinedTasks = [...ptFocused, ...ptColosseum];

    const batch = await pool.runBatch({
      tasks: combinedTasks,
      candidateVector,
      collectTelemetry: true,
      returnOutcomes: true,
    });
    totalVacas += batch.vacasCompleted;
    totalHands += batch.handsCompleted;

    const focusedOutcomes = (batch.outcomes ?? []).slice(0, ptFocused.length);
    const allOutcomes = batch.outcomes ?? [];
    const tel = finalizeTelemetryReport(batch.telemetryBucket);

    let [sigEmitted, sigCaught] = [0, 0];
    for (const s of tel?.signalsByProfile ?? []) { sigEmitted += s.emitted; sigCaught += s.intercepted; }

    pointsReport.push({
      pointKey: pt.pointKey,
      signalsMode: pt.signalsMode,
      nominalSeatInterceptProb: pt.interceptProb,
      theoreticalTeamInterceptProb: pt.signalsMode === "DIGITAL_TACTIL" ? Number((1 - (1 - pt.interceptProb) ** 2).toFixed(4)) : 0,
      empiricalTeamInterceptRate: sigEmitted > 0 ? sigCaught / sigEmitted : 0,
      vacasAtPoint: batch.vacasCompleted,
      extremaOverall: summarizeDirectedSeries(focusedOutcomes),
      extremaPureVsOptima: summarizeDirectedSeries(
        focusedOutcomes,
        (o) => o.tableKind === "PURE_2V2" && o.teamB[0] === "OPTIMA"
      ),
      extremaPure8Reyes: summarizeDirectedSeries(focusedOutcomes, (o) => o.config.deckMode === "8_REYES"),
      extremaPure4Reyes: summarizeDirectedSeries(focusedOutcomes, (o) => o.config.deckMode === "4_REYES"),
      elo5Cpu: fitTeamBradleyTerryElo(allOutcomes, ALL_5_PROFILES, "ESTANDAR", 1500),
      signalsByProfile: tel?.signalsByProfile ?? [],
      signalHandImpact: tel?.signalHandImpact ?? [],
    });
  }

  return {
    stage: "SIGNAL_CAZA_SWEEP_8PT",
    masterSeed: SIGNAL_SWEEP_MASTER_SEED,
    elapsedSec: Number(((performance.now() - t0) / 1000).toFixed(2)),
    totalVacas,
    totalHands,
    points: pointsReport,
  };
}
