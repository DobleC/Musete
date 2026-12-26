/**
 * Disjoint master seeds partitioned by top 2 bits (`00`, `01`, `10`, `11`) so `matchSeed`
 * streams across Colosseum, Training, Holdout, and Signal Sweep never overlap.
 */
export const COLOSSEUM_MASTER_SEED = 0x143f6a88;
export const TRAINING_MASTER_SEED = 0x55a308d3;
export const HOLDOUT_MASTER_SEED = 0x93198a2e;
export const SIGNAL_SWEEP_MASTER_SEED = 0xd3707344;
export const TRAINING_STRATA_COUNT = 20;

const DEFAULT_RIVALS = Object.freeze(["OPTIMA", "ESTANDAR", "PRUDENTE", "FAROLERO"]);
const SWEEP_PROBS = [0.0, 0.1, 0.2, 0.25, 0.35, 0.5, 0.75];

export const SIGNAL_CAZA_SWEEP_POINTS = Object.freeze([
  Object.freeze({ pointKey: "PRESENCIAL_FISICO", signalsMode: "PRESENCIAL_FISICO", interceptProb: 0.0 }),
  ...SWEEP_PROBS.map((p) =>
    Object.freeze({ pointKey: `TACTIL_P${String(Math.round(p * 100)).padStart(2, "0")}`, signalsMode: "DIGITAL_TACTIL", interceptProb: p })
  ),
]);

/** Zero-bias deterministic SplitMix32 PRNG. */
export function createDeterministicRng(masterSeed) {
  let state = masterSeed >>> 0;
  function nextUint32() {
    state = (state + 0x9e3779b9) >>> 0;
    let z = Math.imul(state ^ (state >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return (z ^ (z >>> 16)) >>> 0;
  }
  function nextFloat() {
    return nextUint32() / 4294967296;
  }
  function nextInt(minOrMax, maxExclusive) {
    const lower = maxExclusive === undefined ? 0 : Math.trunc(minOrMax);
    const upper = maxExclusive === undefined ? Math.trunc(minOrMax) : Math.trunc(maxExclusive);
    const span = upper - lower;
    if (!Number.isInteger(span) || span <= 0 || span > 0x100000000) throw new RangeError(`Invalid range [${lower}, ${upper})`);
    if (span === 1) return lower;
    const threshold = 4294967296 - (4294967296 % span);
    for (;;) {
      const sample = nextUint32();
      if (sample < threshold) return lower + (sample % span);
    }
  }
  function pick(items) {
    if (!Array.isArray(items) || items.length === 0) throw new Error("Empty collection in pick().");
    return items[nextInt(items.length)];
  }
  return { nextUint32, nextFloat, nextInt, pick };
}

/** Derives an independent sub-seed preserving the top-2-bit domain partition of `baseSeed`. */
export function deriveSubSeed(baseSeed, salt) {
  const partitionBits = (baseSeed >>> 0) & 0xc0000000;
  let z = ((baseSeed >>> 0) ^ Math.imul((salt >>> 0) + 1, 0x9e3779b9)) >>> 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
  const payload = (z ^ (z >>> 16)) & 0x3fffffff;
  return (((payload === 0 ? 1 : payload) | partitionBits) >>> 0);
}

function drawPartitionedMatchSeed(rng, domainSeed) {
  const payload = rng.nextUint32() & 0x3fffffff;
  return ((payload === 0 ? 1 : payload) | ((domainSeed >>> 0) & 0xc0000000)) | 0;
}

export function formatRuleConfigKey(cfg) {
  const dm = cfg.deckMode === "8_REYES" ? "8R" : "4R";
  const sig = cfg.signalsMode === "DIGITAL_TACTIL" ? "TAC" : "FIS";
  return `${dm}_${cfg.targetScore}_${cfg.gamesPerVaca}G_${sig}_${cfg.enableMusCorridoFirstHand ? "MC1" : "MC0"}_${cfg.enableLaReal ? "LR1" : "LR0"}_${cfg.enablePerete ? "PE1" : "PE0"}`;
}

/** Enumerates all 2^7 = 128 exact `RoomRulesConfig` combinations. */
export function enumerateAllRoomConfigs() {
  return Object.freeze(
    Array.from({ length: 128 }, (_, mask) =>
      Object.freeze({
        deckMode: (mask & 64) === 0 ? "8_REYES" : "4_REYES",
        targetScore: (mask & 32) === 0 ? 40 : 30,
        gamesPerVaca: (mask & 16) === 0 ? 3 : 5,
        signalsMode: (mask & 8) === 0 ? "DIGITAL_TACTIL" : "PRESENCIAL_FISICO",
        enableMusCorridoFirstHand: (mask & 4) === 0,
        enableLaReal: (mask & 2) === 0,
        enablePerete: (mask & 1) === 0,
      })
    )
  );
}

export const ALL_128_ROOM_CONFIGS = enumerateAllRoomConfigs();

function shuffleCopy(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildMatchupCatalogs(profiles) {
  const pure = [];
  for (let i = 0; i < profiles.length; i++) {
    for (let j = i + 1; j < profiles.length; j++) {
      pure.push({ tableKind: "PURE_2V2", teamA: [profiles[i], profiles[i]], teamB: [profiles[j], profiles[j]] });
    }
  }
  if (pure.length === 0) pure.push({ tableKind: "PURE_2V2", teamA: [profiles[0] ?? "ESTANDAR", profiles[0] ?? "ESTANDAR"], teamB: [profiles[0] ?? "ESTANDAR", profiles[0] ?? "ESTANDAR"] });
  const mixed = [];
  for (let a = 0; a < profiles.length; a++) {
    for (let b = a + 1; b < profiles.length; b++) {
      for (let c = b + 1; c < profiles.length; c++) {
        for (let d = c + 1; d < profiles.length; d++) {
          mixed.push(
            { tableKind: "MIXED_2V2", teamA: [profiles[a], profiles[b]], teamB: [profiles[c], profiles[d]] },
            { tableKind: "MIXED_2V2", teamA: [profiles[a], profiles[c]], teamB: [profiles[b], profiles[d]] },
            { tableKind: "MIXED_2V2", teamA: [profiles[a], profiles[d]], teamB: [profiles[b], profiles[c]] }
          );
        }
      }
      for (let c = 0; c < profiles.length; c++) {
        if (c !== a && c !== b) mixed.push({ tableKind: "MIXED_2V2", teamA: [profiles[a], profiles[c]], teamB: [profiles[b], profiles[c]] });
      }
    }
  }
  return { pure, mixed: mixed.length > 0 ? mixed : pure };
}

export function buildColosseumBatch(profiles, totalMirroredPairs, seed = COLOSSEUM_MASTER_SEED) {
  const rng = createDeterministicRng(seed);
  const { pure, mixed } = buildMatchupCatalogs(profiles);
  const tasks = [];
  let [shuffledConfigs, shuffledPure, shuffledMixed, pureCur, mixedCur] = [[], [], [], 0, 0];
  const manoOffset = rng.nextInt(4);

  for (let i = 0; i < totalMirroredPairs; i++) {
    if (i % 128 === 0) shuffledConfigs = shuffleCopy(ALL_128_ROOM_CONFIGS, rng);
    const config = shuffledConfigs[i % 128];
    let matchup;
    if (i % 2 === 0) {
      if (pureCur % pure.length === 0) shuffledPure = shuffleCopy(pure, rng);
      matchup = shuffledPure[pureCur++ % pure.length];
    } else {
      if (mixedCur % mixed.length === 0) shuffledMixed = shuffleCopy(mixed, rng);
      matchup = shuffledMixed[mixedCur++ % mixed.length];
    }
    const swap = rng.nextInt(2) === 1;
    tasks.push({
      scenarioId: `colosseum-${String(i + 1).padStart(6, "0")}`,
      stratumKey: `${config.deckMode}_${config.targetScore}_${matchup.tableKind === "PURE_2V2" ? "PURE" : "MIXED"}`,
      ruleKey: formatRuleConfigKey(config),
      tableKind: matchup.tableKind,
      matchSeed: drawPartitionedMatchSeed(rng, seed),
      signalSeed: (rng.nextUint32() | 1) | 0,
      initialManoSeat: (i + manoOffset) % 4,
      config,
      interceptProb: Number((0.15 + rng.nextFloat() * 0.2).toFixed(4)),
      teamA: swap ? [...matchup.teamB] : [...matchup.teamA],
      teamB: swap ? [...matchup.teamA] : [...matchup.teamB],
    });
  }
  return tasks;
}

export function buildTrainingStrataTasks(
  rivals = DEFAULT_RIVALS,
  numPairsPerStratum = 4,
  generationSeed = TRAINING_MASTER_SEED,
  candidateProfile = "EXTREMA"
) {
  const rng = createDeterministicRng(generationSeed);
  const list = Array.isArray(rivals) && rivals.length > 0 ? rivals : DEFAULT_RIVALS;
  const [optima, estandar, prudente, farolero] = ["OPTIMA", "ESTANDAR", "PRUDENTE", "FAROLERO"].map((n, idx) =>
    list.includes(n) ? n : list[idx % list.length]
  );
  const C = candidateProfile;
  const socios = [farolero, prudente, estandar, optima];
  const templates = [
    ["PURE_EXTREMA_V1", "PURE_2V2", () => [C, C], () => ["EXTREMA_V1", "EXTREMA_V1"]],
    ["PURE_OPTIMA", "PURE_2V2", () => [C, C], () => [optima, optima]],
    ["PURE_ESTANDAR", "PURE_2V2", () => [C, C], () => [estandar, estandar]],
    ["PURE_PRUDENTE", "PURE_2V2", () => [C, C], () => [prudente, prudente]],
    ["PURE_FAROLERO", "PURE_2V2", () => [C, C], () => [farolero, farolero]],
    ["MIX_EXTREMA_V1", "MIXED_2V2", (p) => [C, socios[p % 4]], (p) => ["EXTREMA_V1", socios[p % 4]]],
    ["MIX_FAROLERO", "MIXED_2V2", () => [C, farolero], () => [optima, farolero]],
    ["MIX_PRUDENTE", "MIXED_2V2", () => [C, prudente], () => [optima, prudente]],
    ["MIX_ESTANDAR", "MIXED_2V2", () => [C, estandar], () => [optima, estandar]],
    ["MIX_OPTIMA", "MIXED_2V2", () => [C, optima], (p) => (p % 2 === 0 ? ["EXTREMA_V1", farolero] : [estandar, prudente])],
  ];
  const [flagSalt, manoSalt, tasks] = [rng.nextInt(8), rng.nextInt(4), []];

  for (let pairIdx = 0; pairIdx < numPairsPerStratum; pairIdx++) {
    for (let s = 0; s < TRAINING_STRATA_COUNT; s++) {
      const deckMode = s < 10 ? "8_REYES" : "4_REYES";
      const [suffix, tableKind, teamAFn, teamBFn] = templates[s % 10];
      const castizoMask = (s * 3 + pairIdx * 5 + flagSalt) & 7;
      const config = Object.freeze({
        deckMode,
        targetScore: ((s + pairIdx) & 1) === 0 ? 40 : 30,
        gamesPerVaca: (((s >> 1) + pairIdx) & 1) === 0 ? 3 : 5,
        signalsMode: (((s >> 2) + pairIdx) & 1) === 0 ? "DIGITAL_TACTIL" : "PRESENCIAL_FISICO",
        enableMusCorridoFirstHand: (castizoMask & 1) !== 0,
        enableLaReal: (castizoMask & 2) !== 0,
        enablePerete: (castizoMask & 4) !== 0,
      });
      const stratumKey = `S${String(s + 1).padStart(2, "0")}_${deckMode === "8_REYES" ? "8R" : "4R"}_${suffix}`;
      tasks.push({
        scenarioId: `train-${stratumKey}-p${String(pairIdx + 1).padStart(4, "0")}`,
        stratumKey, stratumIndex: s, pairIndex: pairIdx, ruleKey: formatRuleConfigKey(config), tableKind,
        matchSeed: drawPartitionedMatchSeed(rng, generationSeed), signalSeed: (rng.nextUint32() | 1) | 0,
        initialManoSeat: (s + pairIdx + manoSalt) % 4, config,
        interceptProb: Number((0.15 + rng.nextFloat() * 0.2).toFixed(4)),
        teamA: teamAFn(pairIdx), teamB: teamBFn(pairIdx),
      });
    }
  }
  return tasks;
}

export function buildSignalCazaSweepTasks(profiles, pairsPerPoint, seed = SIGNAL_SWEEP_MASTER_SEED) {
  const rng = createDeterministicRng(seed);
  const { pure, mixed } = buildMatchupCatalogs(profiles);
  const matchups = [...pure, ...mixed.slice(0, pure.length)];
  const baseDeals = Array.from({ length: pairsPerPoint }, (_, p) => ({
    pairIndex: p, baseCfg: ALL_128_ROOM_CONFIGS[(p * 17) % 128], matchup: matchups[p % matchups.length],
    matchSeed: drawPartitionedMatchSeed(rng, seed), signalSeed: (rng.nextUint32() | 1) | 0, initialManoSeat: p % 4,
  }));
  const tasks = [];
  for (const pt of SIGNAL_CAZA_SWEEP_POINTS) {
    for (const d of baseDeals) {
      const config = Object.freeze({ ...d.baseCfg, signalsMode: pt.signalsMode });
      tasks.push({
        scenarioId: `sweep-${pt.pointKey}-${String(d.pairIndex + 1).padStart(5, "0")}`,
        stratumKey: pt.pointKey, sweepPointKey: pt.pointKey, ruleKey: formatRuleConfigKey(config),
        tableKind: d.matchup.tableKind, matchSeed: d.matchSeed, signalSeed: d.signalSeed,
        initialManoSeat: d.initialManoSeat, config, interceptProb: pt.interceptProb,
        teamA: [...d.matchup.teamA], teamB: [...d.matchup.teamB],
      });
    }
  }
  return tasks;
}
