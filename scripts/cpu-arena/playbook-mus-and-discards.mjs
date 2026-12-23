import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT_DIR, loadMusEngine } from "./ts-loader-hook.mjs";

const HAND_MODEL_URL = pathToFileURL(path.join(ROOT_DIR, "packages", "mus-engine", "src", "bots", "optimal-hand-model.ts")).href;
const SUITS = ["oros", "copas", "espadas", "bastos"];
const SIGNALS = [null, "TREINTA_Y_UNA", "DUPLES", "TRES_REYES", "TRES_ASES", "MEDIAS", "TREINTA_PUNTO", "DOS_REYES", "DOS_ASES", "CIEGO"];
const r4 = (x) => Math.round(x * 10000) / 10000;
const makeCard = (suit, fv) => ({ id: `${suit}_${fv}`, suit, faceValue: fv });

export function buildHandFromRanks(ranks, deckMode, exactRebonita = false) {
  if (exactRebonita) return [makeCard("bastos", 7), makeCard("espadas", 7), makeCard("copas", 7), makeCard("oros", 10)];
  const sorted = [...ranks].sort((a, b) => b - a);
  if (sorted[0] === 10 && sorted[1] === 7 && sorted[2] === 7 && sorted[3] === 7) {
    return [makeCard("bastos", 10), makeCard("oros", 7), makeCard("espadas", 7), makeCard("copas", 7)];
  }
  const used = new Map();
  return sorted.map((rk) => {
    const idx = used.get(rk) ?? 0;
    used.set(rk, idx + 1);
    if (deckMode === "8_REYES" && rk === 12 && idx >= 4) return makeCard(SUITS[idx - 4], 3);
    if (deckMode === "8_REYES" && rk === 1 && idx >= 4) return makeCard(SUITS[idx - 4], 2);
    return makeCard(SUITS[idx % 4], rk);
  });
}

function expandCatalog(hm, eng, config) {
  const dm = config.deckMode;
  return hm.getHandUniverse(config).map((h) => {
    const ranks = []; let rawWays = 1;
    for (const [rk, cnt] of h.counts) { rawWays *= hm.combSmall(hm.baseDeckCount(rk, dm), cnt); for (let i = 0; i < cnt; i++) ranks.push(rk); }
    const isReb = (h.juegoKey & 1) === 1, ways = rawWays * h.wayScale, hand = buildHandFromRanks(ranks, dm, isReb);
    const code = isReb ? `${ranks.join("-")} [La Rebonita]` : h.wayScale < 1 ? `${ranks.join("-")} [31 normal]` : ranks.join("-");
    return { h, ranks, hand, ways, code, castizo: eng.detectCastizoHandLabel(hand, config) };
  });
}

function exactPostDrawEv(hm, eng, hand, discardedIds, config, precBucket, mode = "NORMAL") {
  const dm = config.deckMode, discSet = new Set(discardedIds), handRanks = hand.map((c) => eng.getEffectiveRank(c, dm));
  const kept = hand.filter((c) => !discSet.has(c.id)).map((c) => eng.getEffectiveRank(c, dm)), needed = 4 - kept.length;
  if (needed === 0) return eng.evaluateHandCompositeEv(hand, config, precBucket, mode);
  const ranks = dm === "8_REYES" ? hm.DISTINCT_RANKS_8 : hm.DISTINCT_RANKS_4;
  const unseen = ranks.map((r) => hm.baseDeckCount(r, dm) - handRanks.filter((x) => x === r).length), scratch = [...kept];
  let acc = 0;
  const dfs = (idx, rem, ways) => {
    if (rem === 0) { acc += ways * hm.evaluateRankTupleEv(scratch[0], scratch[1], scratch[2], scratch[3], config, precBucket, mode); return; }
    if (idx >= ranks.length) return;
    for (let t = 0, maxT = Math.min(rem, unseen[idx]); t <= maxT; t++) {
      for (let k = 0; k < t; k++) scratch.push(ranks[idx]);
      dfs(idx + 1, rem - t, ways * hm.combSmall(unseen[idx], t)); scratch.length -= t;
    }
  };
  dfs(0, needed, 1);
  return acc / hm.combSmall(36, needed);
}

function evalBlock1MusAtlas(hm, eng, baseRules) {
  const m0 = { 0: null, 1: null, 2: null, 3: null };
  const contexts = [
    ["mano", 0, false, 0, m0], ["compaMano_beforeMano", 2, false, 0, m0],
    ["compaMano_afterManoMus", 2, false, 0, { ...m0, 0: "MUS" }],
    ["rivalDcha_afterManoTeamMus", 1, false, 0, { ...m0, 0: "MUS", 2: "MUS" }],
    ["postre_allThreeMus", 3, false, 0, { ...m0, 0: "MUS", 1: "MUS", 2: "MUS" }],
    ["corrido_r0", 0, true, 0, m0], ["corrido_r1", 0, true, 1, m0], ["corrido_r2", 0, true, 2, m0], ["corrido_r3", 0, true, 3, m0],
  ];
  const byMode = {};
  for (const deckMode of ["8_REYES", "4_REYES"]) {
    const cfg40 = { ...baseRules, deckMode, targetScore: 40 }, cfg30 = { ...baseRules, deckMode, targetScore: 30 };
    const catalog = expandCatalog(hm, eng, cfg40);
    const rates40 = Object.fromEntries(contexts.map(([k]) => [k, 0])), rates30 = Object.fromEntries(contexts.map(([k]) => [k, 0]));
    const hingeMP = [], hingeCor = [], hinge30 = [], falsePostre = [], missedMano = [], trapHands = [];
    let musNegroDeals = 0;
    for (const { hand, ways, code, castizo, h } of catalog) {
      if (eng.isMusNegroHand(hand, cfg40)) musNegroDeals += ways;
      const d40 = {}, d30 = {};
      for (const [key, seat, corrido, round, mus] of contexts) {
        const mkV = (cfg) => ({ config: cfg, phase: "SPEAK_MUS", scores: { TEAM_A: 0, TEAM_B: 0 }, seat, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0, musCorridoActive: corrido, musResponses: mus, discardRoundCount: round });
        d40[key] = eng.shouldExtremeCpuCutMus(mkV(cfg40), eng.CALIBRATED_EXTREME_PARAMS, 0.5);
        d30[key] = eng.shouldExtremeCpuCutMus(mkV(cfg30), eng.CALIBRATED_EXTREME_PARAMS, 0.5);
        if (d40[key]) rates40[key] += ways / 91390;
        if (d30[key]) rates30[key] += ways / 91390;
      }
      const evM = eng.evaluateHandCompositeEv(hand, cfg40, 0, "NORMAL"), evP = eng.evaluateHandCompositeEv(hand, cfg40, 3, "NORMAL");
      const discM = eng.selectExtremeCpuDiscards({ config: cfg40, phase: "DISCARD", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: 0, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0 });
      const drawM = exactPostDrawEv(hm, eng, hand, discM, cfg40, 0, "NORMAL");
      const row = { code, castizo, ways, dealPct: r4((ways / 91390) * 100), evMano: r4(evM), postDrawEvMano: r4(drawM), upgradeGainMano: r4(Math.max(0, drawM - evM)), evPostre: r4(evP) };
      if (d40.mano && !d40.postre_allThreeMus) hingeMP.push({ ...row, compaBefore: d40.compaMano_beforeMano, compaAfterMus: d40.compaMano_afterManoMus, rivalDcha: d40.rivalDcha_afterManoTeamMus });
      if (!d40.corrido_r0 && (d40.corrido_r2 || d40.corrido_r3)) hingeCor.push({ ...row, r2: d40.corrido_r2, r3: d40.corrido_r3 });
      if (d30.mano && !d40.mano) hinge30.push(row);
      const estCut = eng.shouldBotCutMus(hand, cfg40, "ESTANDAR", 0.5), farCut = eng.shouldBotCutMus(hand, cfg40, "FAROLERO", 0.5);
      const optM = eng.shouldOptimalCpuCutMus({ config: cfg40, phase: "SPEAK_MUS", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: 0, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0 }, undefined, 0.5);
      if (!d40.postre_allThreeMus && (estCut || farCut)) falsePostre.push({ ...row, estandarCuts: estCut, faroleroCuts: farCut });
      const pts = eng.evaluateHandPoints(hand, cfg40), pares = eng.evaluatePares(hand, deckMode);
      if (d40.mano && pts.sum !== 31 && pares.category !== "DUPLES" && (!estCut || !optM)) missedMano.push({ ...row, estandarCutsAtMidpoint: estCut, optimaCutsInMano: optM });
      const tv = { config: cfg40, phase: "SPEAK_MUS", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: 3, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0, musResponses: { 0: "MUS", 1: "MUS", 2: "MUS", 3: null }, discardRoundCount: 0 };
      if (eng.shouldExtremeCpuCutMus(tv, eng.CALIBRATED_EXTREME_PARAMS, 0.5) && !eng.shouldExtremeCpuCutMus(tv, eng.CALIBRATED_EXTREME_PARAMS, 0.01)) trapHands.push({ ...row, hasJuego: h.hasJuego, paresCat: pares.category });
    }
    const byW = (a, b) => b.ways - a.ways, sumPct = (arr) => r4((arr.reduce((s, x) => s + x.ways, 0) / 91390) * 100);
    byMode[deckMode] = {
      canonicalCount: catalog.length, cutRates40: Object.fromEntries(Object.entries(rates40).map(([k, v]) => [k, r4(v)])), cutRates30: Object.fromEntries(Object.entries(rates30).map(([k, v]) => [k, r4(v)])),
      musNegroPureIncidence: { deals: musNegroDeals, pct: r4((musNegroDeals / 91390) * 100) },
      slowPlayTrapRule: { triggerProb: eng.CALIBRATED_EXTREME_PARAMS.musNegroTrapProb, eligibleTrapDealsPct: sumPct(trapHands), topTrapCandidates: trapHands.sort(byW).slice(0, 10) },
      hingeHands: { cutManoMusPostreCount: hingeMP.length, cutManoMusPostreDealsPct: sumPct(hingeMP), topManoVsPostre: hingeMP.sort(byW).slice(0, 14), topCorridoLateDecay: hingeCor.sort(byW).slice(0, 10), topTempo30vs40: hinge30.sort(byW).slice(0, 10) },
      amateurErrors: { falsePostreCutsDealsPct: sumPct(falsePostre), topFalsePostreCuts: falsePostre.sort(byW).slice(0, 14), topMissedManoCuts: missedMano.sort(byW).slice(0, 14) },
    };
  }
  return byMode;
}

function evalBlock2DiscardsAndDepletion(hm, eng, baseRules) {
  const distributions = {};
  for (const deckMode of ["8_REYES", "4_REYES"]) {
    const cfg = { ...baseRules, deckMode, targetScore: 40 }, catalog = expandCatalog(hm, eng, cfg), scen = {};
    for (const [label, seat, scores] of [["mano_normal", 0, { TEAM_A: 0, TEAM_B: 0 }], ["postre_normal", 3, { TEAM_A: 0, TEAM_B: 0 }], ["mano_stopper", 0, { TEAM_A: 20, TEAM_B: 38 }], ["mano_closeFast", 0, { TEAM_A: 38, TEAM_B: 20 }]]) {
      const extH = [0, 0, 0, 0, 0], estH = [0, 0, 0, 0, 0], musH = [0, 0, 0, 0, 0];
      let musW = 0, perete0W = 0;
      for (const { hand, ways } of catalog) {
        const v = { config: cfg, phase: "DISCARD", scores, seat, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0 };
        const extD = eng.selectExtremeCpuDiscards(v), estD = eng.selectBotDiscards(hand, cfg, "ESTANDAR");
        extH[extD.length] += ways; estH[estD.length] += ways;
        const cuts = eng.shouldExtremeCpuCutMus({ ...v, phase: "SPEAK_MUS", musResponses: seat === 3 ? { 0: "MUS", 1: "MUS", 2: "MUS", 3: null } : undefined }, eng.CALIBRATED_EXTREME_PARAMS, 0.5);
        if (!cuts) { musH[extD.length] += ways; musW += ways; }
        if (!eng.isPereteCards(hand) && cuts) perete0W += ways;
      }
      scen[label] = { extremaAllDealsPct: extH.map((w) => r4((w / 91390) * 100)), estandarAllDealsPct: estH.map((w) => r4((w / 91390) * 100)), extremaWhenGivingMusPct: musH.map((w) => r4(musW > 0 ? (w / musW) * 100 : 0)), pereteForcedMusKeepZeroPct: r4((perete0W / 91390) * 100) };
    }
    distributions[deckMode] = scen;
  }
  const specs = [["Cerdo + Par 5s + 4", [12, 5, 5, 4], ["8_REYES", "4_REYES"]], ["Cerdo + Par 7s + 4", [12, 7, 7, 4], ["8_REYES", "4_REYES"]], ["Cerdo + Par Sotas + 5", [12, 10, 10, 5], ["8_REYES", "4_REYES"]], ["2 Cerdos + Pito + 6", [12, 12, 6, 1], ["8_REYES", "4_REYES"]], ["Cerdo + Pito + 7 + 4", [12, 7, 4, 1], ["8_REYES", "4_REYES"]], ["Cerdo + Caballo + Pito + 5", [12, 11, 5, 1], ["8_REYES", "4_REYES"]], ["Par 6s + 7 + 4", [7, 6, 6, 4], ["8_REYES", "4_REYES"]], ["Par 4s + 7 + 5", [7, 5, 4, 4], ["8_REYES", "4_REYES"]], ["Caballo + 7 + 6 + 4", [11, 7, 6, 4], ["4_REYES", "8_REYES"]], ["7 + 6 + 5 + Dos", [7, 6, 5, 2], ["4_REYES"]], ["Sota + 7 + 5 + Dos", [10, 7, 5, 2], ["4_REYES"]], ["El Perete (7-6-5-4)", [7, 6, 5, 4], ["8_REYES", "4_REYES"]]];
  const counterintuitiveHands = [];
  for (const [name, ranks, modes] of specs) {
    for (const deckMode of modes) {
      const cfg = { ...baseRules, deckMode, targetScore: 40 }, hand = buildHandFromRanks(ranks, deckMode);
      const extM = eng.selectExtremeCpuDiscards({ config: cfg, phase: "DISCARD", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: 0, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0 });
      const extS = eng.selectExtremeCpuDiscards({ config: cfg, phase: "DISCARD", scores: { TEAM_A: 20, TEAM_B: 38 }, seat: 0, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0 });
      const est = eng.selectBotDiscards(hand, cfg, "ESTANDAR"), toR = (ids) => ids.map((id) => eng.getEffectiveRank(hand.find((c) => c.id === id), deckMode));
      counterintuitiveHands.push({ name, deckMode, handRanks: ranks, extremaDiscardMano: toR(extM), extremaEvMano: r4(exactPostDrawEv(hm, eng, hand, extM, cfg, 0)), estandarDiscard: toR(est), estandarEvMano: r4(exactPostDrawEv(hm, eng, hand, est, cfg, 0)), extremaDiscardStopper: toR(extS) });
    }
  }
  for (const [nm, fv] of [["3 de Rebonita + Cerdo", 12], ["3 de Rebonita + 5", 5]]) {
    const hnd = [makeCard("bastos", 7), makeCard("espadas", 7), makeCard("copas", 7), makeCard("oros", fv)];
    counterintuitiveHands.push({ name: nm, deckMode: "8_REYES", extremaDiscardNormal: eng.selectExtremeCpuDiscards({ config: baseRules, phase: "DISCARD", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: 0, myHand: hnd, currentBetting: null, decisionSeed: 1, manoSeat: 0 }), extremaDiscardStopper: eng.selectExtremeCpuDiscards({ config: baseRules, phase: "DISCARD", scores: { TEAM_A: 20, TEAM_B: 38 }, seat: 0, myHand: hnd, currentBetting: null, decisionSeed: 1, manoSeat: 0 }) });
  }
  const depletion = {}, baseDeck = eng.createMusDeck();
  const mkPile = () => ({ samples: 0, cards: 0, cerdos: 0, pitos: 0, figs: 0, mids: 0, recycledCount: 0 });
  const accPile = (st, cards, dm, rec = false) => {
    if (!cards.length) return;
    st.samples++; st.cards += cards.length; if (rec) st.recycledCount++;
    for (const c of cards) { const r = eng.getEffectiveRank(c, dm); if (r === 12) st.cerdos++; else if (r === 1) st.pitos++; else if (r >= 10) st.figs++; else if (r >= 4 && r <= 7) st.mids++; }
  };
  for (const deckMode of ["8_REYES", "4_REYES"]) {
    const cfg = { ...baseRules, deckMode, targetScore: 40 }, N = 20000;
    const drawSt = [0, 1, 2, 3].map(mkPile), discSt = [0, 1, 2, 3].map(mkPile);
    const cutSt = [0, 1, 2].map(() => ({ cutDeals: 0, seatHands: 0, h31: 0, juego: 0, duples: 0, medias: 0, cerdos3: 0, any31: 0 }));
    let seed = deckMode === "8_REYES" ? 0x2468ace1 : 0x13579bdf;
    for (let d = 0; d < N; d++) {
      const sh = eng.shuffleCards(baseDeck, seed); seed = sh.nextSeed;
      const hands = [0, 1, 2, 3].map((s) => eng.toPlayerHand(sh.shuffled.slice(s * 4, s * 4 + 4)));
      let drawPile = sh.shuffled.slice(16), prevDisc = [], round = 0, everRecycled = false;
      while (round <= 3) {
        accPile(drawSt[round], drawPile, deckMode, everRecycled); accPile(discSt[round], prevDisc, deckMode, everRecycled);
        const musResp = { 0: null, 1: null, 2: null, 3: null }; let cut = false;
        for (const s of [0, 2, 1, 3]) {
          const st = eng.nextRandomStep(seed); seed = st.nextSeed;
          if (eng.shouldExtremeCpuCutMus({ config: cfg, phase: "SPEAK_MUS", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: s, myHand: hands[s], currentBetting: null, decisionSeed: seed, manoSeat: 0, musResponses: musResp, discardRoundCount: round }, eng.CALIBRATED_EXTREME_PARAMS, st.unitFloat)) { cut = true; break; }
          musResp[s] = "MUS";
        }
        if (cut || round === 3) {
          const cs = cutSt[Math.min(2, round)]; cs.cutDeals++; let a31 = false;
          for (let s = 0; s < 4; s++) {
            cs.seatHands++; const pts = eng.evaluateHandPoints(hands[s], cfg), par = eng.evaluatePares(hands[s], deckMode);
            if (pts.sum === 31) { cs.h31++; a31 = true; } if (pts.hasJuego) cs.juego++;
            if (par.category === "DUPLES") cs.duples++; else if (par.category === "MEDIAS") cs.medias++;
            if (hands[s].filter((c) => eng.getEffectiveRank(c, deckMode) === 12).length >= 3) cs.cerdos3++;
          }
          if (a31) cs.any31++; break;
        }
        const rDisc = [];
        for (const s of [0, 1, 2, 3]) {
          const ids = new Set(eng.selectExtremeCpuDiscards({ config: cfg, phase: "DISCARD", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: s, myHand: hands[s], currentBetting: null, decisionSeed: seed, manoSeat: 0, discardRoundCount: round }));
          for (const c of hands[s]) if (ids.has(c.id)) rDisc.push(c);
          const dr = eng.drawCardsWithRecycle(drawPile, prevDisc, ids.size, seed);
          everRecycled ||= dr.recycled; drawPile = dr.nextDrawPile; prevDisc = dr.nextPreviousDiscards; seed = dr.nextSeed;
          hands[s] = eng.toPlayerHand([...hands[s].filter((c) => !ids.has(c.id)), ...dr.drawn]);
        }
        prevDisc = [...prevDisc, ...rDisc]; round++;
      }
    }
    const fmtP = (p, idx) => ({ round: idx, samples: p.samples, avgSize: r4(p.cards / Math.max(1, p.samples)), recycledSharePct: r4((p.recycledCount / Math.max(1, p.samples)) * 100), cerdosPct: r4((p.cerdos / Math.max(1, p.cards)) * 100), pitosPct: r4((p.pitos / Math.max(1, p.cards)) * 100), figures10_11Pct: r4((p.figs / Math.max(1, p.cards)) * 100), middle4_7Pct: r4((p.mids / Math.max(1, p.cards)) * 100) });
    depletion[deckMode] = {
      simulatedDeals: N, drawPileByRound: drawSt.map(fmtP), previousDiscardsByRound: discSt.map(fmtP),
      cutHandsByRound: cutSt.map((c, i) => ({ roundBucket: i === 2 ? "2+" : String(i), cutDeals: c.cutDeals, shareOfAllDealsPct: r4((c.cutDeals / N) * 100), tableHasAtLeastOne31Pct: r4((c.any31 / Math.max(1, c.cutDeals)) * 100), perSeat31Pct: r4((c.h31 / Math.max(1, c.seatHands)) * 100), perSeatJuegoPct: r4((c.juego / Math.max(1, c.seatHands)) * 100), perSeatDuplesPct: r4((c.duples / Math.max(1, c.seatHands)) * 100), perSeatMediasPct: r4((c.medias / Math.max(1, c.seatHands)) * 100), perSeat3PlusCerdosPct: r4((c.cerdos3 / Math.max(1, c.seatHands)) * 100) })),
    };
  }
  return { distributions, counterintuitiveHands, depletion };
}

function evalBlock3APartnerSynergy(hm, eng, baseRules) {
  const arch = [["Mus Negro", [11, 7, 6, 4]], ["1R+basura", [12, 7, 6, 4]], ["1P+basura", [7, 6, 4, 1]], ["R+P+7+4", [12, 7, 4, 1]], ["2R secos", [12, 12, 7, 4]], ["2P secos", [7, 5, 1, 1]], ["Par Sotas", [10, 10, 6, 4]], ["30 Punto", [12, 10, 6, 4]], ["Juego 33", [12, 10, 7, 4]], ["Juego 31", [12, 11, 10, 1]], ["3 Cerdos", [12, 12, 12, 5]], ["Besugo", [12, 1, 1, 1]]];
  const mAll = { 0: "MUS", 1: "MUS", 2: "MUS", 3: null };
  const cutMatrix = arch.map(([label, ranks]) => {
    const hand = buildHandFromRanks(ranks, "8_REYES"), normalPostre = {}, stopperOpp38Postre = {};
    for (const sig of SIGNALS) {
      const k = sig ?? "NONE";
      normalPostre[k] = eng.shouldExtremeCpuCutMus({ config: baseRules, phase: "SPEAK_MUS", scores: { TEAM_A: 10, TEAM_B: 10 }, seat: 3, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0, musResponses: mAll, partnerSignal: sig }, eng.CALIBRATED_EXTREME_PARAMS, 0.5);
      stopperOpp38Postre[k] = eng.shouldExtremeCpuCutMus({ config: baseRules, phase: "SPEAK_MUS", scores: { TEAM_A: 20, TEAM_B: 38 }, seat: 3, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0, musResponses: mAll, partnerSignal: sig }, eng.CALIBRATED_EXTREME_PARAMS, 0.5);
    }
    return { label, ranks, normalPostre, stopperOpp38Postre };
  });
  const discardFlips = {};
  for (const deckMode of ["8_REYES", "4_REYES"]) {
    const cfg = { ...baseRules, deckMode, targetScore: 40 }, catalog = expandCatalog(hm, eng, cfg), bySyn = {};
    for (const [synKey, sig] of [["PARTNER_GRANDE", "TRES_REYES"], ["PARTNER_CHICA", "TRES_ASES"], ["PARTNER_PARES", "DUPLES"], ["PARTNER_JUEGO", "TREINTA_Y_UNA"]]) {
      let flipW = 0; const ex = [];
      for (const { hand, ways, code } of catalog) {
        const toD = (s) => eng.selectExtremeCpuDiscards({ config: cfg, phase: "DISCARD", scores: { TEAM_A: 0, TEAM_B: 0 }, seat: 3, myHand: hand, currentBetting: null, decisionSeed: 1, manoSeat: 0, partnerSignal: s }).map((id) => eng.getEffectiveRank(hand.find((c) => c.id === id), deckMode)).sort((a, b) => b - a);
        const b = toD(null), y = toD(sig);
        if (b.join(",") !== y.join(",")) { flipW += ways; ex.push({ code, ways, dealPct: r4((ways / 91390) * 100), discardAlone: b, discardWithSignal: y }); }
      }
      bySyn[synKey] = { signalTested: sig, canonicalFlipCount: ex.length, flipDealsPct: r4((flipW / 91390) * 100), topExamples: ex.sort((a, b) => b.ways - a.ways).slice(0, 10) };
    }
    discardFlips[deckMode] = bySyn;
  }
  return { cutMatrix, discardFlips };
}

export async function extractMusAndDiscardStats() {
  const eng = await loadMusEngine(), hm = await import(HAND_MODEL_URL), baseRules = { ...eng.DEFAULT_ROOM_RULES, signalsMode: "DIGITAL_TACTIL" };
  return { block1_musAtlas: evalBlock1MusAtlas(hm, eng, baseRules), block2_surgicalDiscardsAndDepletion: evalBlock2DiscardsAndDepletion(hm, eng, baseRules), block3A_partnerSignalMusAndDiscard: evalBlock3APartnerSynergy(hm, eng, baseRules) };
}
