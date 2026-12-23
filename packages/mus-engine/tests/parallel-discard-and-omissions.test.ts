import { describe, expect, it } from "vitest";
import {
  SEATS,
  applyGameAction,
  createMatch,
  getCutterSeat,
  getDealerSeat,
  getMusSpeakingOrder,
  getSpeakingOrder,
  prevSeat,
  type Card,
  type EngineDomainEvent,
  type MatchState,
  type MusFaceValue,
  type PlayerHand,
  type SeatIndex,
  type Suit,
} from "../src/index.js";

function card(suit: Suit, faceValue: MusFaceValue): Card {
  return { id: `${suit}_${faceValue}`, suit, faceValue };
}

function hand(
  v1: MusFaceValue,
  v2: MusFaceValue,
  v3: MusFaceValue,
  v4: MusFaceValue
): PlayerHand {
  return [card("oros", v1), card("copas", v2), card("espadas", v3), card("bastos", v4)];
}

function mustStep(
  state: MatchState,
  action: Parameters<typeof applyGameAction>[1]
): { state: MatchState; events: readonly EngineDomainEvent[] } {
  const res = applyGameAction(state, action);
  if (!res.ok) throw new Error(`${res.errorCode}: ${res.message}`);
  return { state: res.state, events: res.events };
}

describe("T-GP-6.1: Physical Deal Geometry, Parallel Discard (BUG-009) & Omission Events (BUG-010)", () => {
  it("computes physical left prevSeat, dealerSeat (Postre), and cutterSeat accurately", () => {
    expect(prevSeat(0)).toBe(3);
    expect(prevSeat(1)).toBe(0);
    expect(prevSeat(2)).toBe(1);
    expect(prevSeat(3)).toBe(2);

    expect(getDealerSeat(0)).toBe(3);
    expect(getCutterSeat(getDealerSeat(0))).toBe(2);
    expect(getDealerSeat(2)).toBe(1);
    expect(getCutterSeat(getDealerSeat(2))).toBe(0);

    const { events } = mustStep(createMatch({ rngSeed: 42, initialManoSeat: 1 }), {
      type: "START_MATCH",
    });
    expect(events[0]).toEqual({
      type: "HAND_DEALT",
      handNumber: 1,
      manoSeat: 1,
      dealerSeat: 0,
      cutterSeat: 3,
      isMusCorrido: true,
    });
  });

  it("allows out-of-order parallel discards, rejects ALREADY_DISCARDED, and replenishes strictly Mano -> Postre", () => {
    const startA = mustStep(
      createMatch({ rngSeed: 7777, initialManoSeat: 1, config: { enableMusCorridoFirstHand: false } }),
      { type: "START_MATCH" }
    ).state;

    let inDiscardA = startA;
    for (const s of getMusSpeakingOrder(inDiscardA.hand!.manoSeat, inDiscardA.hand!.musCorridoActive)) {
      inDiscardA = mustStep(inDiscardA, { type: "SPEAK_MUS", seat: s, decision: "MUS" }).state;
    }
    expect(inDiscardA.phase).toBe("DISCARD");
    expect(inDiscardA.hand?.activeSeat).toBeNull();

    // Force deck recycle mid-replenishment to prove Mano -> Postre priority regardless of submission order
    const tightDeckState: MatchState = {
      ...inDiscardA,
      hand: {
        ...inDiscardA.hand!,
        drawPile: inDiscardA.hand!.drawPile.slice(0, 3),
        previousDiscards: inDiscardA.hand!.drawPile.slice(3, 15),
      },
    };

    const pickTwo = (st: MatchState, seat: SeatIndex) => [
      st.hand!.hands[seat][0].id,
      st.hand!.hands[seat][1].id,
    ];

    // Path 1: canonical Mano -> Postre submission (1 -> 2 -> 3 -> 0)
    let path1 = tightDeckState;
    for (const s of [1, 2, 3, 0] as const) {
      path1 = mustStep(path1, { type: "SUBMIT_DISCARD", seat: s, cardIds: pickTwo(path1, s) }).state;
    }

    // Path 2: arbitrary parallel submission (Postre 0 -> Partner 3 -> Mano 1 -> Rival 2)
    let path2 = tightDeckState;
    const step0 = mustStep(path2, { type: "SUBMIT_DISCARD", seat: 0, cardIds: pickTwo(path2, 0) });
    expect(step0.events).toEqual([{ type: "DISCARD_SUBMITTED", seat: 0, count: 2 }]);
    expect(step0.state.hand?.activeSeat).toBeNull();
    path2 = step0.state;

    // Duplicate submission by Seat 0 must be rejected with ALREADY_DISCARDED
    expect(
      applyGameAction(path2, { type: "SUBMIT_DISCARD", seat: 0, cardIds: pickTwo(path2, 0) })
    ).toMatchObject({
      ok: false,
      errorCode: "ALREADY_DISCARDED",
    });

    path2 = mustStep(path2, { type: "SUBMIT_DISCARD", seat: 3, cardIds: pickTwo(path2, 3) }).state;
    path2 = mustStep(path2, { type: "SUBMIT_DISCARD", seat: 1, cardIds: pickTwo(path2, 1) }).state;
    const finalStep = mustStep(path2, {
      type: "SUBMIT_DISCARD",
      seat: 2,
      cardIds: pickTwo(path2, 2),
    });
    path2 = finalStep.state;

    expect(finalStep.events).toEqual([
      { type: "DISCARD_SUBMITTED", seat: 2, count: 2 },
      {
        type: "DISCARD_COMPLETED",
        counts: { 0: 2, 1: 2, 2: 2, 3: 2 },
        recycledDeck: true,
        dealerSeat: 0,
      },
      { type: "PHASE_CHANGED", from: "DISCARD", to: "SPEAK_MUS" },
    ]);

    expect(path2.phase).toBe("SPEAK_MUS");
    expect(path2.hand?.manoSeat).toBe(1); // Non-corrido keeps Mano = 1
    expect(path2.hand?.activeSeat).toBe(1);
    expect(path2.hand?.hands).toEqual(path1.hand?.hands);
    expect(path2.rngSeed).toBe(path1.rngSeed);
  });

  it("rotates first speaker and dealer rightwards on each Mus Corrido discard round", () => {
    let s = mustStep(
      createMatch({ rngSeed: 31415, initialManoSeat: 0, config: { enableMusCorridoFirstHand: true } }),
      { type: "START_MATCH" }
    ).state;
    expect(s.hand?.manoSeat).toBe(0);

    for (const sIdx of getSpeakingOrder(0)) {
      s = mustStep(s, { type: "SPEAK_MUS", seat: sIdx, decision: "MUS" }).state;
    }
    let lastEvents: readonly EngineDomainEvent[] = [];
    for (const sIdx of [3, 1, 2, 0] as const) {
      const step = mustStep(s, {
        type: "SUBMIT_DISCARD",
        seat: sIdx,
        cardIds: [s.hand!.hands[sIdx][0].id],
      });
      s = step.state;
      lastEvents = step.events;
    }

    expect(lastEvents).toContainEqual({
      type: "DISCARD_COMPLETED",
      counts: { 0: 1, 1: 1, 2: 1, 3: 1 },
      recycledDeck: false,
      dealerSeat: 3,
    });
    expect(s.hand?.manoSeat).toBe(1);
    expect(s.hand?.activeSeat).toBe(1);
    expect(getDealerSeat(s.hand!.manoSeat)).toBe(0);
  });

  it("emits LANCE_PASO_SPOKEN and all LANCE_OMITTED variants for Pares and Juego", () => {
    const base = mustStep(
      createMatch({ rngSeed: 500, initialManoSeat: 0, config: { enableMusCorridoFirstHand: false } }),
      { type: "START_MATCH" }
    ).state;

    // Scenario A: Nobody has Pares (NONE_ELIGIBLE -> JUEGO) and nobody has Juego (NONE_ELIGIBLE -> PUNTO)
    let sA: MatchState = {
      ...base,
      hand: {
        ...base.hand!,
        hands: {
          0: hand(12, 10, 5, 4), // 29, no pares
          1: hand(12, 11, 6, 4), // 30, no pares
          2: hand(11, 10, 5, 4), // 29, no pares
          3: hand(10, 7, 6, 4),  // 27, no pares
        },
      },
    };
    sA = mustStep(sA, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" }).state;

    // Pass Grande: verify LANCE_PASO_SPOKEN on both intermediate and closing pass
    const p0 = mustStep(sA, { type: "LANCE_PASO", seat: 0 });
    expect(p0.events).toEqual([{ type: "LANCE_PASO_SPOKEN", lance: "GRANDE", seat: 0 }]);
    sA = p0.state;
    for (const seat of [1, 2, 3] as const) {
      sA = mustStep(sA, { type: "LANCE_PASO", seat }).state;
    }
    expect(sA.phase).toBe("LANCE_CHICA");

    // Pass Chica -> triggers both LANCE_OMITTED (PARES NONE_ELIGIBLE + JUEGO NONE_ELIGIBLE) into LANCE_PUNTO
    let chicaCloseEvents: readonly EngineDomainEvent[] = [];
    for (const seat of SEATS) {
      const step = mustStep(sA, { type: "LANCE_PASO", seat });
      sA = step.state;
      chicaCloseEvents = step.events;
    }
    expect(sA.phase).toBe("LANCE_PUNTO");
    expect(chicaCloseEvents[0]).toEqual({ type: "LANCE_PASO_SPOKEN", lance: "CHICA", seat: 3 });
    expect(chicaCloseEvents).toContainEqual({
      type: "LANCE_OMITTED",
      lance: "PARES",
      reason: "NONE_ELIGIBLE",
      eligibleTeam: null,
      nextTarget: "JUEGO",
    });
    expect(chicaCloseEvents).toContainEqual({
      type: "LANCE_OMITTED",
      lance: "JUEGO",
      reason: "NONE_ELIGIBLE",
      eligibleTeam: null,
      nextTarget: "PUNTO",
    });

    // Scenario B: Single team has Pares (TEAM_A) and single team has Juego (TEAM_B) -> straight to HAND_SHOWDOWN
    let sB: MatchState = {
      ...base,
      hand: {
        ...base.hand!,
        hands: {
          0: hand(7, 7, 5, 4),    // TEAM_A: Par of 7s, sum=23
          1: hand(12, 11, 10, 1), // TEAM_B: Juego 31, no pares
          2: hand(10, 6, 5, 4),   // TEAM_A: no pares, sum=25
          3: hand(10, 7, 6, 4),   // TEAM_B: no pares, sum=27
        },
      },
    };
    sB = mustStep(sB, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" }).state;
    for (const seat of SEATS) sB = mustStep(sB, { type: "LANCE_PASO", seat }).state;
    let bEvents: readonly EngineDomainEvent[] = [];
    for (const seat of SEATS) {
      const step = mustStep(sB, { type: "LANCE_PASO", seat });
      sB = step.state;
      bEvents = step.events;
    }
    expect(sB.phase).toBe("HAND_SHOWDOWN");
    expect(bEvents).toContainEqual({
      type: "LANCE_OMITTED",
      lance: "PARES",
      reason: "SINGLE_TEAM_ELIGIBLE",
      eligibleTeam: "TEAM_A",
      nextTarget: "JUEGO",
    });
    expect(bEvents).toContainEqual({
      type: "LANCE_OMITTED",
      lance: "JUEGO",
      reason: "SINGLE_TEAM_ELIGIBLE",
      eligibleTeam: "TEAM_B",
      nextTarget: "HAND_SHOWDOWN",
    });
  });
});
