import { describe, expect, it } from "vitest";
import {
  applyGameAction,
  createMatch,
  type Card,
  type MatchState,
  type MusFaceValue,
  type PlayerHand,
  type SeatMap,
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
  return [
    card("oros", v1),
    card("copas", v2),
    card("espadas", v3),
    card("bastos", v4),
  ];
}

function withInjectedHands(
  state: MatchState,
  hands: SeatMap<PlayerHand>
): MatchState {
  if (!state.hand) throw new Error("Expected active hand");
  return {
    ...state,
    hand: {
      ...state.hand,
      hands,
    },
  };
}

function mustApply(state: MatchState, action: Parameters<typeof applyGameAction>[1]): MatchState {
  const res = applyGameAction(state, action);
  if (!res.ok) {
    throw new Error(`Unexpected engine error: ${res.errorCode} - ${res.message}`);
  }
  return res.state;
}

describe("Mus Phase, Discard Validation & Betting / Órdago Machine", () => {
  it("handles Mus Corrido on first hand: cutter becomes Mano", () => {
    let s = createMatch({
      config: { enableMusCorridoFirstHand: true },
      initialManoSeat: 0,
      rngSeed: 1337,
    });
    s = mustApply(s, { type: "START_MATCH" });
    expect(s.phase).toBe("SPEAK_MUS");

    // Seat 0 and Seat 1 say MUS; Seat 2 cuts Mus -> Seat 2 becomes Mano!
    s = mustApply(s, { type: "SPEAK_MUS", seat: 0, decision: "MUS" });
    s = mustApply(s, { type: "SPEAK_MUS", seat: 1, decision: "MUS" });
    s = mustApply(s, { type: "SPEAK_MUS", seat: 2, decision: "CORTAR_MUS" });

    expect(s.phase).toBe("LANCE_GRANDE");
    expect(s.hand?.manoSeat).toBe(2);
    expect(s.hand?.activeSeat).toBe(2);
  });

  it("validates discard errors and completes full-table discard cleanly", () => {
    let s = mustApply(createMatch({ rngSeed: 99 }), { type: "START_MATCH" });

    // Out of turn error
    expect(applyGameAction(s, { type: "SPEAK_MUS", seat: 2, decision: "MUS" })).toMatchObject({
      ok: false,
      errorCode: "NOT_PLAYERS_TURN",
    });

    s = mustApply(s, { type: "SPEAK_MUS", seat: 0, decision: "MUS" });
    s = mustApply(s, { type: "SPEAK_MUS", seat: 1, decision: "MUS" });
    s = mustApply(s, { type: "SPEAK_MUS", seat: 2, decision: "MUS" });
    s = mustApply(s, { type: "SPEAK_MUS", seat: 3, decision: "MUS" });
    expect(s.phase).toBe("DISCARD");

    // Invalid empty discard
    expect(applyGameAction(s, { type: "SUBMIT_DISCARD", seat: 0, cardIds: [] })).toMatchObject({
      ok: false,
      errorCode: "INVALID_DISCARD_COUNT",
    });

    // Duplicate card ID
    const firstCardId = s.hand!.hands[0][0].id;
    expect(
      applyGameAction(s, {
        type: "SUBMIT_DISCARD",
        seat: 0,
        cardIds: [firstCardId, firstCardId],
      })
    ).toMatchObject({
      ok: false,
      errorCode: "DUPLICATE_DISCARD_CARD",
    });

    // Card not in hand
    const rivalCardId = s.hand!.hands[1][0].id;
    expect(
      applyGameAction(s, {
        type: "SUBMIT_DISCARD",
        seat: 0,
        cardIds: [rivalCardId],
      })
    ).toMatchObject({
      ok: false,
      errorCode: "CARD_NOT_IN_HAND",
    });

    // Valid discards for all 4 seats
    for (const seat of [0, 1, 2, 3] as const) {
      const c0 = s.hand!.hands[seat][0].id;
      const c1 = s.hand!.hands[seat][1].id;
      s = mustApply(s, { type: "SUBMIT_DISCARD", seat, cardIds: [c0, c1] });
    }
    expect(s.phase).toBe("SPEAK_MUS");
    expect(s.hand?.previousDiscards).toHaveLength(8);
  });

  it("handles Envido -> partner defense -> Reenvido -> Dejada awarding previousCommittedBet", () => {
    let s = mustApply(createMatch({ initialManoSeat: 0, rngSeed: 1337 }), { type: "START_MATCH" });
    s = mustApply(s, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    expect(s.phase).toBe("LANCE_GRANDE");

    // Seat 0 (TEAM_A) envida 4
    s = mustApply(s, { type: "LANCE_ENVIDO", seat: 0, amount: 4 });
    expect(s.hand?.activeSeat).toBe(1);

    // Seat 1 (TEAM_B) says NO_QUIERO -> must consult partner Seat 3!
    s = mustApply(s, { type: "LANCE_NO_QUIERO", seat: 1 });
    expect(s.hand?.activeSeat).toBe(3);

    // Partner Seat 3 (TEAM_B) defends and launches REENVIDO of 5!
    s = mustApply(s, { type: "LANCE_REENVIDO", seat: 3, amount: 5 });
    expect(s.hand?.currentBetting?.previousCommittedBet).toBe(4);
    expect(s.hand?.currentBetting?.currentOffer).toBe(5);
    expect(s.hand?.activeSeat).toBe(0);

    // Both TEAM_A seats (0 and 2) say NO_QUIERO -> TEAM_B collects previousCommittedBet (4) immediately!
    s = mustApply(s, { type: "LANCE_NO_QUIERO", seat: 0 });
    expect(s.hand?.activeSeat).toBe(2);
    s = mustApply(s, { type: "LANCE_NO_QUIERO", seat: 2 });

    expect(s.scores.TEAM_B).toBe(4);
    expect(s.phase).toBe("LANCE_CHICA");
  });

  it("awards bluffing team their own Pares intrinsic value when rivals fold stronger Pares", () => {
    let s = mustApply(createMatch({ initialManoSeat: 0, rngSeed: 1337 }), { type: "START_MATCH" });
    s = withInjectedHands(s, {
      0: hand(5, 5, 6, 7),    // TEAM_A: simple Par (1 pt), sum=23
      1: hand(12, 3, 12, 3),  // TEAM_B: Duples of Kings (3 pts!), sum=40
      2: hand(4, 6, 7, 10),   // TEAM_A: no Pares, sum=27
      3: hand(4, 5, 6, 10),   // TEAM_B: no Pares, sum=25
    });

    s = mustApply(s, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });

    // Pass Grande & Chica
    for (const seat of [0, 1, 2, 3] as const) {
      s = mustApply(s, { type: "LANCE_PASO", seat });
    }
    for (const seat of [0, 1, 2, 3] as const) {
      s = mustApply(s, { type: "LANCE_PASO", seat });
    }

    // Now in LANCE_PARES (eligible: Seat 0 and Seat 1)
    expect(s.phase).toBe("LANCE_PARES");
    expect(s.hand?.currentBetting?.eligibleSeats).toEqual([0, 1]);

    // Seat 0 bluffs ENVIDO 10; Seat 1 (only eligible on TEAM_B) folds NO_QUIERO!
    s = mustApply(s, { type: "LANCE_ENVIDO", seat: 0, amount: 10 });
    s = mustApply(s, { type: "LANCE_NO_QUIERO", seat: 1 });

    // Only Seat 1 had Juego (40), so Juego is UNCONTESTED and hand goes straight to HAND_SHOWDOWN!
    expect(s.phase).toBe("HAND_SHOWDOWN");

    const paresStep = s.hand?.showdown?.steps.find((st) => st.lance === "PARES");
    // TEAM_A collects 1 intrinsic pt for Seat 0's Par + 1 immediate dejada = 2 total in showdown step!
    expect(paresStep).toMatchObject({
      winningTeam: "TEAM_A",
      pointsAwarded: 2,
      reason: "No se quiso (+1) + Pares (1)",
    });

    // Also verify responder order is strictly to the right of the bettor regardless of Mano:
    let sCut2 = mustApply(createMatch({ config: { enableMusCorridoFirstHand: true }, rngSeed: 1337 }), { type: "START_MATCH" });
    sCut2 = mustApply(sCut2, { type: "SPEAK_MUS", seat: 0, decision: "MUS" });
    sCut2 = mustApply(sCut2, { type: "SPEAK_MUS", seat: 1, decision: "CORTAR_MUS" }); // Mano = 1
    sCut2 = mustApply(sCut2, { type: "LANCE_PASO", seat: 1 });
    // Seat 2 (to 1's right) bets Envido 2 -> Seat 3 (to 2's right!) must speak first, NOT Seat 1!
    sCut2 = mustApply(sCut2, { type: "LANCE_ENVIDO", seat: 2, amount: 2 });
    expect(sCut2.hand?.activeSeat).toBe(3);
    // Seat 3 raises Reenvido 4 -> Seat 0 (to 3's right!) must speak first, NOT Seat 2!
    sCut2 = mustApply(sCut2, { type: "LANCE_REENVIDO", seat: 3, amount: 4 });
    expect(sCut2.hand?.activeSeat).toBe(0);
  });

  it("resolves Órdago + Quiero immediately into ORDAGO_SHOWDOWN", () => {
    let s = mustApply(createMatch({ initialManoSeat: 0, rngSeed: 1337 }), { type: "START_MATCH" });
    s = withInjectedHands(s, {
      0: hand(12, 3, 12, 11), // TEAM_A best Grande
      1: hand(12, 11, 10, 7),
      2: hand(1, 2, 4, 5),
      3: hand(1, 2, 4, 6),
    });

    s = mustApply(s, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    s = mustApply(s, { type: "LANCE_ORDAGO", seat: 0 });
    expect(s.hand?.activeSeat).toBe(1);

    // Cannot launch another Ordago on top of Ordago
    expect(applyGameAction(s, { type: "LANCE_ORDAGO", seat: 1 })).toMatchObject({
      ok: false,
      errorCode: "INVALID_PHASE",
    });

    s = mustApply(s, { type: "LANCE_QUIERO", seat: 1 });
    expect(s.phase).toBe("ORDAGO_SHOWDOWN");
    expect(s.scores.TEAM_A).toBe(40);
    expect(s.gamesWon.TEAM_A).toBe(1);
    expect(s.hand?.showdown?.revealedHands).not.toBeNull();

    // Advance to Game 2
    s = mustApply(s, { type: "CONTINUE_AFTER_SHOWDOWN" });
    expect(s.phase).toBe("SPEAK_MUS");
    expect(s.gameNumber).toBe(2);
    expect(s.scores).toEqual({ TEAM_A: 0, TEAM_B: 0 });
  });

  it("distinguishes declined Órdago from declined Reenvido in settlement reasons", () => {
    let s = mustApply(createMatch({ initialManoSeat: 0, rngSeed: 1337 }), { type: "START_MATCH" });
    s = mustApply(s, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });

    // Grande: Seat 0 envida 4, Seat 1 launches ORDAGO, TEAM_A (0 & 2) decline -> "Órdago no querido (+4)"
    s = mustApply(s, { type: "LANCE_ENVIDO", seat: 0, amount: 4 });
    s = mustApply(s, { type: "LANCE_ORDAGO", seat: 1 });
    s = mustApply(s, { type: "LANCE_NO_QUIERO", seat: 2 });
    s = mustApply(s, { type: "LANCE_NO_QUIERO", seat: 0 });
    expect(s.hand?.completedLances.GRANDE).toMatchObject({
      resolution: "DEJADA",
      dejadaPointsAwarded: 4,
      dejadaWasOrdago: true,
    });

    // Chica: Seat 0 envida 3, Seat 1 raises Reenvido 5, TEAM_A (2 & 0) decline -> "Reenvite no querido (+3)"
    s = mustApply(s, { type: "LANCE_ENVIDO", seat: 0, amount: 3 });
    s = mustApply(s, { type: "LANCE_REENVIDO", seat: 1, amount: 5 });
    s = mustApply(s, { type: "LANCE_NO_QUIERO", seat: 2 });
    s = mustApply(s, { type: "LANCE_NO_QUIERO", seat: 0 });
    expect(s.hand?.completedLances.CHICA).toMatchObject({
      resolution: "DEJADA",
      dejadaPointsAwarded: 3,
    });

    while (s.phase !== "HAND_SHOWDOWN" && s.hand?.activeSeat !== null && s.hand?.activeSeat !== undefined) {
      s = mustApply(s, { type: "LANCE_PASO", seat: s.hand.activeSeat });
    }
    const grandeStep = s.hand?.showdown?.steps.find((st) => st.lance === "GRANDE");
    const chicaStep = s.hand?.showdown?.steps.find((st) => st.lance === "CHICA");
    expect(grandeStep?.reason).toBe("Órdago no querido (+4)");
    expect(chicaStep?.reason).toBe("Reenvite no querido (+3)");
  });
});
