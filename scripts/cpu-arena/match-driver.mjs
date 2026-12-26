import { createDeterministicRng } from "./domain-randomizer.mjs";
import {
  createHandTelemetryTracker, recordDiscardRoundTelemetry, recordHandSettlementTelemetry,
  recordMirrorExemplar, recordPreActionTelemetry, recordSignalAttemptTelemetry, recordSignalInterceptedTelemetry,
} from "./telemetry-aggregator.mjs";
import { loadMusEngine } from "./ts-loader-hook.mjs";

const engine = await loadMusEngine();
const {
  CALIBRATED_EXTREME_PARAMS, CALIBRATED_OPTIMAL_PARAMS, LEGACY_EXTREME_V1_PARAMS, applyGameAction,
  chooseBotActionForSeat, chooseBotSignalForSeat, createInitialTableMemory, createMatch,
  getEligibleMusSpeakers, getPartnerSeat, getSpeakingOrder, recordPublicMatchTransition, shouldAttemptSignalInterception,
} = engine;

const SHOWDOWN_PHASES = new Set(["HAND_SHOWDOWN", "ORDAGO_SHOWDOWN", "GAME_FINISHED"]);

function toEngineProfile(profile) {
  return profile === "EXTREMA_V1" ? "EXTREMA" : profile;
}

function resolveExtremeParamsForProfile(profile, candidateExtremeParams) {
  if (profile === "EXTREMA_V1") return LEGACY_EXTREME_V1_PARAMS;
  return profile === "EXTREMA" ? candidateExtremeParams : undefined;
}

function updateAllMemories(memories, state, events) {
  for (let s = 0; s < 4; s++) memories[s] = recordPublicMatchTransition(memories[s], state, events);
}

function resolveActingSeat(state, memories, humanProxyFlags) {
  const hand = state.hand;
  if (!hand) return null;
  if (state.phase === "DISCARD") return getSpeakingOrder(hand.manoSeat).find((s) => hand.pendingDiscards[s] === null) ?? null;
  if (state.phase === "SPEAK_MUS") {
    const eligible = getEligibleMusSpeakers(hand.manoSeat, hand.musCorridoActive, hand.musResponses, hand.peretePrioritySeats);
    if (!hand.musCorridoActive && humanProxyFlags && eligible.length > 1) {
      const ready = eligible.find((s) => {
        if (humanProxyFlags[s]) return true;
        const p = getPartnerSeat(s);
        if (!humanProxyFlags[p] || !eligible.includes(p) || hand.musResponses[p] !== null) return true;
        return Boolean(memories[s].emittedSignalBySeatInRound[p] || state.lastSignal?.fromSeat === p);
      });
      if (ready !== undefined) return ready;
    }
    return hand.activeSeat !== null && eligible.includes(hand.activeSeat) ? hand.activeSeat : (eligible[0] ?? null);
  }
  return hand.activeSeat;
}

/**
 * Pure zero-cheat single-vaca runner maintaining 4 strictly isolated `PublicTableMemory`
 * instances and an independent PRNG stream for signal emission and stochastic interception.
 */
export function playInstrumentedVaca({
  matchSeed, signalSeed = 1, initialManoSeat = 0, config, interceptProb, seatProfiles, humanProxyFlags = null,
  extremeParams = CALIBRATED_EXTREME_PARAMS, optimalParams = CALIBRATED_OPTIMAL_PARAMS,
  collectTelemetry = false, telemetryBucket = null,
}) {
  if (!Array.isArray(seatProfiles) || seatProfiles.length !== 4) {
    throw new Error("seatProfiles must be a 4-element tuple [p0, p1, p2, p3].");
  }

  const memories = [0, 1, 2, 3].map((s) => createInitialTableMemory(s));
  const sigRng = createDeterministicRng(signalSeed >>> 0);
  const recordTel = Boolean(collectTelemetry && telemetryBucket);

  let state = createMatch({ rngSeed: matchSeed | 0, initialManoSeat, config });
  const started = applyGameAction(state, { type: "START_MATCH" });
  if (!started.ok) throw new Error(`START_MATCH failed: ${started.errorCode} ${started.message}`);
  state = started.state;
  updateAllMemories(memories, state, started.events);

  let [handsCount, handWinsA, handWinsB, handTies, steps] = [1, 0, 0, 0, 0];
  let handStartScores = { TEAM_A: state.scores.TEAM_A, TEAM_B: state.scores.TEAM_B };
  let tracker = recordTel ? createHandTelemetryTracker() : null;
  const hand1Trace = recordTel
    ? { initialHands: [0, 1, 2, 3].map((s) => state.hand.hands[s].map((c) => c.id)), discardRounds: 0, signals: [], cutSeat: null, netTeamA: 0 }
    : null;

  while (state.phase !== "MATCH_FINISHED") {
    if (++steps > 8000) throw new Error(`Simulation step limit exceeded at matchSeed=${matchSeed}, phase=${state.phase}`);

    if (SHOWDOWN_PHASES.has(state.phase)) {
      const [deltaA, deltaB] = [state.scores.TEAM_A - handStartScores.TEAM_A, state.scores.TEAM_B - handStartScores.TEAM_B];
      if (deltaA > deltaB) handWinsA += 1; else if (deltaB > deltaA) handWinsB += 1; else handTies += 1;

      if (recordTel) {
        recordHandSettlementTelemetry(telemetryBucket, tracker, state, seatProfiles, handStartScores);
        if (hand1Trace && state.gameNumber === 1 && state.hand?.handNumber === 1) {
          hand1Trace.discardRounds = state.hand.discardRoundCount;
          hand1Trace.netTeamA = deltaA - deltaB;
        }
      }

      if (state.matchWinnerTeam !== null) break;

      const contRes = applyGameAction(state, { type: "CONTINUE_AFTER_SHOWDOWN" });
      if (!contRes.ok) throw new Error(`CONTINUE_AFTER_SHOWDOWN failed: ${contRes.message}`);
      state = contRes.state;
      updateAllMemories(memories, state, contRes.events);

      if (contRes.events.some((ev) => ev.type === "HAND_DEALT")) {
        handsCount += 1;
        handStartScores = { TEAM_A: state.scores.TEAM_A, TEAM_B: state.scores.TEAM_B };
        if (recordTel) tracker = createHandTelemetryTracker();
      }
      continue;
    }

    const seat = resolveActingSeat(state, memories, humanProxyFlags);
    if (seat === null) throw new Error(`No acting seat found in phase ${state.phase}`);
    const [hand, profile] = [state.hand, seatProfiles[seat]];
    const engineProfile = toEngineProfile(profile);
    const seatExtremeParams = resolveExtremeParamsForProfile(profile, extremeParams);

    if (
      state.phase === "SPEAK_MUS" && state.config.signalsMode === "DIGITAL_TACTIL" &&
      !hand.signalsProhibited && !hand.musCorridoActive && !memories[seat].emittedSignalBySeatInRound[seat]
    ) {
      const sigAction = chooseBotSignalForSeat(state, seat, engineProfile, memories[seat], seatExtremeParams, sigRng.nextUint32() | 0);
      if (recordTel) recordSignalAttemptTelemetry(telemetryBucket, tracker, engine, state, seat, profile, sigAction);

      if (sigAction) {
        const sigRes = applyGameAction(state, sigAction);
        if (!sigRes.ok) throw new Error(`EMIT_SIGNAL failed: ${sigRes.errorCode} ${sigRes.message}`);
        state = sigRes.state;
        updateAllMemories(memories, state, sigRes.events);

        let caughtBy = null;
        for (const r of [(seat + 1) % 4, (seat + 3) % 4]) {
          const u = sigRng.nextFloat();
          const canIntercept = state.lastSignal !== null && state.lastSignal.interceptedBySeat === null;
          if (shouldAttemptSignalInterception({ viewerSeat: r, signalFromSeat: seat, canIntercept, profile: toEngineProfile(seatProfiles[r]), randomUnit: u, overrideProb: interceptProb })) {
            const intRes = applyGameAction(state, { type: "INTERCEPT_SIGNAL", seat: r });
            if (!intRes.ok) throw new Error(`INTERCEPT_SIGNAL failed: ${intRes.errorCode} ${intRes.message}`);
            state = intRes.state;
            updateAllMemories(memories, state, intRes.events);
            caughtBy = r;
            if (recordTel) recordSignalInterceptedTelemetry(telemetryBucket, tracker, state, seat, profile);
          }
        }
        if (caughtBy === null && state.lastSignal) {
          state = { ...state, lastSignal: null };
        }
        if (hand1Trace && state.gameNumber === 1 && state.hand?.handNumber === 1) {
          hand1Trace.signals.push({ seat, profile, signal: sigAction.signal, caughtBy });
        }
        continue;
      }
    }

    const action = chooseBotActionForSeat(state, seat, engineProfile, optimalParams, { extremeParams: seatExtremeParams, tableMemory: memories[seat] });
    if (!action) throw new Error(`Null bot action returned for seat ${seat} (${profile}) in phase ${state.phase}`);

    if (recordTel) {
      recordPreActionTelemetry(telemetryBucket, tracker, engine, state, action, seatProfiles);
      if (hand1Trace && state.gameNumber === 1 && state.hand?.handNumber === 1 && action.type === "SPEAK_MUS" && action.decision === "CORTAR_MUS") {
        hand1Trace.cutSeat = seat;
      }
    }

    const prevState = state;
    const res = applyGameAction(state, action);
    if (!res.ok) throw new Error(`Illegal action ${action.type} by seat ${seat} (${profile}) in ${state.phase}: ${res.errorCode} - ${res.message}`);
    state = res.state;
    updateAllMemories(memories, state, res.events);

    if (recordTel) {
      const discCompleted = res.events.find((ev) => ev.type === "DISCARD_COMPLETED");
      if (discCompleted) recordDiscardRoundTelemetry(telemetryBucket, engine, prevState, state, discCompleted.counts, seatProfiles);
    }
  }

  if (recordTel) {
    telemetryBucket.summary.totalVacas += 1;
    telemetryBucket.summary.totalGames += state.gamesWon.TEAM_A + state.gamesWon.TEAM_B;
  }

  return {
    winnerTeam: state.matchWinnerTeam, gamesWonA: state.gamesWon.TEAM_A, gamesWonB: state.gamesWon.TEAM_B,
    handsCount, handWinsA, handWinsB, handTies, hand1Trace,
  };
}

/**
 * Plays a Common-Random-Numbers mirrored vaca pair (`teamA` at seats `[0,2]` in Match A
 * and swapped to seats `[1,3]` in Match B on identical `matchSeed` + `signalSeed`).
 */
export function playMirroredPair(task, options = {}) {
  const { teamA, teamB } = task;
  const humanProxyFlags = task.tableKind === "MIXED_2V2" ? [false, false, true, true] : null;
  const baseArgs = {
    matchSeed: task.matchSeed, signalSeed: task.signalSeed, initialManoSeat: task.initialManoSeat,
    config: task.config, interceptProb: task.interceptProb, humanProxyFlags, extremeParams: options.extremeParams,
    optimalParams: options.optimalParams, collectTelemetry: options.collectTelemetry === true,
    telemetryBucket: options.telemetryBucket ?? null,
  };

  const matchA = playInstrumentedVaca({ ...baseArgs, seatProfiles: [teamA[0], teamB[0], teamA[1], teamB[1]] });
  const matchB = playInstrumentedVaca({ ...baseArgs, seatProfiles: [teamB[0], teamA[0], teamB[1], teamA[1]] });
  const [wonA, wonB] = [matchA.winnerTeam === "TEAM_A", matchB.winnerTeam === "TEAM_B"];
  const [winsA, bothWon, split, bothLost] = [(wonA ? 1 : 0) + (wonB ? 1 : 0), wonA && wonB ? 1 : 0, wonA !== wonB ? 1 : 0, !wonA && !wonB ? 1 : 0];

  if (options.collectTelemetry && options.telemetryBucket) {
    options.telemetryBucket.summary.totalMirroredPairs += 1;
    if (bothWon === 1) recordMirrorExemplar(options.telemetryBucket, task, matchA, matchB);
  }

  return {
    scenarioId: task.scenarioId, stratumKey: task.stratumKey, sweepPointKey: task.sweepPointKey,
    ruleKey: task.ruleKey, tableKind: task.tableKind, config: task.config, interceptProb: task.interceptProb,
    teamA, teamB, winsA, total: 2, bothWon, split, bothLost,
    gamesWonA: matchA.gamesWonA + matchB.gamesWonB, gamesLostA: matchA.gamesWonB + matchB.gamesWonA,
    handWinsA: matchA.handWinsA + matchB.handWinsB, handWinsB: matchA.handWinsB + matchB.handWinsA,
    handTies: matchA.handTies + matchB.handTies, handsTotal: matchA.handsCount + matchB.handsCount,
    matchA: { winnerTeam: matchA.winnerTeam, gamesWonA: matchA.gamesWonA, gamesWonB: matchA.gamesWonB, handsCount: matchA.handsCount },
    matchB: { winnerTeam: matchB.winnerTeam, gamesWonA: matchB.gamesWonA, gamesWonB: matchB.gamesWonB, handsCount: matchB.handsCount },
  };
}
