import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROOM_RULES,
  SEATS,
  applyGameAction,
  computePhysicalAmarracos,
  createMatch,
  getSpeakingOrder,
  type MatchState,
} from "../src/index.js";

function must(state: MatchState, action: Parameters<typeof applyGameAction>[1]): MatchState {
  const res = applyGameAction(state, action);
  if (!res.ok) {
    throw new Error(`${res.errorCode}: ${res.message}`);
  }
  return res.state;
}

describe("Mandatory Initial Mus Corrido Without Signals (BUG-007) & Physical Amarracos (T-GP-1.2)", () => {
  it("activates Mus Corrido and prohibits signals by default on Game 1 Hand 1", () => {
    expect(DEFAULT_ROOM_RULES.enableMusCorridoFirstHand).toBe(true);

    const started = must(createMatch({ rngSeed: 777 }), { type: "START_MATCH" });
    expect(started.gameNumber).toBe(1);
    expect(started.hand?.handNumber).toBe(1);
    expect(started.hand?.musCorridoActive).toBe(true);
    expect(started.hand?.signalsProhibited).toBe(true);
    expect(started.hand?.discardRoundCount).toBe(0);
  });

  it("tracks multiple corrido discard rounds (0 -> 1 -> 2) until Seat 3 cuts and becomes Mano (Seat 2 Postre)", () => {
    let s = must(createMatch({ rngSeed: 888, initialManoSeat: 0 }), { type: "START_MATCH" });

    // Round 1 of Mus Corrido (manoSeat = 0) -> all 4 say MUS and discard 1 card
    for (const seat of getSpeakingOrder(s.hand!.manoSeat)) {
      s = must(s, { type: "SPEAK_MUS", seat, decision: "MUS" });
    }
    for (const seat of SEATS) {
      s = must(s, { type: "SUBMIT_DISCARD", seat, cardIds: [s.hand!.hands[seat][0].id] });
    }
    expect(s.hand?.discardRoundCount).toBe(1);
    expect(s.hand?.manoSeat).toBe(1);
    expect(s.hand?.musCorridoActive).toBe(true);
    expect(s.hand?.signalsProhibited).toBe(true);

    // Round 2 of Mus Corrido (manoSeat rotated 0 -> 1) -> all 4 say MUS and discard 1 card
    for (const seat of getSpeakingOrder(s.hand!.manoSeat)) {
      s = must(s, { type: "SPEAK_MUS", seat, decision: "MUS" });
    }
    for (const seat of SEATS) {
      s = must(s, { type: "SUBMIT_DISCARD", seat, cardIds: [s.hand!.hands[seat][0].id] });
    }
    expect(s.hand?.discardRoundCount).toBe(2);
    expect(s.hand?.manoSeat).toBe(2);
    expect(s.hand?.musCorridoActive).toBe(true);

    // Round 3 starts at Seat 2: Seat 2 says MUS; Seat 3 cuts Mus!
    s = must(s, { type: "SPEAK_MUS", seat: 2, decision: "MUS" });
    s = must(s, { type: "SPEAK_MUS", seat: 3, decision: "CORTAR_MUS" });

    expect(s.phase).toBe("LANCE_GRANDE");
    expect(s.hand?.manoSeat).toBe(3);
    expect(s.hand?.musCorridoActive).toBe(false);
    expect(s.hand?.signalsProhibited).toBe(true);

    // Speaking order is [3, 0, 1, 2]: Seat 3 is Mano and Seat 2 ((3+3)%4) is Postre
    const order = getSpeakingOrder(s.hand!.manoSeat);
    expect(order).toEqual([3, 0, 1, 2]);
    expect(order[3]).toBe(2);
    expect(s.hand?.activeSeat).toBe(3);
  });

  it("rejects EMIT_SIGNAL with SIGNALS_PROHIBITED_MUS_CORRIDO throughout Hand 1 and allows it in Hand 2", () => {
    let s = must(
      createMatch({ rngSeed: 1010, config: { signalsMode: "DIGITAL_TACTIL" } }),
      { type: "START_MATCH" }
    );

    // 1. Rejected before cutting in SPEAK_MUS
    expect(
      applyGameAction(s, { type: "EMIT_SIGNAL", seat: 0, signal: "DOS_REYES" })
    ).toEqual({
      ok: false,
      errorCode: "SIGNALS_PROHIBITED_MUS_CORRIDO",
      message: "Sin señas en mano de mus corrido",
    });

    // 2. Seat 1 cuts Mus -> still Hand 1, so signals remain prohibited during lances!
    s = must(s, { type: "SPEAK_MUS", seat: 0, decision: "MUS" });
    s = must(s, { type: "SPEAK_MUS", seat: 1, decision: "CORTAR_MUS" });
    expect(s.phase).toBe("LANCE_GRANDE");
    expect(s.hand?.musCorridoActive).toBe(false);
    expect(s.hand?.signalsProhibited).toBe(true);

    expect(
      applyGameAction(s, { type: "EMIT_SIGNAL", seat: 1, signal: "TREINTA_Y_UNA" })
    ).toMatchObject({
      ok: false,
      errorCode: "SIGNALS_PROHIBITED_MUS_CORRIDO",
    });

    // Finish Hand 1 in Paso
    while (s.phase !== "HAND_SHOWDOWN") {
      s = must(s, { type: "LANCE_PASO", seat: s.hand!.activeSeat! });
    }

    // 3. Advance to Hand 2 -> Mano rotates 1 -> 2, signals are now allowed!
    s = must(s, { type: "CONTINUE_AFTER_SHOWDOWN" });
    expect(s.hand?.handNumber).toBe(2);
    expect(s.hand?.manoSeat).toBe(2);
    expect(s.hand?.musCorridoActive).toBe(false);
    expect(s.hand?.signalsProhibited).toBe(false);

    s = {
      ...s,
      hand: {
        ...s.hand!,
        hands: {
          ...s.hand!.hands,
          2: [
            { id: "oros_12", suit: "oros", faceValue: 12 },
            { id: "copas_3", suit: "copas", faceValue: 3 },
            { id: "espadas_7", suit: "espadas", faceValue: 7 },
            { id: "bastos_4", suit: "bastos", faceValue: 4 },
          ],
        },
      },
    };
    expect(
      applyGameAction(s, { type: "EMIT_SIGNAL", seat: 2, signal: "TRES_REYES" })
    ).toMatchObject({ ok: false, errorCode: "UNTRUTHFUL_SIGNAL" });
    s = must(s, { type: "EMIT_SIGNAL", seat: 2, signal: "DOS_REYES" });
    expect(s.lastSignal?.signal).toBe("DOS_REYES");
  });

  it("rotates Mano naturally from hand.manoSeat into Game 2 without restarting Mus Corrido", () => {
    let s = must(
      createMatch({ rngSeed: 2026, config: { signalsMode: "DIGITAL_TACTIL" } }),
      { type: "START_MATCH" }
    );

    // Game 1 Hand 1: Seat 2 cuts -> Mano = 2
    s = must(s, { type: "SPEAK_MUS", seat: 0, decision: "MUS" });
    s = must(s, { type: "SPEAK_MUS", seat: 1, decision: "MUS" });
    s = must(s, { type: "SPEAK_MUS", seat: 2, decision: "CORTAR_MUS" });
    while (s.phase !== "HAND_SHOWDOWN") {
      s = must(s, { type: "LANCE_PASO", seat: s.hand!.activeSeat! });
    }

    // Game 1 Hand 2: Mano rotates 2 -> 3; close Game 1 via accepted Órdago
    s = must(s, { type: "CONTINUE_AFTER_SHOWDOWN" });
    expect(s.hand?.manoSeat).toBe(3);
    s = must(s, { type: "SPEAK_MUS", seat: 3, decision: "CORTAR_MUS" });
    s = must(s, { type: "LANCE_ORDAGO", seat: 3 });
    s = must(s, { type: "LANCE_QUIERO", seat: 0 });
    expect(s.phase).toBe("ORDAGO_SHOWDOWN");

    // Transition to Game 2 Hand 1 of the SAME Vaca -> Mano rotates 3 -> 0, NO Mus Corrido!
    s = must(s, { type: "CONTINUE_AFTER_SHOWDOWN" });
    expect(s.gameNumber).toBe(2);
    expect(s.hand?.handNumber).toBe(1);
    expect(s.hand?.manoSeat).toBe(0);
    expect(s.hand?.musCorridoActive).toBe(false);
    expect(s.hand?.signalsProhibited).toBe(false);
    s = {
      ...s,
      hand: {
        ...s.hand!,
        hands: {
          ...s.hand!.hands,
          0: [
            { id: "oros_7", suit: "oros", faceValue: 7 },
            { id: "copas_7", suit: "copas", faceValue: 7 },
            { id: "espadas_7", suit: "espadas", faceValue: 7 },
            { id: "bastos_4", suit: "bastos", faceValue: 4 },
          ],
        },
      },
    };
    expect(applyGameAction(s, { type: "EMIT_SIGNAL", seat: 0, signal: "MEDIAS" }).ok).toBe(true);
  });

  it("computes physical amarracos (5s in seats 0/1, 1s in seats 2/3, and 'Para salirse' withdrawal) for 40 and 30", () => {
    // Target 40: 0, 14, 34, 35, 38, 40
    const s0 = computePhysicalAmarracos({ TEAM_A: 0, TEAM_B: 14 }, 40);
    expect(s0.teams.TEAM_A).toMatchObject({
      amarracosCount: 0,
      piedrasCount: 0,
      paraSalirse: false,
      amarracosWithdrawn: false,
      remainingToWin: 40,
    });
    expect(s0.seats[0]).toMatchObject({ role: "AMARRACOS_5", unitValue: 5, count: 0 });
    expect(s0.seats[2]).toMatchObject({ role: "PIEDRAS_1", unitValue: 1, count: 0 });
    expect(s0.seats[1]).toMatchObject({ role: "AMARRACOS_5", unitValue: 5, count: 2 });
    expect(s0.seats[3]).toMatchObject({ role: "PIEDRAS_1", unitValue: 1, count: 4 });

    const s34vs35 = computePhysicalAmarracos({ TEAM_A: 34, TEAM_B: 35 }, 40);
    expect(s34vs35.teams.TEAM_A).toMatchObject({
      amarracosCount: 6,
      piedrasCount: 4,
      paraSalirse: false,
      amarracosWithdrawn: false,
      remainingToWin: 6,
    });
    expect(s34vs35.teams.TEAM_B).toMatchObject({
      amarracosCount: 0,
      piedrasCount: 0,
      paraSalirse: true,
      amarracosWithdrawn: true,
      remainingToWin: 5,
    });
    expect(s34vs35.seats[1].count).toBe(0);
    expect(s34vs35.seats[3].count).toBe(0);

    const s38vs40 = computePhysicalAmarracos({ TEAM_A: 38, TEAM_B: 40 }, 40);
    expect(s38vs40.teams.TEAM_A).toMatchObject({
      amarracosCount: 0,
      piedrasCount: 3,
      paraSalirse: true,
      amarracosWithdrawn: true,
      remainingToWin: 2,
    });
    expect(s38vs40.seats[0].count).toBe(0);
    expect(s38vs40.seats[2].count).toBe(3);
    expect(s38vs40.teams.TEAM_B).toMatchObject({
      amarracosCount: 8,
      piedrasCount: 0,
      paraSalirse: false,
      amarracosWithdrawn: false,
      remainingToWin: 0,
    });

    // Target 30: 24, 25, 29, 30
    const t30a = computePhysicalAmarracos({ TEAM_A: 24, TEAM_B: 25 }, 30);
    expect(t30a.teams.TEAM_A).toMatchObject({
      amarracosCount: 4,
      piedrasCount: 4,
      paraSalirse: false,
      remainingToWin: 6,
    });
    expect(t30a.teams.TEAM_B).toMatchObject({
      amarracosCount: 0,
      piedrasCount: 0,
      paraSalirse: true,
      amarracosWithdrawn: true,
      remainingToWin: 5,
    });

    const t30b = computePhysicalAmarracos({ TEAM_A: 29, TEAM_B: 30 }, 30);
    expect(t30b.teams.TEAM_A).toMatchObject({
      amarracosCount: 0,
      piedrasCount: 4,
      paraSalirse: true,
      amarracosWithdrawn: true,
      remainingToWin: 1,
    });
    expect(t30b.teams.TEAM_B).toMatchObject({
      amarracosCount: 6,
      piedrasCount: 0,
      paraSalirse: false,
      remainingToWin: 0,
    });
  });
});
