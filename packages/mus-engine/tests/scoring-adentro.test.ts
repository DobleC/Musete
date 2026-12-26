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

function setHandsAndScores(
  state: MatchState,
  hands: SeatMap<PlayerHand>,
  scores: { TEAM_A: number; TEAM_B: number }
): MatchState {
  return {
    ...state,
    scores,
    hand: {
      ...state.hand!,
      hands,
    },
  };
}

function must(state: MatchState, action: Parameters<typeof applyGameAction>[1]): MatchState {
  const res = applyGameAction(state, action);
  if (!res.ok) throw new Error(`${res.errorCode}: ${res.message}`);
  return res.state;
}

describe("Sacred Settlement Order, 'Estar Adentro' & Signals", () => {
  it("stops counting immediately at 40 ('Adentro') in Grande before rival collects Pares & 31", () => {
    let s = must(createMatch({ initialManoSeat: 0, rngSeed: 1337 }), { type: "START_MATCH" });
    // TEAM_A is at 39 stones (1 away from winning!). TEAM_B is at 38 stones with monster Chica, Duples & 31!
    s = setHandsAndScores(
      s,
      {
        0: h(12, 3, 11, 7),  // TEAM_A: wins Grande! (No Pares except 12+3 = Par, sum=40)
        1: h(1, 2, 1, 2),    // TEAM_B: wins Chica + Duples of Aces + Punto 4
        2: h(10, 7, 6, 5),   // TEAM_A: 28
        3: h(12, 11, 10, 1), // TEAM_B: 31!
      },
      { TEAM_A: 39, TEAM_B: 38 }
    );

    s = must(s, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });

    // Everyone passes Grande & Chica
    for (const seat of [0, 1, 2, 3] as const) s = must(s, { type: "LANCE_PASO", seat });
    for (const seat of [0, 1, 2, 3] as const) s = must(s, { type: "LANCE_PASO", seat });
    // Pass Pares (eligible: 0 and 1)
    s = must(s, { type: "LANCE_PASO", seat: 0 });
    s = must(s, { type: "LANCE_PASO", seat: 1 });
    // Pass Juego (eligible: 0 and 3)
    s = must(s, { type: "LANCE_PASO", seat: 0 });
    s = must(s, { type: "LANCE_PASO", seat: 3 });

    expect(s.phase).toBe("HAND_SHOWDOWN");
    // Grande settles FIRST -> TEAM_A reaches 40 and closes the game BEFORE Chica/Pares/Juego!
    expect(s.scores).toEqual({ TEAM_A: 40, TEAM_B: 38 });
    expect(s.gamesWon.TEAM_A).toBe(1);
    expect(s.hand?.showdown?.steps).toHaveLength(1);
    expect(s.hand?.showdown?.steps[0]).toMatchObject({
      lance: "GRANDE",
      winningTeam: "TEAM_A",
      gameClosedHere: true,
    });
  });

  it("closes the game immediately on a mid-hand Dejada without revealing hidden hands (best of 3 and best of 5)", () => {
    let s = must(createMatch({ initialManoSeat: 0, rngSeed: 1337 }), { type: "START_MATCH" });
    s = { ...s, scores: { TEAM_A: 39, TEAM_B: 10 }, gamesWon: { TEAM_A: 1, TEAM_B: 0 } };

    s = must(s, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    s = must(s, { type: "LANCE_ENVIDO", seat: 0, amount: 2 });
    s = must(s, { type: "LANCE_NO_QUIERO", seat: 1 });
    s = must(s, { type: "LANCE_NO_QUIERO", seat: 3 });

    // Immediate game & Vaca win (2nd game in best-of-3)! Cards remain private (revealedHands === null)
    expect(s.phase).toBe("GAME_FINISHED");
    expect(s.scores.TEAM_A).toBe(40);
    expect(s.gamesWon.TEAM_A).toBe(2);
    expect(s.vacasWon?.TEAM_A).toBe(1);
    expect(s.matchWinnerTeam).toBe("TEAM_A");
    expect(s.hand?.showdown?.revealedHands).toBeNull();

    // Continue after vaca win starts the next vaca (game 1, hand 1, corrido & no signals when enabled)
    s = must(s, { type: "CONTINUE_AFTER_SHOWDOWN" });
    expect(s.phase).toBe("SPEAK_MUS");
    expect(s.gameNumber).toBe(1);
    expect(s.hand?.handNumber).toBe(1);
    expect(s.scores).toEqual({ TEAM_A: 0, TEAM_B: 0 });
    expect(s.gamesWon).toEqual({ TEAM_A: 0, TEAM_B: 0 });
    expect(s.vacasWon).toEqual({ TEAM_A: 1, TEAM_B: 0 });
    expect(s.matchWinnerTeam).toBeNull();
    expect(s.hand?.musCorridoActive).toBe(true);
    expect(s.hand?.signalsProhibited).toBe(true);

    // When enableMusCorridoFirstHand is false, starting the next vaca skips corrido & allows signals
    const noCorridoFinished: MatchState = {
      ...s,
      config: { ...s.config, enableMusCorridoFirstHand: false, signalsMode: "DIGITAL_TACTIL" },
      phase: "HAND_SHOWDOWN",
      scores: { TEAM_A: 40, TEAM_B: 12 },
      gamesWon: { TEAM_A: 2, TEAM_B: 0 },
      vacasWon: { TEAM_A: 2, TEAM_B: 0 },
      matchWinnerTeam: "TEAM_A",
    };
    const nextVacaNoCorrido = must(noCorridoFinished, { type: "CONTINUE_AFTER_SHOWDOWN" });
    expect(nextVacaNoCorrido.phase).toBe("SPEAK_MUS");
    expect(nextVacaNoCorrido.vacasWon).toEqual({ TEAM_A: 2, TEAM_B: 0 });
    expect(nextVacaNoCorrido.hand?.musCorridoActive).toBe(false);
    expect(nextVacaNoCorrido.hand?.signalsProhibited).toBe(false);

    // In best-of-5 (gamesPerVaca: 5), winning 2nd game continues to Game 3, and 3rd game wins the Vaca
    let s5 = must(createMatch({ initialManoSeat: 0, rngSeed: 1337, config: { gamesPerVaca: 5 } }), { type: "START_MATCH" });
    s5 = { ...s5, scores: { TEAM_A: 39, TEAM_B: 10 }, gamesWon: { TEAM_A: 1, TEAM_B: 0 } };
    s5 = must(s5, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    s5 = must(s5, { type: "LANCE_ENVIDO", seat: 0, amount: 2 });
    s5 = must(s5, { type: "LANCE_NO_QUIERO", seat: 1 });
    s5 = must(s5, { type: "LANCE_NO_QUIERO", seat: 3 });
    expect(s5.gamesWon.TEAM_A).toBe(2);
    expect(s5.vacasWon?.TEAM_A).toBe(0);
    expect(s5.matchWinnerTeam).toBeNull();
  });

  it("settles Punto lance (both Pass and Dejada) and enforces Signal mode rules", () => {
    // 1. Signals blocked in default PRESENCIAL_FISICO mode
    const physicalMatch = must(createMatch({ rngSeed: 1337 }), { type: "START_MATCH" });
    expect(
      applyGameAction(physicalMatch, {
        type: "EMIT_SIGNAL",
        seat: 0,
        signal: "DOS_REYES",
      })
    ).toMatchObject({ ok: false, errorCode: "SIGNALS_DISABLED" });

    // 2. Signals enabled in DIGITAL_TACTIL mode (outside Mus Corrido) + opponent interception
    let s = must(
      createMatch({
        config: { signalsMode: "DIGITAL_TACTIL", enableMusCorridoFirstHand: false },
        initialManoSeat: 0,
        rngSeed: 1337,
      }),
      { type: "START_MATCH" }
    );
    s = setHandsAndScores(
      s,
      {
        0: h(12, 10, 6, 4), // 30 al Punto, sin pares ni juego
        1: h(10, 7, 6, 4), // 27
        2: h(10, 6, 5, 4), // 25
        3: h(7, 6, 5, 4),  // 22
      },
      { TEAM_A: 0, TEAM_B: 0 }
    );

    expect(
      applyGameAction(s, { type: "EMIT_SIGNAL", seat: 0, signal: "TREINTA_Y_UNA" })
    ).toMatchObject({ ok: false, errorCode: "UNTRUTHFUL_SIGNAL" });
    s = must(s, { type: "EMIT_SIGNAL", seat: 0, signal: "TREINTA_PUNTO" });
    // Partner cannot intercept own team's signal
    expect(applyGameAction(s, { type: "INTERCEPT_SIGNAL", seat: 2 })).toMatchObject({
      ok: false,
      errorCode: "CANNOT_INTERCEPT_OWN_TEAM",
    });
    // Opponent Seat 1 intercepts!
    s = must(s, { type: "INTERCEPT_SIGNAL", seat: 1 });
    expect(s.lastSignal?.interceptedBySeat).toBe(1);

    // Play through to Punto with accepted bet
    s = must(s, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    for (const seat of [0, 1, 2, 3] as const) s = must(s, { type: "LANCE_PASO", seat });
    for (const seat of [0, 1, 2, 3] as const) s = must(s, { type: "LANCE_PASO", seat });

    // Nobody has Pares and nobody has Juego -> jumps directly to LANCE_PUNTO!
    expect(s.phase).toBe("LANCE_PUNTO");
    s = must(s, { type: "LANCE_ENVIDO", seat: 0, amount: 3 });
    s = must(s, { type: "LANCE_QUIERO", seat: 1 });

    expect(s.phase).toBe("HAND_SHOWDOWN");
    const puntoStep = s.hand?.showdown?.steps.find((st) => st.lance === "PUNTO");
    expect(puntoStep).toMatchObject({
      winningTeam: "TEAM_A",
      pointsAwarded: 4, // 3 bet + 1 Punto
    });
  });
});
