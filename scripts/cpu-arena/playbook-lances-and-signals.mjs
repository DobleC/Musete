import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT_DIR, loadMusEngine } from "./ts-loader-hook.mjs";
import { buildHandFromRanks } from "./playbook-mus-and-discards.mjs";

const HAND_MODEL_URL = pathToFileURL(path.join(ROOT_DIR, "packages", "mus-engine", "src", "bots", "optimal-hand-model.ts")).href;
const r4 = (x) => Math.round(x * 10000) / 10000;
const fmtAct = (a) => a.type === "LANCE_ENVIDO" ? `ENVIDO_${a.amount}` : a.type === "LANCE_REENVIDO" ? `REENVIDO_${a.amount}` : a.type.replace("LANCE_", "");

function mkLV(cfg, seat, hand, lance, status, offer = null, prevBet = 0, partnerFolded = false, extra = {}) {
  const oppTeam = seat === 0 || seat === 2 ? "TEAM_B" : "TEAM_A";
  return {
    config: cfg, phase: `LANCE_${lance}`, scores: extra.scores ?? { TEAM_A: 10, TEAM_B: 10 }, seat, myHand: hand, decisionSeed: 1, manoSeat: 0,
    currentBetting: {
      lance, eligibleSeats: extra.eligibleSeats ?? [0, 1, 2, 3], activeSeat: seat, status,
      attackingTeam: status === "NO_BET" ? null : oppTeam, defendingResponses: partnerFolded ? { [(seat + 2) % 4]: "NO_QUIERO" } : {},
      previousCommittedBet: prevBet, currentOffer: offer, committedBet: prevBet || 1, dejadaWinnerTeam: null, dejadaPointsAwarded: 0,
    },
    ...extra,
  };
}

function evalBlock4Lances(hm, eng, baseRules) {
  const benchSpecs = {
    GRANDE: [[[12, 12, 12, 12], "Barco"], [[12, 12, 12, 11], "3R+Cab"], [[12, 12, 12, 1], "Solomillo"], [[12, 12, 11, 10], "2R+Cab+Sota"], [[12, 12, 7, 4], "2R+7+4"], [[12, 11, 11, 10], "R+2Cab+Sota"], [[12, 11, 7, 4], "R+Cab+7+4"], [[12, 7, 6, 4], "R+7+6+4"], [[11, 11, 10, 7], "2Cab+Sota+7"]],
    CHICA: [[[1, 1, 1, 1], "4 Pitos"], [[12, 1, 1, 1], "Besugo"], [[5, 1, 1, 1], "3P+5"], [[4, 4, 1, 1], "2P+2Cuatros"], [[12, 7, 1, 1], "2P+R+7"], [[5, 4, 4, 1], "P+4-4-5"], [[12, 6, 4, 1], "P+4-6-R"], [[12, 11, 7, 1], "P+7-Cab-R"]],
    PARES: [[[12, 12, 12, 12], "4 Reyes"], [[12, 12, 11, 11], "Duples Cast."], [[12, 12, 1, 1], "Duples Gall."], [[10, 10, 5, 5], "Duples Sota-5"], [[12, 12, 12, 5], "Medias Reyes"], [[10, 10, 10, 4], "Medias Sotas"], [[6, 6, 6, 1], "Medias 6s"], [[12, 12, 7, 4], "Par Reyes"], [[11, 11, 7, 4], "Par Caballos"], [[10, 10, 7, 4], "Par Sotas"], [[6, 6, 7, 4], "Par 6s"]],
    JUEGO: [[[10, 7, 7, 7, true], "La Rebonita"], [[12, 12, 12, 1], "31 Solomillo"], [[12, 11, 10, 1], "31 La Ley"], [[12, 12, 7, 1], "32 con Reyes"], [[11, 10, 7, 4], "32 limpia"], [[12, 12, 12, 12], "40 Barco"], [[12, 11, 10, 7], "37 Madrid"], [[12, 10, 7, 6], "35 Juego"], [[12, 10, 7, 4], "33 Juego"]],
    PUNTO: [[[12, 10, 6, 4], "30 Punto"], [[12, 10, 5, 4], "29 Punto"], [[12, 11, 7, 1], "28 Punto"], [[12, 11, 6, 1], "27 Punto"], [[12, 11, 5, 1], "26 Punto"], [[12, 11, 4, 1], "25 Punto"], [[12, 7, 6, 1], "24 Punto"]],
  };
  const prm = eng.CALIBRATED_EXTREME_PARAMS, tables = {}, trapHands = {}, puntoMaster = {};
  for (const deckMode of ["8_REYES", "4_REYES"]) {
    const cfg = { ...baseRules, deckMode, targetScore: 40 }, extraC = deckMode === "4_REYES" ? [[[4, 3, 2, 1], "Pito+Dos+3+4"], [[6, 5, 4, 2], "Dos al 6"]] : [];
    tables[deckMode] = {};
    for (const lance of ["GRANDE", "CHICA", "PARES", "JUEGO", "PUNTO"]) {
      const specs = lance === "CHICA" ? [...benchSpecs.CHICA, ...extraC] : benchSpecs[lance];
      tables[deckMode][lance] = specs.map(([rkSpec, label]) => {
        const hand = buildHandFromRanks(rkSpec.slice(0, 4), deckMode, rkSpec[4] === true), byPos = {};
        for (const [posKey, seat] of [["mano", 0], ["intermedio", 1], ["postre", 3]]) {
          const v0 = mkLV(cfg, seat, hand, lance, "NO_BET"), v2F = mkLV(cfg, seat, hand, lance, "AWAITING_DEFENSE", 2, 0, false);
          const v2L = mkLV(cfg, seat, hand, lance, "AWAITING_DEFENSE", 2, 0, true), v5L = mkLV(cfg, seat, hand, lance, "AWAITING_DEFENSE", 5, 0, true);
          const vR2 = mkLV(cfg, seat, hand, lance, "AWAITING_DEFENSE", 2, 2, true), vOL = mkLV(cfg, seat, hand, lance, "AWAITING_ORDAGO_DEFENSE", "ORDAGO", 0, true);
          const sk2 = prm.baseRivalBetSkew * (lance === "JUEGO" ? 0.58 : 1);
          byPos[posKey] = {
            eqNoBet: r4(eng.computeExtremeLanceEquity(v0, lance, prm, 0).soloEquity),
            eqVsEnv2: r4(eng.computeExtremeLanceEquity(v2F, lance, prm, sk2).soloEquity),
            eqVsEnv5: r4(eng.computeExtremeLanceEquity(v5L, lance, prm, prm.baseRivalBetSkew * 1.45).soloEquity),
            eqVsOrdago: r4(eng.computeExtremeLanceEquity(vOL, lance, prm, prm.baseRivalBetSkew * 2.15).soloEquity),
            openAct: fmtAct(eng.chooseExtremeCpuBettingAction(v0, prm, 0.5)), defEnv2First: fmtAct(eng.chooseExtremeCpuBettingAction(v2F, prm, 0.5)),
            defEnv2Last: fmtAct(eng.chooseExtremeCpuBettingAction(v2L, prm, 0.5)), defEnv5Last: fmtAct(eng.chooseExtremeCpuBettingAction(v5L, prm, 0.5)),
            defReenv2on2Last: fmtAct(eng.chooseExtremeCpuBettingAction(vR2, prm, 0.5)), defOrdagoLast: fmtAct(eng.chooseExtremeCpuBettingAction(vOL, prm, 0.5)),
          };
        }
        return { label, ranks: rkSpec.slice(0, 4), byPos };
      });
    }
    const traps = [];
    for (const h of hm.getHandUniverse(cfg)) {
      if ((h.juegoKey & 1) === 1) continue;
      const ranks = []; for (const [rk, cnt] of h.counts) for (let i = 0; i < cnt; i++) ranks.push(rk);
      const hand = buildHandFromRanks(ranks, deckMode);
      for (const lance of ["GRANDE", "CHICA", "PARES", "JUEGO", "PUNTO"]) {
        if ((lance === "PARES" && !h.hasPares) || (lance === "JUEGO" && !h.hasJuego) || (lance === "PUNTO" && h.hasJuego)) continue;
        const eqUncond = eng.computeExtremeLanceEquity(mkLV(cfg, 0, hand, lance, "NO_BET"), lance, prm, 0).soloEquity;
        if (eqUncond < 0.48) continue;
        const v2L = mkLV(cfg, 3, hand, lance, "AWAITING_DEFENSE", 2, 0, true), v5L = mkLV(cfg, 3, hand, lance, "AWAITING_DEFENSE", 5, 0, true);
        const a2 = fmtAct(eng.chooseExtremeCpuBettingAction(v2L, prm, 0.5)), a5 = fmtAct(eng.chooseExtremeCpuBettingAction(v5L, prm, 0.5));
        if (a2 === "NO_QUIERO" || a5 === "NO_QUIERO") {
          const eq2 = eng.computeExtremeLanceEquity(v2L, lance, prm, prm.baseRivalBetSkew * (lance === "JUEGO" ? 0.58 : 1)).soloEquity;
          const eq5 = eng.computeExtremeLanceEquity(v5L, lance, prm, prm.baseRivalBetSkew * 1.45).soloEquity;
          traps.push({ lance, code: ranks.join("-"), eqUncondMano: r4(eqUncond), eqPostreVsEnv2: r4(eq2), actPostreVsEnv2Last: a2, eqPostreVsEnv5: r4(eq5), actPostreVsEnv5Last: a5 });
        }
      }
    }
    trapHands[deckMode] = traps.sort((a, b) => (b.actPostreVsEnv2Last === "NO_QUIERO") - (a.actPostreVsEnv2Last === "NO_QUIERO") || b.eqUncondMano - a.eqUncondMano).slice(0, 20);
    puntoMaster[deckMode] = benchSpecs.PUNTO.map(([rks, label]) => {
      const hand = buildHandFromRanks(rks, deckMode), out = { label, ranks: rks };
      for (const [pKey, rPar] of [["rivalsNoPares", false], ["rivalsBothPares", true]]) {
        const dM = { 0: false, 1: rPar, 2: false, 3: rPar }, dP = { 0: rPar, 1: false, 2: rPar, 3: false };
        const vM = mkLV(cfg, 0, hand, "PUNTO", "NO_BET", null, 0, false, { paresDeclarations: dM }), vP = mkLV(cfg, 3, hand, "PUNTO", "NO_BET", null, 0, false, { paresDeclarations: dP });
        out[pKey] = {
          eqManoOpen: r4(eng.computeExtremeLanceEquity(vM, "PUNTO", prm, 0).soloEquity), actManoOpen: fmtAct(eng.chooseExtremeCpuBettingAction(vM, prm, 0.5)),
          eqPostreAfterChecks: r4(eng.computeExtremeLanceEquity(vP, "PUNTO", prm, 0).soloEquity), actPostreAfterChecks: fmtAct(eng.chooseExtremeCpuBettingAction(vP, prm, 0.5)),
          actFirstDefEnv2: fmtAct(eng.chooseExtremeCpuBettingAction(mkLV(cfg, 0, hand, "PUNTO", "AWAITING_DEFENSE", 2, 0, false, { paresDeclarations: dM }), prm, 0.5)),
          actLastDefEnv2: fmtAct(eng.chooseExtremeCpuBettingAction(mkLV(cfg, 3, hand, "PUNTO", "AWAITING_DEFENSE", 2, 0, true, { paresDeclarations: dP }), prm, 0.5)),
        };
      }
      return out;
    });
  }
  const bFreq = (fr, sw) => r4(prm.bluffRateBase * Math.max(0.05, 1 + prm.adaptFoldExploitGain * sw * (fr - 0.74) * 4.5));
  return {
    tables, reglaDelMenosUnoTrapHands: trapHands, puntoMaster,
    bluffWindows: {
      prohibitions: ["0% pure bluffs in Mano/Intermedio (!allRivalsChecked || partnerAfterMe)", "0% pure bluffs when oppRem <= 3 or ownSignalIntercepted or rivalSignal matches lance", "0% pure bluffs below minBluffFloor (0.24 std, 0.35 Punto, 0.14 vs >80% folder)"],
      byRivalArchetype: { neutralPrior: { foldRate: 0.74, bluffFreq: bFreq(0.74, 0), minFloorStd: 0.24 }, piedreroPrudente: { foldRate: 0.88, bluffFreq: bFreq(0.88, 0.55), minFloorStd: 0.14 }, bravuconFarolero: { foldRate: 0.52, bluffFreq: bFreq(0.52, 0.55), minFloorStd: 0.24 } },
    },
  };
}

function evalBlock5RemovalAndAdaptation(hm, eng, baseRules) {
  const prm = eng.CALIBRATED_EXTREME_PARAMS, removal = {};
  for (const deckMode of ["8_REYES", "4_REYES"]) {
    const cfg = { ...baseRules, deckMode, targetScore: 40 }, univ = hm.getHandUniverse(cfg);
    const slice = (pred) => {
      let tot = 0, jg = 0, j31 = 0, j32 = 0, j40 = 0, pt28 = 0, pt30 = 0, k2 = 0, k3 = 0, p2 = 0, p3 = 0;
      for (const h of univ) {
        if (!pred(h)) continue;
        let w = h.wayScale; for (const [rk, cnt] of h.counts) w *= hm.combSmall(hm.baseDeckCount(rk, deckMode), cnt);
        tot += w;
        if (h.hasJuego) { jg += w; if ((h.juegoKey >> 1) === 8) j31 += w; if ((h.juegoKey >> 1) === 7) j32 += w; if ((h.juegoKey >> 1) === 6) j40 += w; }
        else { if (h.puntoKey >= 28) pt28 += w; if (h.puntoKey === 30) pt30 += w; }
        if (h.kings >= 2) k2 += w; if (h.kings >= 3) k3 += w; if (h.pitos >= 2) p2 += w; if (h.pitos >= 3) p3 += w;
      }
      const d = Math.max(1, tot);
      return { deals: r4(tot), shareOfAllDealsPct: r4((tot / 91390) * 100), pJuegoPct: r4((jg / d) * 100), p31Pct: r4((j31 / d) * 100), p32Pct: r4((j32 / d) * 100), p40Pct: r4((j40 / d) * 100), pPunto28PlusPct: r4((pt28 / d) * 100), pPunto30Pct: r4((pt30 / d) * 100), p2PlusCerdosPct: r4((k2 / d) * 100), p3PlusCerdosPct: r4((k3 / d) * 100), p2PlusPitosPct: r4((p2 / d) * 100), p3PlusPitosPct: r4((p3 / d) * 100) };
    };
    const cHand = buildHandFromRanks([6, 4, 1, 1], deckMode);
    const mkG = (res, bet) => mkLV(cfg, 0, cHand, "CHICA", "NO_BET", null, 0, false, { completedLances: { GRANDE: { lance: "GRANDE", resolution: res, committedBet: bet, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 } } });
    const ranksList = deckMode === "8_REYES" ? hm.DISTINCT_RANKS_8 : hm.DISTINCT_RANKS_4, sumB = { 31: 0, 32: 0, 40: 0, 37: 0, 36: 0, 35: 0, 34: 0, 33: 0 };
    let tot1J = 0;
    for (const h of univ) {
      if ((h.juegoKey & 1) === 1) continue;
      const rks = []; let ways = 1;
      for (const [rk, cnt] of h.counts) { ways *= hm.combSmall(hm.baseDeckCount(rk, deckMode), cnt); for (let i = 0; i < cnt; i++) rks.push(rk); }
      const hand = buildHandFromRanks(rks, deckMode);
      if (eng.shouldExtremeCpuCutMus({ config: cfg, phase: "SPEAK_MUS", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: 0, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0 }, prm, 0.5)) continue;
      const disc = eng.selectExtremeCpuDiscards({ config: cfg, phase: "DISCARD", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: 0, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0 });
      if (disc.length !== 1) continue;
      const kept = hand.filter((c) => c.id !== disc[0]).map((c) => eng.getEffectiveRank(c, deckMode));
      for (const dr of ranksList) {
        const av = hm.baseDeckCount(dr, deckMode) - rks.filter((x) => x === dr).length;
        if (av <= 0) continue;
        const sum = [...kept, dr].reduce((s, x) => s + (x >= 10 ? 10 : x), 0);
        if (sum >= 31) { const w = ways * (av / 36); tot1J += w; sumB[sum] = (sumB[sum] ?? 0) + w; }
      }
    }
    removal[deckMode] = {
      paresConditioning: { unconditional: slice(() => true), givenParesNo: slice((h) => !h.hasPares), givenParesSi: slice((h) => h.hasPares) },
      grandeToChicaShift: { handTested: "6-4-1-1", eqAfterGrandePass: r4(eng.computeExtremeLanceEquity(mkG("PASS", 1), "CHICA", prm, 0).soloEquity), eqNeutral: r4(eng.computeExtremeLanceEquity(mkLV(cfg, 0, cHand, "CHICA", "NO_BET"), "CHICA", prm, 0).soloEquity), eqAfterGrandeBet2Plus: r4(eng.computeExtremeLanceEquity(mkG("QUIERO", 2), "CHICA", prm, 0).soloEquity) },
      oneCardDiscardThenJuegoSiPosteriorPct: Object.fromEntries(Object.entries(sumB).map(([k, v]) => [k, r4((v / Math.max(1, tot1J)) * 100)])),
    };
  }
  const arch = [["NEUTRAL_PRIOR", {}, {}], ["RIVAL_BRAVUCON_FAROLERO", { musOpportunities: 5, musCuts: 3, noBetOpportunities: 9, betOpens: 7, defensesFaced: 6, foldsToBet: 2, showdownBetsObserved: 5, showdownLightBetsObserved: 4 }, {}], ["RIVAL_PIEDRERO_PRUDENTE", { musOpportunities: 5, musCuts: 1, noBetOpportunities: 10, betOpens: 1, defensesFaced: 7, foldsToBet: 7, showdownBetsObserved: 3, showdownLightBetsObserved: 0 }, {}], ["RIVAL_CLUB_SOLIDO", { musOpportunities: 5, musCuts: 2, noBetOpportunities: 9, betOpens: 3, defensesFaced: 6, foldsToBet: 4, showdownBetsObserved: 3, showdownLightBetsObserved: 0 }, {}], ["COMPA_GATILLO_FACIL", {}, { musOpportunities: 8, musCuts: 7, showdownBetsObserved: 5, showdownLightBetsObserved: 4 }], ["COMPA_PIEDRERO", {}, { musOpportunities: 8, musCuts: 0 }]];
  const cfg8 = { ...baseRules, deckMode: "8_REYES", targetScore: 40 }, valH = buildHandFromRanks([12, 12, 12, 5], "8_REYES"), medH = buildHandFromRanks([12, 12, 11, 7], "8_REYES");
  const geBe = eng.computeGameEquityCallThreshold({ myScore: 10, oppScore: 10, targetScore: 40, dejadaLoss: 1, totalBet: 2, myExtraBonus: 0, oppExtraBonus: 0 }), ordBe = eng.computeOrdagoWinThreshold(10, 10, 40, 1);
  const adaptationMatrix = arch.map(([name, rSt, pSt]) => {
    const b = eng.createInitialTableMemory(0), mem = { ...b, seats: { ...b.seats, 1: { ...b.seats[1], ...rSt }, 2: { ...b.seats[2], ...pSt }, 3: { ...b.seats[3], ...rSt } } };
    const rP = eng.getPosteriorSeatProfile(mem, 1), pP = eng.getPosteriorSeatProfile(mem, 2);
    const tPen = rP.sampleWeight * (prm.adaptTightRespectGain * Math.max(0, 0.24 - rP.aggrRate) * 0.55 - prm.adaptBluffCatchGain * Math.max(0, rP.bluffRate - 0.16) * 0.70);
    const oAdj = rP.sampleWeight * (prm.adaptTightRespectGain * Math.max(0, 0.24 - rP.aggrRate) * 0.35 - prm.adaptBluffCatchGain * Math.max(0, rP.bluffRate - 0.16) * 0.60);
    const cAdj = pP.sampleWeight > 0 ? (pP.cutRate > 0.42 ? prm.partnerCompensationGain * pP.sampleWeight * (pP.cutRate - 0.42) * 2 : pP.cutRate < 0.18 ? -prm.partnerCompensationGain * pP.sampleWeight * (0.18 - pP.cutRate) * 2.2 : 0) : 0;
    return {
      archetype: name, rivalPosterior: Object.fromEntries(Object.entries(rP).map(([k, v]) => [k, r4(v)])), partnerPosterior: Object.fromEntries(Object.entries(pP).map(([k, v]) => [k, r4(v)])),
      minCallGrandeLastDef: r4(Math.min(0.95, Math.max(0.05, geBe + prm.callMarginBase + tPen))), ordagoCallThreshold: r4(Math.min(0.97, Math.max(0.18, Math.max(ordBe, prm.ordagoCallWinProb) + oAdj))),
      effectiveBluffFreq: r4(prm.bluffRateBase * Math.max(0.05, 1 + prm.adaptFoldExploitGain * rP.sampleWeight * (rP.foldRate - 0.74) * 4.5)),
      valueOpenActionWith3Reyes: fmtAct(eng.chooseExtremeCpuBettingAction(mkLV(cfg8, 0, valH, "GRANDE", "NO_BET", null, 0, false, { tableMemory: mem }), prm, 0.4)),
      defend2ReyesCabVsEnv2: fmtAct(eng.chooseExtremeCpuBettingAction(mkLV(cfg8, 3, medH, "GRANDE", "AWAITING_DEFENSE", 2, 0, true, { tableMemory: mem }), prm, 0.5)),
      effectiveManoCutThreshold8R: r4(prm.cutMano8R + cAdj),
      trustsPartner31AutoCut: eng.shouldExtremeCpuCutMus({ config: cfg8, phase: "SPEAK_MUS", scores: { TEAM_A: 10, TEAM_B: 10 }, seat: 0, myHand: buildHandFromRanks([11, 7, 6, 4], "8_REYES"), currentBetting: null, decisionSeed: 1, manoSeat: 0, partnerSignal: "TREINTA_Y_UNA", tableMemory: mem }, prm, 0.5),
    };
  });
  return { removal, adaptationMatrix };
}

function evalBlock3BAnd6SignalsAndCaza(eng, baseRules) {
  const prm = eng.CALIBRATED_EXTREME_PARAMS, cfg = { ...baseRules, deckMode: "8_REYES", targetScore: 40, signalsMode: "DIGITAL_TACTIL" };
  const sigHands = [["TREINTA_Y_UNA", [12, 11, 10, 1]], ["DUPLES", [12, 12, 1, 1]], ["TRES_REYES", [12, 12, 12, 5]], ["TRES_ASES", [5, 1, 1, 1]], ["MEDIAS", [7, 7, 7, 4]], ["TREINTA_PUNTO", [12, 10, 6, 4]], ["DOS_REYES", [12, 12, 7, 4]], ["DOS_ASES", [7, 5, 1, 1]], ["CIEGO", [11, 7, 6, 4]]];
  const cazaGrid = [[0, 37], [5, 37], [9, 37], [13, 37], [19, 37]];
  const emissionMatrix = sigHands.map(([code, rks]) => {
    const hand = buildHandFromRanks(rks, "8_REYES"), byContext = {};
    for (const [posKey, seat, scores] of [["mano_0_0", 0, { TEAM_A: 0, TEAM_B: 0 }], ["compa_0_0", 2, { TEAM_A: 0, TEAM_B: 0 }], ["postre_0_0", 3, { TEAM_A: 0, TEAM_B: 0 }], ["mano_paraSalirse_36_35", 0, { TEAM_A: 36, TEAM_B: 35 }]]) {
      byContext[posKey] = cazaGrid.map(([inter, emit]) => {
        const mem = { ...eng.createInitialTableMemory(seat), ownTeamSignalsEmitted: emit, ownTeamSignalsIntercepted: inter };
        const res = eng.chooseBotSignalForView({ config: cfg, phase: "SPEAK_MUS", scores, seat, myHand: hand, currentBetting: null, decisionSeed: 7, manoSeat: 0, musResponses: { 0: null, 1: null, 2: null, 3: null }, tableMemory: mem }, "EXTREMA", prm);
        return { posteriorCazaRisk: r4((inter + 3 * 0.36) / (emit + 3)), emitted: res !== null };
      });
    }
    return { signal: code, ranks: rks, byContext };
  });
  let decCnt = 0; const bHand = buildHandFromRanks([12, 7, 6, 4], "8_REYES");
  for (let sd = 1; sd <= 500; sd++) if (eng.chooseBotSignalForView({ config: cfg, phase: "SPEAK_MUS", scores: { TEAM_A: 14, TEAM_B: 32 }, seat: 2, myHand: bHand, currentBetting: null, decisionSeed: sd, manoSeat: 0, tableMemory: { ...eng.createInitialTableMemory(2), ownSignalInterceptedInRound: true } }, "EXTREMA", prm)) decCnt++;
  const h31 = buildHandFromRanks([12, 11, 10, 1], "8_REYES"), h32 = buildHandFromRanks([12, 12, 7, 1], "8_REYES"), h2R = buildHandFromRanks([12, 12, 11, 7], "8_REYES");
  const cazaExploitation = sigHands.map(([sig]) => {
    const vGC = mkLV(cfg, 0, h2R, "GRANDE", "AWAITING_DEFENSE", 2, 0, true, { interceptedRivalSignal: sig, interceptedRivalSeat: 1 });
    return {
      interceptedSignal: sig,
      musCutManoWith31: eng.shouldExtremeCpuCutMus({ config: cfg, phase: "SPEAK_MUS", scores: { TEAM_A: 10, TEAM_B: 10 }, seat: 0, myHand: h31, currentBetting: null, decisionSeed: 1, manoSeat: 0, interceptedRivalSignal: sig, interceptedRivalSeat: 1 }, prm, 0.5),
      musCutPostreWith32: eng.shouldExtremeCpuCutMus({ config: cfg, phase: "SPEAK_MUS", scores: { TEAM_A: 10, TEAM_B: 10 }, seat: 3, myHand: h32, currentBetting: null, decisionSeed: 1, manoSeat: 0, musResponses: { 0: "MUS", 1: "MUS", 2: "MUS", 3: null }, interceptedRivalSignal: sig, interceptedRivalSeat: 0 }, prm, 0.5),
      musCutManoWith2Reyes: eng.shouldExtremeCpuCutMus({ config: cfg, phase: "SPEAK_MUS", scores: { TEAM_A: 10, TEAM_B: 10 }, seat: 0, myHand: h2R, currentBetting: null, decisionSeed: 1, manoSeat: 0, interceptedRivalSignal: sig, interceptedRivalSeat: 1 }, prm, 0.5),
      grandeEq2ReyesBase: r4(eng.computeExtremeLanceEquity(mkLV(cfg, 0, h2R, "GRANDE", "AWAITING_DEFENSE", 2, 0, true), "GRANDE", prm, prm.baseRivalBetSkew).soloEquity),
      grandeEq2ReyesCaza: r4(eng.computeExtremeLanceEquity(vGC, "GRANDE", prm, prm.baseRivalBetSkew).soloEquity),
      grandeAct2ReyesVsEnv2: fmtAct(eng.chooseExtremeCpuBettingAction(vGC, prm, 0.5)),
      spilloverEqVsOtherRival: r4(eng.computeExtremeLanceEquity(mkLV(cfg, 0, h2R, "GRANDE", "NO_BET", null, 0, false, { eligibleSeats: [0, 3], interceptedRivalSignal: sig, interceptedRivalSeat: 1 }), "GRANDE", prm, 0).soloEquity),
    };
  });
  return { emissionMatrix, deceptiveSignalEmpiricalRateAt14_32: r4(decCnt / 500), deceptiveSignalParam: prm.deceptiveSignalFreq, manoSilencePenaltyParam: prm.manoSilencePenalty, cazaExploitation };
}

export async function extractLancesAndSignalsStats() {
  const eng = await loadMusEngine(), hm = await import(HAND_MODEL_URL), baseRules = { ...eng.DEFAULT_ROOM_RULES, signalsMode: "DIGITAL_TACTIL" };
  return { block4_lancePlaybook: evalBlock4Lances(hm, eng, baseRules), block5_cardRemovalAndAdaptation: evalBlock5RemovalAndAdaptation(hm, eng, baseRules), block3B_and_6_signalsAndCaza: evalBlock3BAnd6SignalsAndCaza(eng, baseRules) };
}
