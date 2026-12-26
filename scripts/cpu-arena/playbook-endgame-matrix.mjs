import fs from "node:fs";
import path from "node:path";
import { ARTIFACTS_ARENA_DIR, loadMusEngine } from "./ts-loader-hook.mjs";
import { buildHandFromRanks } from "./playbook-mus-and-discards.mjs";

const r4 = (x) => Math.round(x * 10000) / 10000;
const fmtAct = (a) => a.type === "LANCE_ENVIDO" ? `ENVIDO_${a.amount}` : a.type === "LANCE_REENVIDO" ? `REENVIDO_${a.amount}` : a.type.replace("LANCE_", "");

function evalWinProbAndMarginalStones(eng) {
  const cp40 = [0, 10, 15, 20, 25, 30, 32, 34, 35, 36, 37, 38, 39];
  const cp30 = [0, 5, 10, 15, 20, 22, 24, 25, 26, 27, 28, 29];
  const buildGrid = (pts, target) => ({
    checkpoints: pts,
    rows: Object.fromEntries(pts.map((sA) => [sA, Object.fromEntries(pts.map((sB) => [sB, r4(eng.getGameWinProbability(sA, sB, target))]))])),
  });
  const marginalPairs40 = [[0, 0], [15, 15], [25, 25], [30, 30], [34, 34], [35, 35], [36, 36], [37, 37], [38, 38], [39, 39], [38, 20], [20, 38], [39, 35], [35, 39]];
  const marginalPairs30 = [[0, 0], [15, 15], [24, 24], [26, 26], [27, 27], [28, 28], [29, 29], [28, 15], [15, 28]];
  const mapMarginal = (pairs, target) => pairs.map(([sA, sB]) => {
    const base = eng.getGameWinProbability(sA, sB, target);
    const plus1Us = eng.getGameWinProbability(sA + 1, sB, target);
    const plus1Opp = eng.getGameWinProbability(sA, sB + 1, target);
    return {
      score: `${sA}-${sB}`, target, baseWinProb: r4(base),
      gainOfWinningDejadaPctPts: r4((plus1Us - base) * 100),
      costOfConcedingDejadaPctPts: r4((base - plus1Opp) * 100),
      swingBetweenStealAndFoldPctPts: r4((plus1Us - plus1Opp) * 100),
    };
  });
  return {
    matrix40: buildGrid(cp40, 40),
    matrix30: buildGrid(cp30, 30),
    marginalStoneValue40: mapMarginal(marginalPairs40, 40),
    marginalStoneValue30: mapMarginal(marginalPairs30, 30),
  };
}

function evalAsymmetricCallThresholds(eng) {
  const prm = eng.CALIBRATED_EXTREME_PARAMS;
  const specs = [
    [0, 0, 40], [20, 20, 40], [38, 12, 40], [38, 25, 40], [35, 35, 40], [36, 38, 40],
    [38, 36, 40], [39, 37, 40], [37, 39, 40], [39, 39, 40], [15, 38, 40], [28, 28, 30], [28, 15, 30], [15, 28, 30], [29, 29, 30],
  ];
  return specs.map(([myScore, oppScore, target]) => {
    const myRem = target - myScore, oppRem = target - oppScore;
    const ordBe1 = eng.computeOrdagoWinThreshold(myScore, oppScore, target, 1);
    const ordBe2 = eng.computeOrdagoWinThreshold(myScore, oppScore, target, 2);
    const despDisc = Math.max(0, 0.36 - ordBe1) * 0.72;
    const rivalShove = myRem <= 4 && oppRem >= 10 ? 0.10 : 0;
    const effOrdLast = oppScore + 1 >= target ? 0.01 : Math.min(0.97, Math.max(0.18, Math.max(ordBe1, prm.ordagoCallWinProb - despDisc - rivalShove)));
    const env2GrandeBe = eng.computeGameEquityCallThreshold({ myScore, oppScore, targetScore: target, dejadaLoss: 1, totalBet: 2, myExtraBonus: 0, oppExtraBonus: 0 });
    const env2Juego31Be = eng.computeGameEquityCallThreshold({ myScore, oppScore, targetScore: target, dejadaLoss: 1, totalBet: 2, myExtraBonus: 3, oppExtraBonus: 2 });
    const env5GrandeBe = eng.computeGameEquityCallThreshold({ myScore, oppScore, targetScore: target, dejadaLoss: 1, totalBet: 5, myExtraBonus: 0, oppExtraBonus: 0 });
    const reenv2on2Be = eng.computeGameEquityCallThreshold({ myScore, oppScore, targetScore: target, dejadaLoss: 2, totalBet: 4, myExtraBonus: 0, oppExtraBonus: 0 });
    return {
      score: `${myScore}-${oppScore}`, target,
      ordagoBreakEvenDejada1: r4(ordBe1), ordagoBreakEvenDejada2: r4(ordBe2),
      extremaOrdagoCallThrLastDef: r4(effOrdLast),
      envido2GrandeBreakEven: r4(env2GrandeBe),
      extremaEnvido2MinCallLastDef: r4(oppScore + 1 >= target ? 0.01 : Math.min(0.95, Math.max(0.05, env2GrandeBe + prm.callMarginBase))),
      extremaEnvido2MinCallFirstDef: r4(Math.min(0.95, Math.max(0.05, env2GrandeBe + prm.callMarginBase + prm.firstDefenderDeferMargin))),
      envido2Juego31BreakEven: r4(env2Juego31Be),
      envido5GrandeBreakEven: r4(env5GrandeBe),
      reenvido2on2BreakEven: r4(reenv2on2Be),
    };
  });
}

function evalParaSalirsePuzzles(eng, baseRules) {
  const prm = eng.CALIBRATED_EXTREME_PARAMS;
  const cfg8 = { ...baseRules, deckMode: "8_REYES", targetScore: 40 };
  const mkBet = (lance, seat, status, offer, prev, partnerFolded, eligible = [0, 1, 2, 3]) => ({
    lance, eligibleSeats: eligible, activeSeat: seat, status,
    attackingTeam: status === "NO_BET" ? null : (seat === 0 || seat === 2 ? "TEAM_B" : "TEAM_A"),
    defendingResponses: partnerFolded ? { [(seat + 2) % 4]: "NO_QUIERO" } : {},
    previousCommittedBet: prev, currentOffer: offer, committedBet: prev || 1, dejadaWinnerTeam: null, dejadaPointsAwarded: 0,
  });
  const puzzles = [
    { id: "P01_forbiddenFold_36_39_env2_lastDef", title: "Prohibido No Quiero con rival en 39 (último defensor)", scores: { TEAM_A: 36, TEAM_B: 39 }, seat: 0, ranks: [12, 7, 5, 4], betting: mkBet("GRANDE", 0, "AWAITING_DEFENSE", 2, 0, true) },
    { id: "P02_forbiddenFold_35_38_reenvido_lastDef", title: "Prohibido No Quiero con rival en 38 tras Envido 2 + Reenvido", scores: { TEAM_A: 35, TEAM_B: 38 }, seat: 0, ranks: [12, 7, 5, 1], betting: mkBet("CHICA", 0, "AWAITING_DEFENSE", 2, 2, true) },
    { id: "P03_forbiddenFold_34_39_ordago_lastDef", title: "Defensa obligatoria de Órdago con rival en 39 y mano viva", scores: { TEAM_A: 34, TEAM_B: 39 }, seat: 0, ranks: [12, 12, 6, 4], betting: mkBet("GRANDE", 0, "AWAITING_ORDAGO_DEFENSE", "ORDAGO", 0, true) },
    { id: "P04_firstDefenderDefer_36_39_env2", title: "Primer defensor débil pasa responsabilidad al compañero en 36-39", scores: { TEAM_A: 36, TEAM_B: 39 }, seat: 0, ranks: [12, 7, 5, 4], betting: mkBet("GRANDE", 0, "AWAITING_DEFENSE", 2, 0, false) },
    { id: "P05_stopperOrdago_33_38_grandeMano", title: "Órdago tapón preventivo en Grande con rival a 2 piedras (33-38)", scores: { TEAM_A: 33, TEAM_B: 38 }, seat: 0, ranks: [12, 12, 12, 6], betting: mkBet("GRANDE", 0, "NO_BET", null, 0, false) },
    {
      id: "P06_horizonOrdago_30_38_rivalUncontestedPares", title: "Órdago desesperado en Juego con 32 limpia cuando el rival ya se sale por Pares en mesa",
      scores: { TEAM_A: 30, TEAM_B: 38 }, seat: 0, ranks: [11, 10, 7, 4], betting: mkBet("JUEGO", 0, "NO_BET", null, 0, false, [0, 1]),
      paresDeclarations: { 0: false, 1: true, 2: false, 3: true },
      completedLances: { PARES: { lance: "PARES", resolution: "UNCONTESTED", committedBet: 0, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 } },
    },
    {
      id: "P07_piaraStrategicFold_39_36_juegoVsOrdago", title: "No Quiero con Piara (4 Cerdos) en Juego en 39-36 al tener Grande en Paso ya ganada",
      scores: { TEAM_A: 39, TEAM_B: 36 }, seat: 0, ranks: [12, 12, 12, 12], betting: mkBet("JUEGO", 0, "AWAITING_ORDAGO_DEFENSE", "ORDAGO", 0, true),
      completedLances: { GRANDE: { lance: "GRANDE", resolution: "PASS", committedBet: 1, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 } },
    },
    {
      id: "P08_duplesManoFold_38_34_juegoVsEnv2", title: "No Quiero en Juego en 38-34 con Duples Castellanos de Mano y Pares en Paso",
      scores: { TEAM_A: 38, TEAM_B: 34 }, seat: 0, ranks: [12, 12, 11, 11], betting: mkBet("JUEGO", 0, "AWAITING_DEFENSE", 2, 0, true),
      paresDeclarations: { 0: true, 1: true, 2: false, 3: false },
      completedLances: { PARES: { lance: "PARES", resolution: "PASS", committedBet: 1, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 } },
    },
    { id: "P09_runawayLeaderFold31Postre_38_12_vsOrdago", title: "No Quiero con 31 de Postre en 38-12 ante Órdago rival desesperado", scores: { TEAM_A: 12, TEAM_B: 38 }, seat: 3, ranks: [12, 11, 10, 1], betting: mkBet("JUEGO", 3, "AWAITING_ORDAGO_DEFENSE", "ORDAGO", 0, true) },
    { id: "P10_exactExitSizing_37_34_envido3", title: "Dimensionado exacto Envido 3 para salirse en 37-34 sin sobreexponer", scores: { TEAM_A: 37, TEAM_B: 34 }, seat: 0, ranks: [12, 12, 12, 1], betting: mkBet("GRANDE", 0, "NO_BET", null, 0, false) },
  ];

  return puzzles.map((pz) => {
    const hand = buildHandFromRanks(pz.ranks, "8_REYES");
    const view = {
      config: cfg8, phase: `LANCE_${pz.betting.lance}`, scores: pz.scores, seat: pz.seat, myHand: hand,
      currentBetting: pz.betting, decisionSeed: 1, manoSeat: 0,
      paresDeclarations: pz.paresDeclarations ?? null, completedLances: pz.completedLances ?? {},
    };
    const horizon = eng.computeEndgameHorizon(view, pz.betting.lance);
    const skew = pz.betting.status === "AWAITING_ORDAGO_DEFENSE" ? prm.baseRivalBetSkew * 2.15 : pz.betting.status === "AWAITING_DEFENSE" ? prm.baseRivalBetSkew * (pz.betting.lance === "JUEGO" && pz.betting.previousCommittedBet < 2 ? 0.58 : pz.betting.previousCommittedBet >= 2 ? 1.45 : 1) : 0;
    const eq = eng.computeExtremeLanceEquity(view, pz.betting.lance, prm, skew);
    const act = eng.chooseExtremeCpuBettingAction(view, prm, 0.5);
    return {
      id: pz.id, title: pz.title, scores: pz.scores, seat: pz.seat, lance: pz.betting.lance,
      status: pz.betting.status, handRanks: pz.ranks, posteriorEquity: r4(eq.equity),
      horizon: {
        myRemaining: horizon.myRemaining, oppRemaining: horizon.oppRemaining,
        myExpectedPriorStones: r4(horizon.myExpectedPriorStones), oppDangerPriorStones: r4(horizon.oppDangerPriorStones),
        oppThreatensEarlyExit: r4(horizon.oppThreatensEarlyExit), myGuaranteedPriorExit: horizon.myGuaranteedPriorExit,
        dejadaLosesGameToRival: horizon.dejadaLosesGameToRival,
      },
      chosenAction: fmtAct(act),
    };
  });
}

function mergeEmpiricalArenaArtifacts() {
  const finalReport = JSON.parse(fs.readFileSync(path.join(ARTIFACTS_ARENA_DIR, "final-report.json"), "utf8"));
  const cazaSweep = JSON.parse(fs.readFileSync(path.join(ARTIFACTS_ARENA_DIR, "signal-caza-sweep.json"), "utf8"));
  const ho = finalReport.holdoutEvaluation;
  const tel = ho.telemetry;

  return {
    arenaRunMeta: {
      generatedAt: finalReport.generatedAt,
      totalVacasProcessedInRun: finalReport.totalVacasProcessedInRun,
      totalHandsProcessedInRun: finalReport.totalHandsProcessedInRun,
      holdoutVacas: ho.totalVacas,
      holdoutVacas5Cpu: ho.totalVacas5Cpu ?? ho.totalVacas,
      holdoutHands: ho.totalHands,
      cazaSweepVacas: cazaSweep.totalVacas,
      cazaSweepHands: cazaSweep.totalHands,
    },
    calibratedGenome: finalReport.activeExtremeParams.parameterTable,
    extremaVsV1: ho.extremaVsV1 ?? null,
    extremaHoldoutHeadline: ho.extremaHeadline,
    eloSummaries: {
      global: ho.elo.global.ranking,
      pure2v2: ho.elo.pure2v2.ranking,
      mixed2v2: ho.elo.mixed2v2.ranking,
      reyes8: ho.elo.reyes8.ranking,
      reyes4: ho.elo.reyes4.ranking,
      globalWithV1: ho.eloWithV1?.global?.ranking ?? [],
      reyes8WithV1: ho.eloWithV1?.reyes8?.ranking ?? [],
      reyes4WithV1: ho.eloWithV1?.reyes4?.ranking ?? [],
    },
    mixedPartnerBenchmarks: ho.mixedPartnerBenchmarks,
    extremaRuleSlices: ho.extremaRuleSlices,
    horizonConvergence: ho.horizonConvergence,
    holdoutTelemetry: {
      summary: tel.summary,
      byLance: tel.byLance,
      musByProfile: tel.musByProfile,
      discardsByProfile: tel.discardsByProfile,
      bettingByProfile: tel.bettingByProfile,
      bettingByProfileLance: tel.bettingByProfileLance,
      signalsByProfile: tel.signalsByProfile,
      signalHandImpact: tel.signalHandImpact,
      topExemplars: tel.exemplars.slice(0, 6),
    },
    signalCazaSweepPoints: cazaSweep.points.map((pt) => ({
      pointKey: pt.pointKey,
      signalsMode: pt.signalsMode,
      nominalSeatInterceptProb: pt.nominalSeatInterceptProb,
      theoreticalTeamInterceptProb: r4(pt.theoreticalTeamInterceptProb),
      empiricalTeamInterceptRate: r4(pt.empiricalTeamInterceptRate),
      extremaWinRate: r4(pt.extremaOverall.winRate),
      extremaVsOptimaWinRate: r4(pt.extremaPureVsOptima.winRate),
      extrema8RWinRate: r4(pt.extremaPure8Reyes.winRate),
      extrema4RWinRate: r4(pt.extremaPure4Reyes.winRate),
      eloByProfile: Object.fromEntries(Object.entries(pt.elo5Cpu.eloByProfile).map(([k, v]) => [k, r4(v)])),
      extremaSignalsByPos: pt.signalsByProfile.filter((s) => s.profile === "EXTREMA").map((s) => ({
        position: s.position, emitRate: r4(s.emitRate), interceptRateOnEmitted: r4(s.interceptRateOnEmitted), deceptiveShare: r4(s.deceptiveShare), byCode: s.byCode,
      })),
      signalHandImpact: pt.signalHandImpact.map((imp) => ({
        profile: imp.profile, avgCleanNetStones: r4(imp.avgCleanNetStones), avgInterceptedNetStones: r4(imp.avgInterceptedNetStones), avgSilentNetStones: r4(imp.avgSilentNetStones), cazaStoneSwing: r4(imp.cazaStoneSwing),
      })),
    })),
  };
}

export async function extractEndgameAndArenaStats() {
  const eng = await loadMusEngine();
  const baseRules = { ...eng.DEFAULT_ROOM_RULES, signalsMode: "DIGITAL_TACTIL" };
  return {
    block7_gameWinMatricesAndThresholds: {
      ...evalWinProbAndMarginalStones(eng),
      asymmetricCallThresholds: evalAsymmetricCallThresholds(eng),
    },
    block8_paraSalirseTacticalPuzzles: evalParaSalirsePuzzles(eng, baseRules),
    empiricalArenaBenchmarks: mergeEmpiricalArenaArtifacts(),
  };
}
