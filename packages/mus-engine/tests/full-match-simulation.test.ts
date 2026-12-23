import { describe, expect, it } from "vitest";
import {
  applyGameAction,
  chooseBotActionFromView,
  createMatch,
  selectBotDiscards,
  DEFAULT_ROOM_RULES,
  type Card,
  type MatchState,
  type MusFaceValue,
  type PlayerHand,
  type Suit,
} from "../src/index.js";

function c(suit: Suit, faceValue: MusFaceValue): Card {
  return { id: `${suit}_${faceValue}`, suit, faceValue };
}

function h(
  v1: MusFaceValue,
  v2: MusFaceValue,
  v3: MusFaceValue,
  v4: MusFaceValue
): PlayerHand {
  return [c("oros", v1), c("copas", v2), c("espadas", v3), c("bastos", v4)];
}

function must(state: MatchState, action: Parameters<typeof applyGameAction>[1]): MatchState {
  const res = applyGameAction(state, action);
  if (!res.ok) throw new Error(`${res.errorCode}: ${res.message}`);
  return res.state;
}

describe("Full Match Lifecycle, Error Guards & Edge Settlements", () => {
  it("guards invalid phase transitions across all action types", () => {
    const lobby = createMatch({ rngSeed: 1337 });
    expect(applyGameAction(lobby, { type: "SPEAK_MUS", seat: 0, decision: "MUS" })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });
    expect(applyGameAction(lobby, { type: "SUBMIT_DISCARD", seat: 0, cardIds: ["oros_1"] })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });
    expect(applyGameAction(lobby, { type: "LANCE_PASO", seat: 0 })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });
    expect(applyGameAction(lobby, { type: "CONTINUE_AFTER_SHOWDOWN" })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });
    expect(applyGameAction(lobby, { type: "INTERCEPT_SIGNAL", seat: 1 })).toMatchObject({
      ok: false,
      errorCode: "NO_SIGNAL_TO_INTERCEPT",
    });

    const started = must(lobby, { type: "START_MATCH" });
    expect(applyGameAction(started, { type: "START_MATCH" })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });

    const inGrande = must(started, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    expect(applyGameAction(inGrande, { type: "LANCE_ENVIDO", seat: 0, amount: 1 })).toMatchObject({
      ok: false,
      errorCode: "INVALID_BET_AMOUNT",
    });
    expect(applyGameAction(inGrande, { type: "LANCE_REENVIDO", seat: 0, amount: 3 })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });
    expect(applyGameAction(inGrande, { type: "LANCE_QUIERO", seat: 0 })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });
    expect(applyGameAction(inGrande, { type: "LANCE_NO_QUIERO", seat: 0 })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });

    const facingBet = must(inGrande, { type: "LANCE_ENVIDO", seat: 0, amount: 2 });
    expect(applyGameAction(facingBet, { type: "LANCE_PASO", seat: 1 })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });
    expect(applyGameAction(facingBet, { type: "LANCE_ENVIDO", seat: 1, amount: 4 })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });
  });

  it("settles Dejada in Juego and Punto accurately and rotates Mano between hands", () => {
    // Case 1: Dejada in contested Juego
    let s = must(createMatch({ initialManoSeat: 1, rngSeed: 1337 }), { type: "START_MATCH" });
    s = {
      ...s,
      hand: {
        ...s.hand!,
        hands: {
          0: h(12, 11, 10, 4), // 34 (Juego = 2 pts)
          1: h(12, 11, 10, 1), // 31 (Juego = 3 pts)
          2: h(5, 6, 7, 10),   // 28
          3: h(4, 6, 7, 10),   // 27
        },
      },
    };
    s = must(s, { type: "SPEAK_MUS", seat: 1, decision: "CORTAR_MUS" });
    for (const seat of [1, 2, 3, 0] as const) s = must(s, { type: "LANCE_PASO", seat });
    for (const seat of [1, 2, 3, 0] as const) s = must(s, { type: "LANCE_PASO", seat });

    // No Pares -> goes straight to LANCE_JUEGO (eligible: 1 and 0)
    expect(s.phase).toBe("LANCE_JUEGO");
    s = must(s, { type: "LANCE_PASO", seat: 1 });
    s = must(s, { type: "LANCE_ENVIDO", seat: 0, amount: 5 });
    s = must(s, { type: "LANCE_NO_QUIERO", seat: 1 }); // Seat 1 folds 31!

    expect(s.phase).toBe("HAND_SHOWDOWN");
    const juegoStep = s.hand?.showdown?.steps.find((st) => st.lance === "JUEGO");
    expect(juegoStep).toMatchObject({
      winningTeam: "TEAM_A",
      pointsAwarded: 3, // Dejada (+1) + Seat 0's 34 (2 pts) = 3 pts
    });

    // Advance to Hand 2 -> Mano rotates from 1 to 2!
    s = must(s, { type: "CONTINUE_AFTER_SHOWDOWN" });
    expect(s.phase).toBe("SPEAK_MUS");
    expect(s.hand?.handNumber).toBe(2);
    expect(s.hand?.manoSeat).toBe(2);

    // Case 2: Dejada in Punto
    s = {
      ...s,
      hand: {
        ...s.hand!,
        hands: {
          0: h(10, 7, 6, 4), // 27
          1: h(10, 7, 6, 5), // 28
          2: h(10, 6, 5, 4), // 25
          3: h(7, 6, 5, 4),  // 22
        },
      },
    };
    s = must(s, { type: "SPEAK_MUS", seat: 2, decision: "CORTAR_MUS" });
    for (const seat of [2, 3, 0, 1] as const) s = must(s, { type: "LANCE_PASO", seat });
    for (const seat of [2, 3, 0, 1] as const) s = must(s, { type: "LANCE_PASO", seat });
    expect(s.phase).toBe("LANCE_PUNTO");
    s = must(s, { type: "LANCE_ENVIDO", seat: 2, amount: 2 });
    s = must(s, { type: "LANCE_NO_QUIERO", seat: 3 });
    s = must(s, { type: "LANCE_NO_QUIERO", seat: 1 });

    expect(s.phase).toBe("HAND_SHOWDOWN");
    const puntoStep = s.hand?.showdown?.steps.find((st) => st.lance === "PUNTO");
    expect(puntoStep).toMatchObject({ winningTeam: "TEAM_A", pointsAwarded: 2 });
  });

  it("ensures Bot discards at least 1 card even with 4 Kings and handles showdown fallback", () => {
    const fourKings = h(12, 3, 12, 3);
    const discards = selectBotDiscards(fourKings, DEFAULT_ROOM_RULES);
    expect(discards).toHaveLength(1);

    const fallback = chooseBotActionFromView({
      config: DEFAULT_ROOM_RULES,
      phase: "HAND_SHOWDOWN",
      scores: { TEAM_A: 10, TEAM_B: 10 },
      seat: 0,
      myHand: fourKings,
      currentBetting: null,
      decisionSeed: 1,
    });
    expect(fallback).toEqual({ type: "CONTINUE_AFTER_SHOWDOWN" });
  });
});
