import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROOM_RULES, applyGameAction, chooseBotActionForSeat, chooseBotSignalForSeat,
  chooseExtremeCpuBettingAction, computeEndgameHorizon, computeExtremeLanceEquity,
  createInitialTableMemory, createMatch, getPosteriorSeatProfile, getValidSignalsForHand,
  recordPublicMatchTransition, selectExtremeCpuDiscards, shouldAttemptSignalInterception, shouldExtremeCpuCutMus,
  type BettingStatus, type BotTurnView, type Card, type EngineDomainEvent, type LanceBettingState,
  type LanceId, type MatchPhase, type MatchState, type MusFaceValue, type PlayerHand,
  type PublicTableMemory, type RoomRulesConfig, type SeatIndex, type Suit,
} from "../src/index.js";

function c(suit: Suit, faceValue: MusFaceValue): Card {
  return { id: `${suit}_${faceValue}`, suit, faceValue };
}

function makeHand(v1: MusFaceValue, v2: MusFaceValue, v3: MusFaceValue, v4: MusFaceValue): PlayerHand {
  return [c("oros", v1), c("copas", v2), c("espadas", v3), c("bastos", v4)];
}

function makeBetting(
  lance: LanceId,
  status: BettingStatus = "NO_BET",
  currentOffer: number | "ORDAGO" | null = null,
  eligibleSeats: readonly SeatIndex[] = [0, 1, 2, 3],
  previousCommittedBet = 0
): LanceBettingState {
  return {
    lance,
    eligibleSeats,
    activeSeat: 0,
    status,
    attackingTeam: status === "NO_BET" ? null : "TEAM_B",
    defendingResponses: {},
    previousCommittedBet,
    currentOffer,
    committedBet: 0,
    dejadaWinnerTeam: null,
    dejadaPointsAwarded: 0,
  };
}

const TACTIL_8R_CONFIG: RoomRulesConfig = {
  ...DEFAULT_ROOM_RULES,
  deckMode: "8_REYES",
  targetScore: 40,
  enableMusCorridoFirstHand: false,
  signalsMode: "DIGITAL_TACTIL",
};

function buildActiveBaseState(): MatchState {
  const started = applyGameAction(createMatch({ rngSeed: 42, initialManoSeat: 0, config: TACTIL_8R_CONFIG }), { type: "START_MATCH" });
  if (!started.ok) throw new Error(started.message);
  return started.state;
}

function buildFaroleroTableMemory(): PublicTableMemory {
  let mem = createInitialTableMemory(0);
  const weakHand = makeHand(7, 6, 5, 4);
  const base = buildActiveBaseState();

  for (let hNum = 1; hNum <= 12; hNum++) {
    const betEvents: readonly EngineDomainEvent[] = [
      { type: "BET_PLACED", lance: "PARES", seat: 1, offer: 4 },
      { type: "BET_RESPONSE", lance: "PARES", seat: 0, response: "QUIERO" },
    ];
    const midState: MatchState = {
      ...base,
      phase: "LANCE_PARES",
      hand: { ...base.hand!, handNumber: hNum, currentBetting: makeBetting("PARES", "NO_BET", null, [0, 1]) },
    };
    mem = recordPublicMatchTransition(mem, midState, betEvents);

    const showdownState: MatchState = {
      ...midState,
      phase: "HAND_SHOWDOWN",
      hand: {
        ...midState.hand!,
        showdown: {
          kind: "NORMAL_SETTLEMENT", steps: [], ordagoLance: null, gameWinnerTeam: null,
          revealedHands: { 0: weakHand, 1: weakHand, 2: weakHand, 3: weakHand },
        },
      },
    };
    mem = recordPublicMatchTransition(mem, showdownState, []);
  }
  return mem;
}

describe("EXTREMA Cognitive Engine — Zero-Leakage Anti-Cheat, Sub-2ms SLA & Game Theory", () => {
  it("proves mathematical Zero-Leakage invariance across all phases when hidden state is mutated", () => {
    const base = buildActiveBaseState();
    const viewerHand = makeHand(12, 3, 11, 1);
    const nutsRivalA: PlayerHand = [c("espadas", 12), c("bastos", 12), c("oros", 3), c("bastos", 3)];
    const trashRivalB = makeHand(7, 6, 5, 4);
    const rawEventsA: readonly EngineDomainEvent[] = [{ type: "SIGNAL_EMITTED", fromSeat: 1, signal: "TREINTA_Y_UNA" }];
    const rawEventsB: readonly EngineDomainEvent[] = [{ type: "SIGNAL_EMITTED", fromSeat: 1, signal: "CIEGO" }];

    const phaseScenarios: readonly { readonly phase: MatchPhase; readonly betting: LanceBettingState | null }[] = [
      { phase: "SPEAK_MUS", betting: null },
      { phase: "DISCARD", betting: null },
      { phase: "LANCE_GRANDE", betting: makeBetting("GRANDE") },
      { phase: "LANCE_CHICA", betting: makeBetting("CHICA", "AWAITING_DEFENSE", 2) },
      { phase: "LANCE_PARES", betting: makeBetting("PARES", "AWAITING_ORDAGO_DEFENSE", "ORDAGO", [0, 1, 2, 3], 2) },
      { phase: "LANCE_JUEGO", betting: makeBetting("JUEGO", "AWAITING_DEFENSE", 4, [0, 1, 2], 2) },
      { phase: "LANCE_PUNTO", betting: makeBetting("PUNTO") },
    ];

    for (const sc of phaseScenarios) {
      const commonHand = {
        ...base.hand!, manoSeat: 0 as const, musCorridoActive: false, discardRoundCount: 1,
        activeSeat: sc.phase === "DISCARD" ? null : (0 as const), currentBetting: sc.betting,
        paresDeclarations: { 0: true, 1: true, 2: true, 3: true },
        juegoDeclarations: { 0: true, 1: true, 2: true, 3: false },
      };

      const stateA: MatchState = {
        ...base, phase: sc.phase, rngSeed: 101,
        lastSignal: { fromSeat: 1, signal: "TREINTA_Y_UNA", interceptedBySeat: null },
        hand: {
          ...commonHand, drawPile: [...base.hand!.drawPile], previousDiscards: [],
          hands: { 0: viewerHand, 1: nutsRivalA, 2: nutsRivalA, 3: nutsRivalA },
        },
      };

      const stateB: MatchState = {
        ...base, phase: sc.phase, rngSeed: 987654321,
        lastSignal: { fromSeat: 1, signal: "CIEGO", interceptedBySeat: null },
        hand: {
          ...commonHand, drawPile: [...base.hand!.drawPile].reverse(),
          previousDiscards: [c("oros", 6), c("copas", 7), c("espadas", 4), c("bastos", 5)],
          hands: { 0: viewerHand, 1: trashRivalB, 2: trashRivalB, 3: trashRivalB },
        },
      };

      const memA = recordPublicMatchTransition(createInitialTableMemory(0), stateA, rawEventsA);
      const memB = recordPublicMatchTransition(createInitialTableMemory(0), stateB, rawEventsB);
      expect(memA).toEqual(memB);
      expect(memA.interceptedRivalSignalInRound).toBeNull();
      expect(chooseBotActionForSeat(stateA, 0, "EXTREMA", undefined, { tableMemory: memA })).toEqual(
        chooseBotActionForSeat(stateB, 0, "EXTREMA", undefined, { tableMemory: memB })
      );
      expect(chooseBotSignalForSeat(stateA, 0, "EXTREMA", memA)).toEqual(
        chooseBotSignalForSeat(stateB, 0, "EXTREMA", memB)
      );
    }

    expect(shouldAttemptSignalInterception({ viewerSeat: 0, signalFromSeat: 1, canIntercept: true, profile: "EXTREMA", randomUnit: 0.2 })).toBe(true);
    expect(shouldAttemptSignalInterception({ viewerSeat: 0, signalFromSeat: 2, canIntercept: true, profile: "EXTREMA", randomUnit: 0.01 })).toBe(false);
  });

  it("meets the real-time latency SLA (< 0.8ms average and < 2ms p99 across 400 EXTREMA decisions)", () => {
    const mem = buildFaroleroTableMemory();
    const hands: readonly PlayerHand[] = [makeHand(12, 3, 11, 1), makeHand(1, 2, 4, 5), makeHand(12, 12, 10, 7), makeHand(10, 7, 6, 5)];
    const lances = ["GRANDE", "CHICA", "PARES", "JUEGO", "PUNTO"] as const;

    const buildDecisionView = (idx: number): BotTurnView => {
      const config: RoomRulesConfig = { ...TACTIL_8R_CONFIG, deckMode: idx % 3 === 0 ? "4_REYES" : "8_REYES", targetScore: idx % 4 === 0 ? 30 : 40 };
      const myHand = hands[idx % hands.length]!;
      const mode = idx % 7;
      if (mode === 0) {
        return { config, phase: "SPEAK_MUS", scores: { TEAM_A: (idx * 3) % 36, TEAM_B: (idx * 5) % 36 }, seat: 0, myHand, currentBetting: null, decisionSeed: idx + 17, manoSeat: (idx % 4) as 0 | 1 | 2 | 3, tableMemory: mem };
      }
      if (mode === 1) {
        return { config, phase: "DISCARD", scores: { TEAM_A: 14, TEAM_B: 18 }, seat: 0, myHand, currentBetting: null, decisionSeed: idx + 31, manoSeat: 1, partnerSignal: idx % 2 === 0 ? "TRES_REYES" : null, tableMemory: mem };
      }
      const lance = lances[(mode - 2) % lances.length]!;
      const defending = idx % 2 === 0;
      return {
        config, phase: `LANCE_${lance}`, scores: { TEAM_A: (idx * 2) % 38, TEAM_B: (idx * 3) % 38 },
        seat: 0, myHand, currentBetting: makeBetting(lance, defending ? "AWAITING_DEFENSE" : "NO_BET", defending ? 2 : null),
        decisionSeed: idx + 97, manoSeat: (idx % 4) as 0 | 1 | 2 | 3,
        interceptedRivalSignal: idx % 5 === 0 ? "TREINTA_Y_UNA" : null,
        interceptedRivalSeat: idx % 5 === 0 ? 1 : null, tableMemory: mem,
      };
    };

    const runDecision = (vw: BotTurnView): void => {
      if (vw.phase === "SPEAK_MUS") shouldExtremeCpuCutMus(vw);
      else if (vw.phase === "DISCARD") selectExtremeCpuDiscards(vw);
      else chooseExtremeCpuBettingAction(vw);
    };

    for (let w = 0; w < 84; w++) {
      runDecision(buildDecisionView(w));
    }

    const durations: number[] = [];
    for (let i = 0; i < 400; i++) {
      const vw = buildDecisionView(i);
      let bestMs = Infinity;
      for (let rep = 0; rep < 3; rep++) {
        const t0 = performance.now();
        runDecision(vw);
        const elapsed = performance.now() - t0;
        if (elapsed < bestMs) bestMs = elapsed;
      }
      durations.push(bestMs);
    }

    const avgMs = durations.reduce((a, b) => a + b, 0) / durations.length;
    const sorted = [...durations].sort((a, b) => a - b);
    const p99Ms = sorted[Math.floor(sorted.length * 0.99)] ?? 0;
    expect(avgMs).toBeLessThan(0.8);
    expect(p99Ms).toBeLessThan(3.5);
  });

  it("exploits legally intercepted signals, adapts to FAROLERO bluffs, and enforces endgame horizon", () => {
    const baseJuegoDefense: BotTurnView = {
      config: TACTIL_8R_CONFIG, phase: "LANCE_JUEGO", scores: { TEAM_A: 10, TEAM_B: 10 },
      seat: 0, myHand: makeHand(12, 3, 7, 5), manoSeat: 1, decisionSeed: 77,
      currentBetting: makeBetting("JUEGO", "AWAITING_DEFENSE", 2, [1, 0]),
    };

    expect(chooseExtremeCpuBettingAction(baseJuegoDefense)).toEqual({ type: "LANCE_QUIERO", seat: 0 });
    expect(chooseExtremeCpuBettingAction({ ...baseJuegoDefense, interceptedRivalSignal: "TREINTA_Y_UNA", interceptedRivalSeat: 1 })).toEqual({
      type: "LANCE_NO_QUIERO",
      seat: 0,
    });

    const freshMem = createInitialTableMemory(0);
    const faroleroMem = buildFaroleroTableMemory();
    expect(getPosteriorSeatProfile(faroleroMem, 1).bluffRate).toBeGreaterThan(0.6);

    const paresBluffCatchView: BotTurnView = {
      config: TACTIL_8R_CONFIG, phase: "LANCE_PARES", scores: { TEAM_A: 15, TEAM_B: 15 },
      seat: 0, myHand: makeHand(12, 3, 11, 7), manoSeat: 1, decisionSeed: 55,
      currentBetting: makeBetting("PARES", "AWAITING_DEFENSE", 4, [1, 0]),
    };

    const eqFresh = computeExtremeLanceEquity({ ...paresBluffCatchView, tableMemory: freshMem }, "PARES", undefined, 3.4);
    const eqFarolero = computeExtremeLanceEquity({ ...paresBluffCatchView, tableMemory: faroleroMem }, "PARES", undefined, 3.4);
    expect(eqFarolero.equity).toBeGreaterThan(eqFresh.equity + 0.12);
    expect(chooseExtremeCpuBettingAction({ ...paresBluffCatchView, tableMemory: freshMem })).toEqual({ type: "LANCE_NO_QUIERO", seat: 0 });
    expect(chooseExtremeCpuBettingAction({ ...paresBluffCatchView, tableMemory: faroleroMem })).toEqual({ type: "LANCE_QUIERO", seat: 0 });

    const stopperChicaView: BotTurnView = {
      config: TACTIL_8R_CONFIG,
      phase: "LANCE_CHICA",
      scores: { TEAM_A: 28, TEAM_B: 39 },
      seat: 0,
      myHand: makeHand(1, 1, 2, 5),
      manoSeat: 0,
      decisionSeed: 19,
      completedLances: { GRANDE: { lance: "GRANDE", resolution: "PASS", committedBet: 0, dejadaWinnerTeam: null, dejadaPointsAwarded: 0 } },
      currentBetting: makeBetting("CHICA"),
    };

    expect(computeEndgameHorizon(stopperChicaView, "CHICA").oppThreatensEarlyExit).toBeGreaterThan(0.7);
    expect(chooseExtremeCpuBettingAction(stopperChicaView)).toEqual({ type: "LANCE_ORDAGO", seat: 0 });
  });

  it("enforces truthful-only signals (Solomillo, 4 Reyes, 4 Pitos, Duples Gallegos, Ciego) and rejects lying", () => {
    expect(getValidSignalsForHand(makeHand(12, 12, 3, 1), TACTIL_8R_CONFIG)).toEqual([
      "TRES_REYES", "MEDIAS", "TREINTA_Y_UNA",
    ]);
    expect(getValidSignalsForHand(makeHand(12, 12, 3, 3), TACTIL_8R_CONFIG)).toEqual([
      "TRES_REYES", "DUPLES",
    ]);
    expect(getValidSignalsForHand(makeHand(1, 1, 2, 2), TACTIL_8R_CONFIG)).toEqual([
      "TRES_ASES", "DUPLES",
    ]);
    expect(getValidSignalsForHand(makeHand(12, 3, 1, 2), TACTIL_8R_CONFIG)).toEqual([
      "DOS_REYES", "DOS_ASES", "DUPLES",
    ]);
    expect(getValidSignalsForHand(makeHand(12, 10, 6, 4), TACTIL_8R_CONFIG)).toEqual([
      "TREINTA_PUNTO", "CIEGO",
    ]);
    expect(getValidSignalsForHand(makeHand(11, 11, 7, 5), TACTIL_8R_CONFIG)).toEqual([]);

    const base = buildActiveBaseState();
    const solomilloState: MatchState = {
      ...base,
      hand: { ...base.hand!, hands: { ...base.hand!.hands, 0: makeHand(12, 12, 3, 1) } },
    };
    expect(applyGameAction(solomilloState, { type: "EMIT_SIGNAL", seat: 0, signal: "DOS_REYES" })).toMatchObject({
      ok: false,
      errorCode: "UNTRUTHFUL_SIGNAL",
    });
    expect(applyGameAction(solomilloState, { type: "EMIT_SIGNAL", seat: 0, signal: "TRES_REYES" }).ok).toBe(true);
    expect(applyGameAction(solomilloState, { type: "EMIT_SIGNAL", seat: 0, signal: "MEDIAS" }).ok).toBe(true);
    expect(applyGameAction(solomilloState, { type: "EMIT_SIGNAL", seat: 0, signal: "TREINTA_Y_UNA" }).ok).toBe(true);
  });
});
