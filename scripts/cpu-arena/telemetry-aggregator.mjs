const LANCES = ["GRANDE", "CHICA", "PARES", "JUEGO", "PUNTO"];

export function createTelemetryBucket() {
  return { summary: { totalVacas: 0, totalMirroredPairs: 0, totalGames: 0, totalHands: 0, ordagosLaunched: 0, ordagosAccepted: 0 }, byLance: {}, musByProfile: {}, discardsByProfile: {}, bettingByProfile: {}, bettingByProfileLance: {}, signalsByProfile: {}, signalHandImpact: {}, exemplars: [] };
}

export function createHandTelemetryTracker() {
  return { slowPlaySeats: new Set(), musNegroSeats: new Set(), signalStatus: ["NONE", "NONE", "NONE", "NONE"], bluffs: [], ordagoLance: null };
}

function resolveScoreZone(scores, target) {
  if (target - scores.TEAM_A <= 5 || target - scores.TEAM_B <= 5) return "PARA_SALIRSE";
  const maxS = Math.max(scores.TEAM_A, scores.TEAM_B);
  return maxS < 15 ? "OPENING" : maxS < target - 8 ? "MIDGAME" : "ENDGAME";
}

function resolvePosLabel(seat, manoSeat, corrido) {
  if (corrido) return "CORRIDO";
  const prec = (seat - manoSeat + 4) % 4;
  return prec === 0 ? "MANO" : prec === 3 ? "POSTRE" : "INTERMEDIO";
}

function getOrInit(map, key, factory) {
  let v = map[key];
  if (!v) { v = factory(); map[key] = v; }
  return v;
}

export function recordSignalAttemptTelemetry(bucket, tracker, engine, state, seat, profile, sigAction) {
  const hand = state.hand;
  const pos = resolvePosLabel(seat, hand.manoSeat, hand.musCorridoActive);
  const rec = getOrInit(bucket.signalsByProfile, `${profile}:${pos}`, () => ({
    profile, position: pos, opportunities: 0, emitted: 0, truthful: 0, deceptive: 0, intercepted: 0, byCode: {},
  }));
  rec.opportunities += 1;
  if (tracker.signalStatus[seat] === "NONE") tracker.signalStatus[seat] = "ELIGIBLE_SILENT";
  if (!sigAction) return;
  rec.emitted += 1;
  rec.byCode[sigAction.signal] = (rec.byCode[sigAction.signal] ?? 0) + 1;
  const truth = engine.detectTruthfulHandSignal(hand.hands[seat], state.config);
  if (truth && truth.signal === sigAction.signal) rec.truthful += 1; else rec.deceptive += 1;
  tracker.signalStatus[seat] = "EMITTED_CLEAN";
}

export function recordSignalInterceptedTelemetry(bucket, tracker, state, emitterSeat, emitterProfile) {
  const pos = resolvePosLabel(emitterSeat, state.hand.manoSeat, state.hand.musCorridoActive);
  const rec = bucket.signalsByProfile[`${emitterProfile}:${pos}`];
  if (rec) rec.intercepted += 1;
  tracker.signalStatus[emitterSeat] = "EMITTED_INTERCEPTED";
}

export function recordPreActionTelemetry(bucket, tracker, engine, state, action, seatProfiles) {
  const hand = state.hand;
  if (!hand || action.type === "CONTINUE_AFTER_SHOWDOWN" || action.type === "START_MATCH") return;
  const [seat, profile, dm] = [action.seat, seatProfiles[action.seat], state.config.deckMode];

  if (action.type === "SPEAK_MUS") {
    const pos = resolvePosLabel(seat, hand.manoSeat, hand.musCorridoActive);
    const rec = getOrInit(bucket.musByProfile, `${profile}:${dm}:${pos}`, () => ({
      profile, deckMode: dm, position: pos, opportunities: 0, cuts: 0, musGiven: 0,
      slowPlayMadeHandMus: 0, musNegroHands: 0, slowPlayHands: 0, slowPlayNetStones: 0,
    }));
    rec.opportunities += 1;
    if (action.decision === "CORTAR_MUS") rec.cuts += 1;
    else {
      rec.musGiven += 1;
      const pts = engine.evaluateHandPoints(hand.hands[seat], state.config);
      const pares = engine.evaluatePares(hand.hands[seat], dm);
      if (pts.hasJuego || pares.category === "DUPLES" || pares.category === "MEDIAS") { rec.slowPlayMadeHandMus += 1; tracker.slowPlaySeats.add(seat); }
      if (engine.isMusNegroHand(hand.hands[seat], state.config)) { rec.musNegroHands += 1; tracker.musNegroSeats.add(seat); }
    }
    return;
  }

  const betting = hand.currentBetting;
  if (!betting) return;
  const [lance, zone] = [betting.lance, resolveScoreZone(state.scores, state.config.targetScore)];
  const bZone = getOrInit(bucket.bettingByProfile, `${profile}:${zone}`, () => ({
    profile, scoreZone: zone, noBetOpportunities: 0, opens: 0, bluffOpens: 0, semiBluffOpens: 0, valueOpens: 0,
    reenvidos: 0, ordagos: 0, defensesFaced: 0, quiero: 0, noQuiero: 0,
    bluffDejadaWon: 0, bluffShowdownWon: 0, bluffShowdownLost: 0, bluffNetStones: 0,
  }));
  const bLance = getOrInit(bucket.bettingByProfileLance, `${profile}:${lance}`, () => ({
    profile, lance, opens: 0, bluffOpens: 0, reenvidos: 0, ordagos: 0, defensesFaced: 0, quiero: 0, noQuiero: 0,
  }));
  const strength = engine.evaluateBotLanceStrength(hand.hands[seat], lance, state.config);
  const [isBluff, isSemi] = [strength < 0.42, strength >= 0.42 && strength < 0.62];

  if (action.type === "LANCE_PASO") bZone.noBetOpportunities += 1;
  else if (action.type === "LANCE_ENVIDO") {
    bZone.noBetOpportunities += 1; bZone.opens += 1; bLance.opens += 1;
    if (isBluff) { bZone.bluffOpens += 1; bLance.bluffOpens += 1; tracker.bluffs.push({ seat, profile, zone, lance }); }
    else if (isSemi) bZone.semiBluffOpens += 1; else bZone.valueOpens += 1;
  } else if (action.type === "LANCE_REENVIDO") {
    bZone.defensesFaced += 1; bZone.reenvidos += 1; bLance.defensesFaced += 1; bLance.reenvidos += 1;
    if (isBluff) tracker.bluffs.push({ seat, profile, zone, lance });
  } else if (action.type === "LANCE_ORDAGO") {
    bucket.summary.ordagosLaunched += 1; tracker.ordagoLance = lance;
    if (betting.status === "NO_BET") { bZone.noBetOpportunities += 1; bZone.opens += 1; bLance.opens += 1; }
    else { bZone.defensesFaced += 1; bLance.defensesFaced += 1; }
    bZone.ordagos += 1; bLance.ordagos += 1;
    if (isBluff) { bZone.bluffOpens += 1; bLance.bluffOpens += 1; tracker.bluffs.push({ seat, profile, zone, lance }); }
  } else if (action.type === "LANCE_QUIERO") {
    bZone.defensesFaced += 1; bZone.quiero += 1; bLance.defensesFaced += 1; bLance.quiero += 1;
    if (betting.status === "AWAITING_ORDAGO_DEFENSE") bucket.summary.ordagosAccepted += 1;
  } else if (action.type === "LANCE_NO_QUIERO") {
    bZone.defensesFaced += 1; bZone.noQuiero += 1; bLance.defensesFaced += 1; bLance.noQuiero += 1;
  }
}

export function recordDiscardRoundTelemetry(bucket, engine, prevState, nextState, counts, seatProfiles) {
  const [prevHand, nextHand, dm] = [prevState.hand, nextState.hand, prevState.config.deckMode];
  if (!prevHand || !nextHand) return;
  for (let s = 0; s < 4; s++) {
    const [k, profile] = [counts[s] ?? 0, seatProfiles[s]];
    const rec = getOrInit(bucket.discardsByProfile, `${profile}:${dm}`, () => ({
      profile, deckMode: dm, rounds: 0, totalCards: 0, countHist: [0, 0, 0, 0, 0], evBeforeSum: 0, evAfterSum: 0, improvedCount: 0,
    }));
    const evBefore = engine.evaluateHandCompositeEv(prevHand.hands[s], prevState.config, prevHand.musCorridoActive ? 1 : (s - prevHand.manoSeat + 4) % 4);
    const evAfter = engine.evaluateHandCompositeEv(nextHand.hands[s], nextState.config, nextHand.musCorridoActive ? 1 : (s - nextHand.manoSeat + 4) % 4);
    rec.rounds += 1; rec.totalCards += k; rec.countHist[Math.min(4, Math.max(0, k))] += 1;
    rec.evBeforeSum += evBefore; rec.evAfterSum += evAfter;
    if (evAfter > evBefore) rec.improvedCount += 1;
  }
}

export function recordHandSettlementTelemetry(bucket, tracker, state, seatProfiles, handStartScores) {
  const hand = state.hand;
  if (!hand) return;
  bucket.summary.totalHands += 1;
  const dm = state.config.deckMode;
  const netA = (state.scores.TEAM_A - handStartScores.TEAM_A) - (state.scores.TEAM_B - handStartScores.TEAM_B);
  const showdown = hand.showdown;
  const stepByLance = {};
  for (const st of showdown?.steps ?? []) stepByLance[st.lance] = st;

  for (const lance of LANCES) {
    const lRec = getOrInit(bucket.byLance, `${dm}:${lance}`, () => ({
      deckMode: dm, lance, total: 0, uncontested: 0, pass: 0, quiero: 0, dejada: 0, ordagoQuiero: 0, ordagoDejada: 0, skipped: 0,
      stonesUncontested: 0, stonesPass: 0, stonesQuiero: 0, stonesDejada: 0, stonesOrdago: 0,
    }));
    if (showdown?.kind === "ORDAGO_RESOLVED" && showdown.ordagoLance === lance) {
      lRec.total += 1; lRec.ordagoQuiero += 1; lRec.stonesOrdago += stepByLance[lance]?.pointsAwarded ?? 0; continue;
    }
    const [comp, stPts] = [hand.completedLances[lance], stepByLance[lance]?.pointsAwarded ?? 0];
    if (!comp) {
      if (showdown?.kind === "DEJADA_GAME_WIN" && stepByLance[lance]) {
        lRec.total += 1;
        if (tracker.ordagoLance === lance) { lRec.ordagoDejada += 1; lRec.stonesOrdago += stPts; }
        else { lRec.dejada += 1; lRec.stonesDejada += stPts; }
      }
      continue;
    }
    lRec.total += 1;
    if (comp.resolution === "SKIPPED") lRec.skipped += 1;
    else if (comp.resolution === "UNCONTESTED") { lRec.uncontested += 1; lRec.stonesUncontested += stPts; }
    else if (comp.resolution === "PASS") { lRec.pass += 1; lRec.stonesPass += stPts; }
    else if (comp.resolution === "QUIERO") { lRec.quiero += 1; lRec.stonesQuiero += stPts; }
    else if (comp.resolution === "DEJADA") {
      const pts = stPts > 0 ? stPts : comp.dejadaPointsAwarded;
      if (tracker.ordagoLance === lance) { lRec.ordagoDejada += 1; lRec.stonesOrdago += pts; }
      else { lRec.dejada += 1; lRec.stonesDejada += pts; }
    }
  }

  for (const s of tracker.slowPlaySeats) {
    const mRec = bucket.musByProfile[`${seatProfiles[s]}:${dm}:${resolvePosLabel(s, hand.manoSeat, false)}`] ?? bucket.musByProfile[`${seatProfiles[s]}:${dm}:CORRIDO`];
    if (mRec) { mRec.slowPlayHands += 1; mRec.slowPlayNetStones += s === 0 || s === 2 ? netA : -netA; }
  }
  for (let s = 0; s < 4; s++) {
    const st = tracker.signalStatus[s];
    if (st === "NONE") continue;
    const imp = getOrInit(bucket.signalHandImpact, seatProfiles[s], () => ({
      profile: seatProfiles[s], cleanHands: 0, cleanNetStones: 0, interceptedHands: 0, interceptedNetStones: 0, silentHands: 0, silentNetStones: 0,
    }));
    const net = s === 0 || s === 2 ? netA : -netA;
    if (st === "EMITTED_CLEAN") { imp.cleanHands += 1; imp.cleanNetStones += net; }
    else if (st === "EMITTED_INTERCEPTED") { imp.interceptedHands += 1; imp.interceptedNetStones += net; }
    else { imp.silentHands += 1; imp.silentNetStones += net; }
  }
  for (const bl of tracker.bluffs) {
    const [bZone, bTeam, comp, st] = [bucket.bettingByProfile[`${bl.profile}:${bl.zone}`], bl.seat === 0 || bl.seat === 2 ? "TEAM_A" : "TEAM_B", hand.completedLances[bl.lance], stepByLance[bl.lance]];
    if (!bZone) continue;
    if (comp?.resolution === "DEJADA" && comp.dejadaWinnerTeam === bTeam) { bZone.bluffDejadaWon += 1; bZone.bluffNetStones += Math.max(1, comp.dejadaPointsAwarded); }
    else if (showdown?.kind === "DEJADA_GAME_WIN" && st?.winningTeam === bTeam) { bZone.bluffDejadaWon += 1; bZone.bluffNetStones += st.pointsAwarded; }
    else if (st?.winningTeam) {
      if (st.winningTeam === bTeam) { bZone.bluffShowdownWon += 1; bZone.bluffNetStones += st.pointsAwarded; }
      else { bZone.bluffShowdownLost += 1; bZone.bluffNetStones -= st.pointsAwarded; }
    }
  }
}

export function recordMirrorExemplar(bucket, task, matchA, matchB) {
  if (!task.teamA.includes("EXTREMA") || task.teamB.includes("EXTREMA")) return;
  const h1DoubleWin = Boolean(matchA.hand1Trace && matchB.hand1Trace && matchA.hand1Trace.netTeamA > 0 && matchB.hand1Trace.netTeamA < 0);
  if (bucket.exemplars.length >= 24 && !h1DoubleWin) return;
  const entry = {
    scenarioId: task.scenarioId, ruleKey: task.ruleKey, deckMode: task.config.deckMode, targetScore: task.config.targetScore,
    signalsMode: task.config.signalsMode, matchSeed: task.matchSeed, initialManoSeat: task.initialManoSeat, teamA: task.teamA, teamB: task.teamB, hand1DoubleWin: h1DoubleWin,
    matchA: { gamesWonA: matchA.gamesWonA, gamesWonB: matchA.gamesWonB, handsCount: matchA.handsCount, hand1: matchA.hand1Trace },
    matchB: { gamesWonA: matchB.gamesWonA, gamesWonB: matchB.gamesWonB, handsCount: matchB.handsCount, hand1: matchB.hand1Trace },
  };
  if (bucket.exemplars.length < 24) bucket.exemplars.push(entry);
  else { const idx = bucket.exemplars.findIndex((e) => !e.hand1DoubleWin); if (idx >= 0) bucket.exemplars[idx] = entry; }
}

function addPlainNumbers(dst, src) {
  for (const [k, v] of Object.entries(src)) {
    if (typeof v === "number") dst[k] = (dst[k] ?? 0) + v;
    else if (Array.isArray(v)) dst[k] = (dst[k] ?? v.map(() => 0)).map((x, i) => x + v[i]);
    else if (v && typeof v === "object") { dst[k] = dst[k] ?? {}; addPlainNumbers(dst[k], v); }
    else if (dst[k] === undefined) dst[k] = v;
  }
}

export function mergeTelemetryBuckets(target, source) {
  if (!source) return target;
  addPlainNumbers(target.summary, source.summary);
  for (const mapName of ["byLance", "musByProfile", "discardsByProfile", "bettingByProfile", "bettingByProfileLance", "signalsByProfile", "signalHandImpact"]) {
    for (const [key, obj] of Object.entries(source[mapName] ?? {})) {
      if (!target[mapName][key]) target[mapName][key] = JSON.parse(JSON.stringify(obj)); else addPlainNumbers(target[mapName][key], obj);
    }
  }
  for (const ex of source.exemplars ?? []) {
    if (target.exemplars.length < 28) target.exemplars.push(ex);
    else if (ex.hand1DoubleWin) { const idx = target.exemplars.findIndex((e) => !e.hand1DoubleWin); if (idx >= 0) target.exemplars[idx] = ex; }
  }
  return target;
}

export function finalizeTelemetryReport(bucket) {
  if (!bucket) return null;
  const mus = Object.values(bucket.musByProfile).map((m) => ({ ...m, cutRate: m.opportunities > 0 ? m.cuts / m.opportunities : 0, slowPlayAvgNetStones: m.slowPlayHands > 0 ? m.slowPlayNetStones / m.slowPlayHands : 0 }));
  const discards = Object.values(bucket.discardsByProfile).map((d) => ({ ...d, avgCardsDiscarded: d.rounds > 0 ? d.totalCards / d.rounds : 0, avgEvBefore: d.rounds > 0 ? d.evBeforeSum / d.rounds : 0, avgEvAfter: d.rounds > 0 ? d.evAfterSum / d.rounds : 0, avgEvGain: d.rounds > 0 ? (d.evAfterSum - d.evBeforeSum) / d.rounds : 0, improveRate: d.rounds > 0 ? d.improvedCount / d.rounds : 0 }));
  const signals = Object.values(bucket.signalsByProfile).map((s) => ({ ...s, emitRate: s.opportunities > 0 ? s.emitted / s.opportunities : 0, interceptRateOnEmitted: s.emitted > 0 ? s.intercepted / s.emitted : 0, deceptiveShare: s.emitted > 0 ? s.deceptive / s.emitted : 0 }));
  const signalImpact = Object.values(bucket.signalHandImpact).map((imp) => {
    const [cAvg, iAvg, sAvg] = [imp.cleanHands > 0 ? imp.cleanNetStones / imp.cleanHands : 0, imp.interceptedHands > 0 ? imp.interceptedNetStones / imp.interceptedHands : 0, imp.silentHands > 0 ? imp.silentNetStones / imp.silentHands : 0];
    return { ...imp, avgCleanNetStones: cAvg, avgInterceptedNetStones: iAvg, avgSilentNetStones: sAvg, cazaStoneSwing: cAvg - iAvg };
  });
  return {
    summary: bucket.summary, byLance: Object.values(bucket.byLance), musByProfile: mus, discardsByProfile: discards,
    bettingByProfile: Object.values(bucket.bettingByProfile), bettingByProfileLance: Object.values(bucket.bettingByProfileLance),
    signalsByProfile: signals, signalHandImpact: signalImpact,
    exemplars: [...bucket.exemplars].sort((a, b) => Number(b.hand1DoubleWin) - Number(a.hand1DoubleWin)).slice(0, 20),
  };
}
