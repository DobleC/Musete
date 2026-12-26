import { performance } from "node:perf_hooks";
import { ALL_5_PROFILES, summarizeDirectedSeries } from "./colosseum-and-sweep.mjs";
import {
  ALL_128_ROOM_CONFIGS,
  HOLDOUT_MASTER_SEED,
  buildColosseumBatch,
  createDeterministicRng,
  deriveSubSeed,
  formatRuleConfigKey,
} from "./domain-randomizer.mjs";
import {
  computeHorizonConvergenceCurve,
  fitTeamBradleyTerryElo,
} from "./stats-and-elo.mjs";
import { finalizeTelemetryReport } from "./telemetry-aggregator.mjs";

const ALL_6_PROFILES = Object.freeze(["EXTREMA", "EXTREMA_V1", "OPTIMA", "ESTANDAR", "PRUDENTE", "FAROLERO"]);
const V1_MIX_SOCIOS = Object.freeze(["FAROLERO", "PRUDENTE", "ESTANDAR", "OPTIMA"]);

function makeOrthogonalSeriesTasks({ tag, tableKind, teamA, teamB, numPairs, seed }) {
  const rng = createDeterministicRng(seed);
  const partition = (seed >>> 0) & 0xc0000000;
  const manoOffset = rng.nextInt(4);
  const tasks = [];

  for (let i = 0; i < numPairs; i++) {
    const config = ALL_128_ROOM_CONFIGS[i % 128];
    const payload = rng.nextUint32() & 0x3fffffff;
    const matchSeed = ((payload === 0 ? 1 : payload) | partition) | 0;
    tasks.push({
      scenarioId: `holdout-${tag}-${String(i + 1).padStart(5, "0")}`,
      stratumKey: tag,
      seriesTag: tag,
      ruleKey: formatRuleConfigKey(config),
      tableKind,
      matchSeed,
      signalSeed: (rng.nextUint32() | 1) | 0,
      initialManoSeat: (i + manoOffset) % 4,
      config,
      interceptProb: Number((0.15 + rng.nextFloat() * 0.2).toFixed(4)),
      teamA: [...teamA],
      teamB: [...teamB],
    });
  }
  return tasks;
}

function buildHoldoutPlan(isQuick) {
  const extremaPurePairs = isQuick ? 128 : 1536;
  const extremaOtherRivalPairs = isQuick ? 128 : 1280;
  const baselinePairPairs = isQuick ? 64 : 512;
  const mixedBenchmarkPairs = isQuick ? 64 : 768;
  const randomMixedColosseumPairs = isQuick ? 128 : 2304;

  const pureSeriesDefs = [];
  let salt = 1;
  for (let i = 0; i < ALL_5_PROFILES.length; i++) {
    for (let j = i + 1; j < ALL_5_PROFILES.length; j++) {
      const pA = ALL_5_PROFILES[i];
      const pB = ALL_5_PROFILES[j];
      const numPairs =
        pA === "EXTREMA" && pB === "OPTIMA" ? extremaPurePairs
        : pA === "EXTREMA" ? extremaOtherRivalPairs
        : baselinePairPairs;
      pureSeriesDefs.push({
        tag: `PURE_${pA}_VS_${pB}`,
        profileA: pA,
        profileB: pB,
        tableKind: "PURE_2V2",
        teamA: [pA, pA],
        teamB: [pB, pB],
        numPairs,
        seed: deriveSubSeed(HOLDOUT_MASTER_SEED, salt++),
      });
    }
  }

  const mixedBenchmarkDefs = [
    { tag: "MIX_EX_FAR_VS_OPT_FAR", label: "EXTREMA+FAROLERO vs OPTIMA+FAROLERO", teamA: ["EXTREMA", "FAROLERO"], teamB: ["OPTIMA", "FAROLERO"] },
    { tag: "MIX_EX_PRU_VS_OPT_PRU", label: "EXTREMA+PRUDENTE vs OPTIMA+PRUDENTE", teamA: ["EXTREMA", "PRUDENTE"], teamB: ["OPTIMA", "PRUDENTE"] },
    { tag: "MIX_EX_EST_VS_OPT_EST", label: "EXTREMA+ESTANDAR vs OPTIMA+ESTANDAR", teamA: ["EXTREMA", "ESTANDAR"], teamB: ["OPTIMA", "ESTANDAR"] },
    { tag: "MIX_EX_OPT_VS_OPT_OPT", label: "EXTREMA+OPTIMA vs OPTIMA+OPTIMA", teamA: ["EXTREMA", "OPTIMA"], teamB: ["OPTIMA", "OPTIMA"] },
    { tag: "MIX_EX_OPT_VS_EST_FAR", label: "EXTREMA+OPTIMA vs ESTANDAR+FAROLERO", teamA: ["EXTREMA", "OPTIMA"], teamB: ["ESTANDAR", "FAROLERO"] },
  ].map((d) => ({
    ...d,
    tableKind: "MIXED_2V2",
    numPairs: mixedBenchmarkPairs,
    seed: deriveSubSeed(HOLDOUT_MASTER_SEED, 100 + salt++),
  }));

  const tasks = [];
  for (const def of pureSeriesDefs) tasks.push(...makeOrthogonalSeriesTasks(def));
  for (const def of mixedBenchmarkDefs) tasks.push(...makeOrthogonalSeriesTasks(def));

  const mixedColosseumRaw = buildColosseumBatch(ALL_5_PROFILES, randomMixedColosseumPairs * 2, deriveSubSeed(HOLDOUT_MASTER_SEED, 501))
    .filter((t) => t.tableKind === "MIXED_2V2")
    .slice(0, randomMixedColosseumPairs)
    .map((t) => ({ ...t, stratumKey: "MIX_COLOSSEUM_5CPU", seriesTag: "MIX_COLOSSEUM_5CPU" }));
  tasks.push(...mixedColosseumRaw);

  const v1PureTasks = makeOrthogonalSeriesTasks({
    tag: "PURE_EXTREMA_VS_EXTREMA_V1",
    tableKind: "PURE_2V2",
    teamA: ["EXTREMA", "EXTREMA"],
    teamB: ["EXTREMA_V1", "EXTREMA_V1"],
    numPairs: extremaPurePairs,
    seed: deriveSubSeed(HOLDOUT_MASTER_SEED, 701),
  });
  const v1MixBase = makeOrthogonalSeriesTasks({
    tag: "MIX_EXTREMA_VS_EXTREMA_V1",
    tableKind: "MIXED_2V2",
    teamA: ["EXTREMA", "FAROLERO"],
    teamB: ["EXTREMA_V1", "FAROLERO"],
    numPairs: isQuick ? 128 : 1024,
    seed: deriveSubSeed(HOLDOUT_MASTER_SEED, 702),
  }).map((t, idx) => {
    const socio = V1_MIX_SOCIOS[idx % V1_MIX_SOCIOS.length];
    return { ...t, teamA: ["EXTREMA", socio], teamB: ["EXTREMA_V1", socio] };
  });
  tasks.push(...v1PureTasks, ...v1MixBase);

  return { pureSeriesDefs, mixedBenchmarkDefs, tasks };
}

function buildRuleSlicesReport(extremaPureOutcomes) {
  const sliceDefs = [
    ["deckMode:8_REYES", (o) => o.config.deckMode === "8_REYES"],
    ["deckMode:4_REYES", (o) => o.config.deckMode === "4_REYES"],
    ["targetScore:40", (o) => o.config.targetScore === 40],
    ["targetScore:30", (o) => o.config.targetScore === 30],
    ["gamesPerVaca:3", (o) => o.config.gamesPerVaca === 3],
    ["gamesPerVaca:5", (o) => o.config.gamesPerVaca === 5],
    ["signalsMode:DIGITAL_TACTIL", (o) => o.config.signalsMode === "DIGITAL_TACTIL"],
    ["signalsMode:PRESENCIAL_FISICO", (o) => o.config.signalsMode === "PRESENCIAL_FISICO"],
    ["musCorridoFirstHand:ON", (o) => o.config.enableMusCorridoFirstHand === true],
    ["musCorridoFirstHand:OFF", (o) => o.config.enableMusCorridoFirstHand === false],
    ["laRebonita:ON", (o) => o.config.enableLaReal === true],
    ["laRebonita:OFF", (o) => o.config.enableLaReal === false],
    ["elPerete:ON", (o) => o.config.enablePerete === true],
    ["elPerete:OFF", (o) => o.config.enablePerete === false],
  ];

  const vsAllRivals = {};
  const vsOptimaOnly = {};
  for (const [sliceKey, fn] of sliceDefs) {
    vsAllRivals[sliceKey] = summarizeDirectedSeries(extremaPureOutcomes, fn);
    vsOptimaOnly[sliceKey] = summarizeDirectedSeries(extremaPureOutcomes, (o) => o.teamB[0] === "OPTIMA" && fn(o));
  }
  return { vsAllRivals, vsOptimaOnly };
}

/**
 * Stage 3a: Strictly Out-of-Sample 5-CPU Holdout Cross-Matrix, Mixed Partnerships,
 * Elo Tournament, Horizon Convergence Curves, and Forensic Telemetry.
 */
export async function runHoldoutEvaluation(pool, candidateVector = null, { isQuick = false } = {}) {
  const t0 = performance.now();
  const { pureSeriesDefs, mixedBenchmarkDefs, tasks } = buildHoldoutPlan(isQuick);

  const batch = await pool.runBatch({
    tasks,
    candidateVector,
    collectTelemetry: true,
    returnOutcomes: true,
  });
  const outcomes = batch.outcomes ?? [];

  const byTag = new Map();
  for (const o of outcomes) {
    const key = o.stratumKey ?? "OTHER";
    let arr = byTag.get(key);
    if (!arr) { arr = []; byTag.set(key, arr); }
    arr.push(o);
  }

  const pureCrossMatrix = pureSeriesDefs.map((def) => {
    const list = byTag.get(def.tag) ?? [];
    return {
      seriesTag: def.tag,
      profileA: def.profileA,
      profileB: def.profileB,
      overall: summarizeDirectedSeries(list),
      reyes8: summarizeDirectedSeries(list, (o) => o.config.deckMode === "8_REYES"),
      reyes4: summarizeDirectedSeries(list, (o) => o.config.deckMode === "4_REYES"),
      tactil: summarizeDirectedSeries(list, (o) => o.config.signalsMode === "DIGITAL_TACTIL"),
      fisico: summarizeDirectedSeries(list, (o) => o.config.signalsMode === "PRESENCIAL_FISICO"),
    };
  });

  const mixedPartnerBenchmarks = mixedBenchmarkDefs.map((def) => {
    const list = byTag.get(def.tag) ?? [];
    return {
      seriesTag: def.tag,
      label: def.label,
      teamA: def.teamA,
      teamB: def.teamB,
      overall: summarizeDirectedSeries(list),
      reyes8: summarizeDirectedSeries(list, (o) => o.config.deckMode === "8_REYES"),
      reyes4: summarizeDirectedSeries(list, (o) => o.config.deckMode === "4_REYES"),
    };
  });

  const extremaPureOutcomes = outcomes.filter(
    (o) => o.tableKind === "PURE_2V2" && o.teamA[0] === "EXTREMA" && o.teamB[0] !== "EXTREMA_V1"
  );
  const outcomes5Cpu = outcomes.filter(
    (o) => !o.teamA.includes("EXTREMA_V1") && !o.teamB.includes("EXTREMA_V1")
  );
  const v1PureList = byTag.get("PURE_EXTREMA_VS_EXTREMA_V1") ?? [];
  const v1MixList = byTag.get("MIX_EXTREMA_VS_EXTREMA_V1") ?? [];
  const extremaMixedReplacementOutcomes = mixedBenchmarkDefs
    .slice(0, 4)
    .flatMap((d) => byTag.get(d.tag) ?? []);

  const horizonSeed = deriveSubSeed(HOLDOUT_MASTER_SEED, 909);
  const horizonConvergence = {
    EXTREMA_VS_EXTREMA_V1: computeHorizonConvergenceCurve(v1PureList, horizonSeed ^ 55),
    EXTREMA_VS_OPTIMA: computeHorizonConvergenceCurve(byTag.get("PURE_EXTREMA_VS_OPTIMA") ?? [], horizonSeed),
    EXTREMA_VS_ESTANDAR: computeHorizonConvergenceCurve(byTag.get("PURE_EXTREMA_VS_ESTANDAR") ?? [], horizonSeed ^ 11),
    EXTREMA_VS_PRUDENTE: computeHorizonConvergenceCurve(byTag.get("PURE_EXTREMA_VS_PRUDENTE") ?? [], horizonSeed ^ 22),
    EXTREMA_VS_FAROLERO: computeHorizonConvergenceCurve(byTag.get("PURE_EXTREMA_VS_FAROLERO") ?? [], horizonSeed ^ 33),
    EXTREMA_VS_ALL_RIVALS: computeHorizonConvergenceCurve(extremaPureOutcomes, horizonSeed ^ 44),
  };

  return {
    stage: "HOLDOUT_5CPU_EVALUATION",
    masterSeed: HOLDOUT_MASTER_SEED,
    elapsedSec: Number(((performance.now() - t0) / 1000).toFixed(2)),
    mirroredPairs: tasks.length,
    totalVacas: batch.vacasCompleted,
    totalVacas5Cpu: outcomes5Cpu.length * 2,
    totalHands: batch.handsCompleted,
    elo: {
      global: fitTeamBradleyTerryElo(outcomes5Cpu, ALL_5_PROFILES, "ESTANDAR", 1500),
      pure2v2: fitTeamBradleyTerryElo(outcomes5Cpu.filter((o) => o.tableKind === "PURE_2V2"), ALL_5_PROFILES, "ESTANDAR", 1500),
      mixed2v2: fitTeamBradleyTerryElo(outcomes5Cpu.filter((o) => o.tableKind === "MIXED_2V2"), ALL_5_PROFILES, "ESTANDAR", 1500),
      reyes8: fitTeamBradleyTerryElo(outcomes5Cpu.filter((o) => o.config.deckMode === "8_REYES"), ALL_5_PROFILES, "ESTANDAR", 1500),
      reyes4: fitTeamBradleyTerryElo(outcomes5Cpu.filter((o) => o.config.deckMode === "4_REYES"), ALL_5_PROFILES, "ESTANDAR", 1500),
    },
    eloWithV1: {
      global: fitTeamBradleyTerryElo(outcomes, ALL_6_PROFILES, "ESTANDAR", 1500),
      reyes8: fitTeamBradleyTerryElo(outcomes.filter((o) => o.config.deckMode === "8_REYES"), ALL_6_PROFILES, "ESTANDAR", 1500),
      reyes4: fitTeamBradleyTerryElo(outcomes.filter((o) => o.config.deckMode === "4_REYES"), ALL_6_PROFILES, "ESTANDAR", 1500),
    },
    extremaVsV1: {
      pureOverall: summarizeDirectedSeries(v1PureList),
      pure8Reyes: summarizeDirectedSeries(v1PureList, (o) => o.config.deckMode === "8_REYES"),
      pure4Reyes: summarizeDirectedSeries(v1PureList, (o) => o.config.deckMode === "4_REYES"),
      pureTactil: summarizeDirectedSeries(v1PureList, (o) => o.config.signalsMode === "DIGITAL_TACTIL"),
      pureFisico: summarizeDirectedSeries(v1PureList, (o) => o.config.signalsMode === "PRESENCIAL_FISICO"),
      mixedOverall: summarizeDirectedSeries(v1MixList),
      mixedBySocio: Object.fromEntries(
        V1_MIX_SOCIOS.map((socio) => [socio, summarizeDirectedSeries(v1MixList, (o) => o.teamA[1] === socio)])
      ),
    },
    extremaHeadline: {
      pureVsExtremaV1: summarizeDirectedSeries(v1PureList),
      mixedVsExtremaV1: summarizeDirectedSeries(v1MixList),
      pureVsAllRivals: summarizeDirectedSeries(extremaPureOutcomes),
      pureVsOptima: summarizeDirectedSeries(byTag.get("PURE_EXTREMA_VS_OPTIMA") ?? []),
      pureVsEstandar: summarizeDirectedSeries(byTag.get("PURE_EXTREMA_VS_ESTANDAR") ?? []),
      pureVsPrudente: summarizeDirectedSeries(byTag.get("PURE_EXTREMA_VS_PRUDENTE") ?? []),
      pureVsFarolero: summarizeDirectedSeries(byTag.get("PURE_EXTREMA_VS_FAROLERO") ?? []),
      mixedPartnerUpgradeVsOptima: summarizeDirectedSeries(extremaMixedReplacementOutcomes),
    },
    pureCrossMatrix,
    mixedPartnerBenchmarks,
    extremaRuleSlices: buildRuleSlicesReport(extremaPureOutcomes),
    horizonConvergence,
    telemetry: finalizeTelemetryReport(batch.telemetryBucket),
  };
}
