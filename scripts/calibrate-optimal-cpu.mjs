#!/usr/bin/env node
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath, pathToFileURL } from "node:url";

// Resolve internal `.js` specifiers inside `packages/mus-engine/src` to `.ts` directly in Node 22+
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith(".js") && context.parentURL?.includes("mus-engine")) {
      const tsUrl = new URL(`${specifier.slice(0, -3)}.ts`, context.parentURL);
      if (fs.existsSync(fileURLToPath(tsUrl))) {
        return { url: tsUrl.href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const engineUrl = pathToFileURL(path.join(rootDir, "packages/mus-engine/src/index.ts")).href;
const {
  CALIBRATED_OPTIMAL_PARAMS,
  DEFAULT_ROOM_RULES,
  applyGameAction,
  chooseBotActionForMatchState,
  createMatch,
  createMusDeck,
  evaluateHandCompositeEv,
  getTeamOfSeat,
  selectBotDiscards,
  shuffleCards,
  toPlayerHand,
} = await import(engineUrl);

const isQuick = process.argv.includes("--quick");
const SEEDS_PER_SCENARIO = isQuick ? 25 : 120;
const MIN_WIN_RATE = 0.58;

const RIVALS = ["ESTANDAR", "PRUDENTE", "FAROLERO"];
const SCENARIOS = [
  { label: "8_REYES · 40 tantos", deckMode: "8_REYES", targetScore: 40 },
  { label: "8_REYES · 30 tantos", deckMode: "8_REYES", targetScore: 30 },
  { label: "4_REYES · 40 tantos", deckMode: "4_REYES", targetScore: 40 },
  { label: "4_REYES · 30 tantos", deckMode: "4_REYES", targetScore: 30 },
];

function playSingleVaca(seed, initialManoSeat, config, teamAProfile, teamBProfile, params) {
  let state = createMatch({
    rngSeed: seed,
    initialManoSeat,
    config: {
      ...DEFAULT_ROOM_RULES,
      deckMode: config.deckMode,
      targetScore: config.targetScore,
      gamesPerVaca: 3,
      enableMusCorridoFirstHand: true,
    },
  });

  const started = applyGameAction(state, { type: "START_MATCH" });
  if (!started.ok) throw new Error(started.message);
  state = started.state;

  let handsCount = 1;
  let steps = 0;

  while (state.phase !== "MATCH_FINISHED") {
    steps++;
    if (steps > 6000) {
      throw new Error(`Simulation deadlock at seed=${seed}, phase=${state.phase}`);
    }
    const prevHandNumber = state.hand?.handNumber ?? 0;
    const prevGameNumber = state.gameNumber;
    const activeSeat = state.hand?.activeSeat ?? 0;
    const team = getTeamOfSeat(activeSeat);
    const profile = team === "TEAM_A" ? teamAProfile : teamBProfile;
    const action = chooseBotActionForMatchState(state, profile, params);
    if (!action) throw new Error(`Null bot action in phase ${state.phase}`);

    const res = applyGameAction(state, action);
    if (!res.ok) {
      throw new Error(`Illegal bot action (${profile}): ${res.errorCode} - ${res.message}`);
    }
    state = res.state;
    if (
      state.hand &&
      (state.hand.handNumber !== prevHandNumber || state.gameNumber !== prevGameNumber) &&
      state.phase === "SPEAK_MUS"
    ) {
      handsCount++;
    }
  }

  return {
    winnerTeam: state.matchWinnerTeam,
    gamesWonA: state.gamesWon.TEAM_A,
    gamesWonB: state.gamesWon.TEAM_B,
    handsCount,
  };
}

function evaluateDiscardImprovement(sampleHandsCount) {
  const deck = createMusDeck();
  let optimaImprovedCount = 0;
  let totalOptimaGain = 0;
  let totalNaiveGain = 0;

  for (let i = 1; i <= sampleHandsCount; i++) {
    const cfg = {
      ...DEFAULT_ROOM_RULES,
      deckMode: i % 3 === 0 ? "4_REYES" : "8_REYES",
    };
    const { shuffled, nextSeed } = shuffleCards(deck, i * 104729);
    const hand = toPlayerHand(shuffled.slice(0, 4));
    const rest = shuffled.slice(4);
    const drawRes = shuffleCards(rest, nextSeed);

    const beforeEv = evaluateHandCompositeEv(hand, cfg, 1);
    const optDiscards = new Set(selectBotDiscards(hand, cfg, "OPTIMA"));
    const naiveDiscards = new Set(selectBotDiscards(hand, cfg, "ESTANDAR"));

    const keptOpt = hand.filter((c) => !optDiscards.has(c.id));
    const afterOpt = toPlayerHand([...keptOpt, ...drawRes.shuffled.slice(0, 4 - keptOpt.length)]);
    const optEv = evaluateHandCompositeEv(afterOpt, cfg, 1);

    const keptNaive = hand.filter((c) => !naiveDiscards.has(c.id));
    const afterNaive = toPlayerHand([...keptNaive, ...drawRes.shuffled.slice(0, 4 - keptNaive.length)]);
    const naiveEv = evaluateHandCompositeEv(afterNaive, cfg, 1);

    if (optEv > beforeEv) optimaImprovedCount++;
    totalOptimaGain += optEv - beforeEv;
    totalNaiveGain += naiveEv - beforeEv;
  }

  return {
    improveRate: optimaImprovedCount / sampleHandsCount,
    avgOptimaGain: totalOptimaGain / sampleHandsCount,
    avgNaiveGain: totalNaiveGain / sampleHandsCount,
  };
}

function runCandidateTournament() {
  const candidates = [
    { name: "CALIBRATED_OPTIMAL_PARAMS", params: CALIBRATED_OPTIMAL_PARAMS },
    {
      name: "TIGHT_PASSIVE_VARIANT",
      params: { ...CALIBRATED_OPTIMAL_PARAMS, valueBetEdge: 0.68, callSafetyMargin: 0.11, semiBluffFreq: 0.04 },
    },
    {
      name: "LOOSE_AGGRO_VARIANT",
      params: { ...CALIBRATED_OPTIMAL_PARAMS, valueBetEdge: 0.48, callSafetyMargin: -0.02, semiBluffFreq: 0.30 },
    },
  ];

  const seeds = isQuick ? 8 : 45;
  const summary = [];

  for (const cand of candidates) {
    let wins = 0;
    let total = 0;
    for (const rival of RIVALS) {
      for (let s = 1; s <= seeds; s++) {
        const seed = s * 65537 + 17;
        const mano = s % 4;
        const cfg = { deckMode: s % 3 === 0 ? "4_REYES" : "8_REYES", targetScore: 40 };
        const mA = playSingleVaca(seed, mano, cfg, "OPTIMA", rival, cand.params);
        const mB = playSingleVaca(seed, mano, cfg, rival, "OPTIMA", cand.params);
        if (mA.winnerTeam === "TEAM_A") wins++;
        if (mB.winnerTeam === "TEAM_B") wins++;
        total += 2;
      }
    }
    summary.push({ name: cand.name, winRate: wins / total, vacas: total });
  }
  return summary;
}

const t0 = performance.now();
const discardStats = evaluateDiscardImprovement(isQuick ? 1200 : 5000);
const candidateResults = runCandidateTournament();

let grandTotalVacas = 0;
let grandTotalHands = 0;
let grandOptimaWins = 0;
const winsByRival = { ESTANDAR: { w: 0, n: 0 }, PRUDENTE: { w: 0, n: 0 }, FAROLERO: { w: 0, n: 0 } };
const winsByDeck = { "8_REYES": { w: 0, n: 0 }, "4_REYES": { w: 0, n: 0 } };
const tableRows = [];

for (const scenario of SCENARIOS) {
  for (const rival of RIVALS) {
    let optWins = 0;
    let vacas = 0;
    let hands = 0;
    let gamesOpt = 0;
    let gamesRiv = 0;

    for (let s = 1; s <= SEEDS_PER_SCENARIO; s++) {
      const seed = s * 31337 + scenario.targetScore * 97;
      const mano = s % 4;

      const matchA = playSingleVaca(seed, mano, scenario, "OPTIMA", rival, CALIBRATED_OPTIMAL_PARAMS);
      const matchB = playSingleVaca(seed, mano, scenario, rival, "OPTIMA", CALIBRATED_OPTIMAL_PARAMS);

      if (matchA.winnerTeam === "TEAM_A") optWins++;
      if (matchB.winnerTeam === "TEAM_B") optWins++;

      gamesOpt += matchA.gamesWonA + matchB.gamesWonB;
      gamesRiv += matchA.gamesWonB + matchB.gamesWonA;
      vacas += 2;
      hands += matchA.handsCount + matchB.handsCount;
    }

    grandTotalVacas += vacas;
    grandTotalHands += hands;
    grandOptimaWins += optWins;
    winsByRival[rival].w += optWins;
    winsByRival[rival].n += vacas;
    winsByDeck[scenario.deckMode].w += optWins;
    winsByDeck[scenario.deckMode].n += vacas;

    tableRows.push({
      Escenario: scenario.label,
      Rival: rival,
      VacasEspejo: vacas,
      Manos: hands,
      Juegos: `${gamesOpt}-${gamesRiv}`,
      WinRateVaca: `${((optWins / vacas) * 100).toFixed(1)}%`,
      rawWinRate: optWins / vacas,
    });
  }
}

const elapsedSec = ((performance.now() - t0) / 1000).toFixed(2);

console.log(`\n=== CALIBRACION EMPIRICA CPU OPTIMA (${isQuick ? "MODO QUICK" : "MODO COMPLETO"}) ===`);
console.log(`Tiempo: ${elapsedSec}s | Vacas espejo jugadas: ${grandTotalVacas} | Manos jugadas: ${grandTotalHands}`);
console.log(
  `Descarte OPTIMA -> Tasa de mejora: ${(discardStats.improveRate * 100).toFixed(1)}% | ` +
  `Delta EV medio OPTIMA: +${discardStats.avgOptimaGain.toFixed(2)} piedras vs ESTANDAR: +${discardStats.avgNaiveGain.toFixed(2)} piedras\n`
);

console.log("--- Comparativa de Vectores Candidatos ---");
for (const c of candidateResults) {
  console.log(`  ${c.name.padEnd(28)} -> ${(c.winRate * 100).toFixed(1)}% (${c.vacas} vacas espejo)`);
}

console.log("\n--- Resultados por Escenario y Perfil Base ---");
console.table(
  tableRows.map(({ rawWinRate: _r, ...rest }) => rest)
);

console.log("--- Resumen Agregado ---");
for (const rival of RIVALS) {
  const r = winsByRival[rival];
  console.log(`  OPTIMA vs ${rival.padEnd(9)}: ${((r.w / r.n) * 100).toFixed(1)}% (${r.w}/${r.n} vacas)`);
}
for (const dm of ["8_REYES", "4_REYES"]) {
  const d = winsByDeck[dm];
  console.log(`  Modalidad ${dm.padEnd(9)}: ${((d.w / d.n) * 100).toFixed(1)}% (${d.w}/${d.n} vacas)`);
}
console.log(`  GLOBAL OPTIMA       : ${((grandOptimaWins / grandTotalVacas) * 100).toFixed(1)}% (${grandOptimaWins}/${grandTotalVacas} vacas)\n`);

let failed = false;
for (const rival of RIVALS) {
  const wr = winsByRival[rival].w / winsByRival[rival].n;
  if (wr < MIN_WIN_RATE) {
    console.error(`FAIL: OPTIMA win-rate vs ${rival} is ${(wr * 100).toFixed(1)}% (< ${(MIN_WIN_RATE * 100).toFixed(0)}%)`);
    failed = true;
  }
}
for (const row of tableRows) {
  if (row.rawWinRate < MIN_WIN_RATE) {
    console.error(`FAIL: Scenario [${row.Escenario} vs ${row.Rival}] win-rate is ${row.WinRateVaca} (< ${(MIN_WIN_RATE * 100).toFixed(0)}%)`);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}
