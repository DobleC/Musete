import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROOM_RULES,
  SEATS,
  applyGameAction,
  chooseBotActionForSeat,
  chooseOptimalCpuBettingAction,
  computeOptimalLanceEquity,
  createMatch,
  evaluateBotLanceStrength,
  getMusSpeakingOrder,
  getSpeakingOrder,
  shouldOptimalCpuCutMus,
  type BotProfile,
  type BotTurnView,
  type Card,
  type EngineDomainEvent,
  type MatchState,
  type MusFaceValue,
  type PlayerHand,
  type SeatIndex,
  type SeatMap,
  type Suit,
} from "../src/index.js";

function c(suit: Suit, faceValue: MusFaceValue): Card {
  return { id: `${suit}_${faceValue}`, suit, faceValue };
}

function h(v1: MusFaceValue, v2: MusFaceValue, v3: MusFaceValue, v4: MusFaceValue): PlayerHand {
  return [c("oros", v1), c("copas", v2), c("espadas", v3), c("bastos", v4)];
}

function step(state: MatchState, action: Parameters<typeof applyGameAction>[1]): {
  state: MatchState;
  events: readonly EngineDomainEvent[];
} {
  const res = applyGameAction(state, action);
  if (!res.ok) throw new Error(`${res.errorCode}: ${res.message}`);
  return { state: res.state, events: res.events };
}

function enterPuntoHand(
  manoSeat: SeatIndex,
  hands: SeatMap<PlayerHand>,
  scores = { TEAM_A: 0, TEAM_B: 0 },
  targetScore: 30 | 40 = 40
): { state: MatchState; events: readonly EngineDomainEvent[] } {
  const base = step(
    createMatch({ rngSeed: 9001, initialManoSeat: manoSeat, config: { enableMusCorridoFirstHand: false, targetScore } }),
    { type: "START_MATCH" }
  ).state;
  let s: MatchState = { ...base, scores, hand: { ...base.hand!, hands } };
  s = step(s, { type: "SPEAK_MUS", seat: manoSeat, decision: "CORTAR_MUS" }).state;
  const order = getSpeakingOrder(manoSeat);
  for (const seat of order) s = step(s, { type: "LANCE_PASO", seat }).state;
  let lastEvents: readonly EngineDomainEvent[] = [];
  for (const seat of order) {
    const res = step(s, { type: "LANCE_PASO", seat });
    s = res.state;
    lastEvents = res.events;
  }
  if (s.phase === "LANCE_PARES") {
    for (const seat of s.hand!.currentBetting!.eligibleSeats) {
      const res = step(s, { type: "LANCE_PASO", seat });
      s = res.state;
      lastEvents = res.events;
    }
  }
  return { state: s, events: lastEvents };
}

describe("GP-10: Mus Speaking Order by Pairs (BUG-012) & Full Punto Lance (BUG-011)", () => {
  it("speaks Mus by pairs [M, M+2, M+1, M+3] across all 4 Mano seats and keeps [0,1,2,3] in Mus corrido", () => {
    expect(getMusSpeakingOrder(0, false)).toEqual([0, 2, 1, 3]);
    expect(getMusSpeakingOrder(1, false)).toEqual([1, 3, 2, 0]);
    expect(getMusSpeakingOrder(2, false)).toEqual([2, 0, 3, 1]);
    expect(getMusSpeakingOrder(3, false)).toEqual([3, 1, 0, 2]);
    for (const m of SEATS) expect(getMusSpeakingOrder(m, true)).toEqual(getSpeakingOrder(m));

    let corrido = step(createMatch({ rngSeed: 404, initialManoSeat: 0 }), { type: "START_MATCH" }).state;
    for (const sIdx of [0, 1, 2, 3] as const) {
      expect(corrido.hand?.activeSeat).toBe(sIdx);
      corrido = step(corrido, { type: "SPEAK_MUS", seat: sIdx, decision: "MUS" }).state;
    }
    expect(corrido.phase).toBe("DISCARD");

    for (const mano of SEATS) {
      const pairOrder = getMusSpeakingOrder(mano, false);
      let s = step(
        createMatch({ rngSeed: 500 + mano, initialManoSeat: mano, config: { enableMusCorridoFirstHand: false, enablePerete: false } }),
        { type: "START_MATCH" }
      ).state;

      // Partner of Mano (pairOrder[1]) can speak BEFORE Mano (pairOrder[0]), while rival pair is blocked
      expect(applyGameAction(s, { type: "SPEAK_MUS", seat: pairOrder[2], decision: "MUS" })).toMatchObject({
        ok: false,
        errorCode: "NOT_PLAYERS_TURN",
      });
      const partnerFirst = step(s, { type: "SPEAK_MUS", seat: pairOrder[1], decision: "MUS" }).state;
      expect(partnerFirst.hand?.activeSeat).toBe(pairOrder[0]);

      s = step(s, { type: "SPEAK_MUS", seat: pairOrder[0], decision: "MUS" }).state;
      expect(s.hand?.activeSeat).toBe(pairOrder[1]);
      expect(applyGameAction(s, { type: "SPEAK_MUS", seat: pairOrder[2], decision: "MUS" })).toMatchObject({
        ok: false,
        errorCode: "NOT_PLAYERS_TURN",
      });

      s = step(s, { type: "SPEAK_MUS", seat: pairOrder[1], decision: "MUS" }).state;
      // Once both members of Mano's pair say MUS, either member of Postre's pair (pairOrder[2] or pairOrder[3]) can speak first
      s = step(s, { type: "SPEAK_MUS", seat: pairOrder[3], decision: "MUS" }).state;
      s = step(s, { type: "SPEAK_MUS", seat: pairOrder[2], decision: "MUS" }).state;
      expect(s.phase).toBe("DISCARD");
      for (const sIdx of SEATS) {
        s = step(s, { type: "SUBMIT_DISCARD", seat: sIdx, cardIds: [s.hand!.hands[sIdx][0].id] }).state;
      }
      expect(s.phase).toBe("SPEAK_MUS");

      for (let idx = 0; idx < mano; idx++) {
        s = step(s, { type: "SPEAK_MUS", seat: pairOrder[idx]!, decision: "MUS" }).state;
      }
      const cutterSeat = pairOrder[mano]!;
      s = step(s, { type: "SPEAK_MUS", seat: cutterSeat, decision: "CORTAR_MUS" }).state;
      expect(s.phase).toBe("LANCE_GRANDE");
      expect(s.hand?.manoSeat).toBe(mano);
      expect(s.hand?.currentBetting?.eligibleSeats).toEqual(getSpeakingOrder(cutterSeat));
      expect(s.hand?.activeSeat).toBe(cutterSeat);

      // Once Grande passes in order from cutterSeat, Chica restarts at manoSeat!
      for (const seat of getSpeakingOrder(cutterSeat)) {
        s = step(s, { type: "LANCE_PASO", seat }).state;
      }
      expect(s.phase).toBe("LANCE_CHICA");
      expect(s.hand?.currentBetting?.eligibleSeats).toEqual(getSpeakingOrder(mano));
      expect(s.hand?.activeSeat).toBe(mano);
    }
  });

  it("records JUEGO as SKIPPED and settles Punto Paso x 4 with Mano tie-breaks from 30 down to 4", () => {
    const tie30Hands: SeatMap<PlayerHand> = {
      0: h(12, 11, 5, 4),
      1: h(12, 10, 6, 4),
      2: h(11, 10, 6, 4),
      3: h(10, 7, 6, 4),
    };
    const { state: sMano0, events } = enterPuntoHand(0, tie30Hands);
    expect(sMano0.phase).toBe("LANCE_PUNTO");
    expect(sMano0.hand?.completedLances.JUEGO).toEqual({
      lance: "JUEGO",
      resolution: "SKIPPED",
      committedBet: 0,
      dejadaWinnerTeam: null,
      dejadaPointsAwarded: 0,
    });
    expect(events).toContainEqual({
      type: "LANCE_OMITTED",
      lance: "JUEGO",
      reason: "NONE_ELIGIBLE",
      eligibleTeam: null,
      nextTarget: "PUNTO",
    });

    let show0 = sMano0;
    for (const seat of [0, 1, 2, 3] as const) show0 = step(show0, { type: "LANCE_PASO", seat }).state;
    expect(show0.hand?.showdown?.steps[3]).toEqual({
      lance: "PUNTO",
      winningTeam: "TEAM_B",
      winningSeat: 1,
      pointsAwarded: 1,
      reason: "En paso (+1)",
      gameClosedHere: false,
    });

    let show2 = enterPuntoHand(2, tie30Hands).state;
    for (const seat of [2, 3, 0, 1] as const) show2 = step(show2, { type: "LANCE_PASO", seat }).state;
    expect(show2.hand?.showdown?.steps[3]).toMatchObject({ lance: "PUNTO", winningTeam: "TEAM_A", winningSeat: 2, pointsAwarded: 1 });

    const min4Hands: SeatMap<PlayerHand> = { 0: h(1, 2, 1, 2), 1: h(1, 1, 2, 2), 2: h(2, 1, 2, 1), 3: h(2, 2, 1, 1) };
    let showMin = enterPuntoHand(3, min4Hands).state;
    for (const seat of [3, 0, 1, 2] as const) showMin = step(showMin, { type: "LANCE_PASO", seat }).state;
    expect(showMin.hand?.showdown?.steps[3]).toMatchObject({ lance: "PUNTO", winningTeam: "TEAM_B", winningSeat: 3, pointsAwarded: 1 });
  });

  it("settles Punto Quiero, Dejada (+1 immediate and +1 at showdown), Reenvido Dejada, Fuera cut, and Ordago", () => {
    const puntoHands: SeatMap<PlayerHand> = { 0: h(10, 7, 6, 4), 1: h(12, 10, 6, 4), 2: h(10, 6, 5, 4), 3: h(7, 6, 5, 4) };
    const basePunto = enterPuntoHand(0, puntoHands, { TEAM_A: 10, TEAM_B: 10 }).state;
    const preScores = basePunto.scores;

    let q = step(basePunto, { type: "LANCE_ENVIDO", seat: 0, amount: 4 }).state;
    q = step(q, { type: "LANCE_QUIERO", seat: 1 }).state;
    expect(q.hand?.showdown?.steps[3]).toEqual({
      lance: "PUNTO",
      winningTeam: "TEAM_B",
      winningSeat: 1,
      pointsAwarded: 5,
      reason: "Apuesta (4) + Punto (1)",
      gameClosedHere: false,
    });

    let d1 = step(basePunto, { type: "LANCE_ENVIDO", seat: 0, amount: 2 }).state;
    d1 = step(d1, { type: "LANCE_NO_QUIERO", seat: 1 }).state;
    expect(d1.hand?.activeSeat).toBe(3);
    const d1Close = step(d1, { type: "LANCE_NO_QUIERO", seat: 3 });
    expect(d1Close.events).toContainEqual({ type: "DEJADA_AWARDED", lance: "PUNTO", team: "TEAM_A", points: 1 });
    expect(d1Close.state.hand?.showdown?.steps[3]).toEqual({
      lance: "PUNTO",
      winningTeam: "TEAM_A",
      winningSeat: null,
      pointsAwarded: 2,
      reason: "No se quiso (+1) + Punto (1)",
      gameClosedHere: false,
    });
    expect(d1Close.state.scores.TEAM_A - preScores.TEAM_A).toBeGreaterThanOrEqual(2);

    let dr = step(basePunto, { type: "LANCE_ENVIDO", seat: 0, amount: 3 }).state;
    dr = step(dr, { type: "LANCE_REENVIDO", seat: 1, amount: 5 }).state;
    expect(dr.hand?.activeSeat).toBe(2);
    dr = step(dr, { type: "LANCE_NO_QUIERO", seat: 2 }).state;
    expect(dr.hand?.activeSeat).toBe(0);
    const drClose = step(dr, { type: "LANCE_NO_QUIERO", seat: 0 });
    expect(drClose.events).toContainEqual({ type: "DEJADA_AWARDED", lance: "PUNTO", team: "TEAM_B", points: 3 });
    expect(drClose.state.hand?.showdown?.steps[3]).toMatchObject({ lance: "PUNTO", winningTeam: "TEAM_B", pointsAwarded: 4, reason: "Reenvite no querido (+3) + Punto (1)" });

    let fuera = enterPuntoHand(0, puntoHands, { TEAM_A: 39, TEAM_B: 20 }, 40).state;
    fuera = step(fuera, { type: "LANCE_ENVIDO", seat: 0, amount: 2 }).state;
    fuera = step(fuera, { type: "LANCE_NO_QUIERO", seat: 1 }).state;
    fuera = step(fuera, { type: "LANCE_NO_QUIERO", seat: 3 }).state;
    expect(fuera.phase).toBe("GAME_FINISHED");
    expect(fuera.scores.TEAM_A).toBe(40);
    expect(fuera.hand?.showdown).toMatchObject({ kind: "DEJADA_GAME_WIN", revealedHands: null, gameWinnerTeam: "TEAM_A" });

    let ord = step(basePunto, { type: "LANCE_ORDAGO", seat: 0 }).state;
    ord = step(ord, { type: "LANCE_QUIERO", seat: 1 }).state;
    expect(ord.phase).toBe("ORDAGO_SHOWDOWN");
    expect(ord.scores.TEAM_B).toBe(40);
    expect(ord.hand?.showdown).toMatchObject({ kind: "ORDAGO_RESOLVED", ordagoLance: "PUNTO", gameWinnerTeam: "TEAM_B", revealedHands: puntoHands });
  });

  it("calibrates all 4 CPU profiles for Punto value, Pares conditioning, partner deference, and Mus pairs", () => {
    expect(evaluateBotLanceStrength(h(12, 10, 6, 4), "PUNTO", DEFAULT_ROOM_RULES)).toBe(0.94);
    expect(evaluateBotLanceStrength(h(12, 10, 5, 4), "PUNTO", DEFAULT_ROOM_RULES)).toBe(0.82);
    expect(evaluateBotLanceStrength(h(12, 10, 7, 1), "PUNTO", DEFAULT_ROOM_RULES)).toBe(0.70);
    expect(evaluateBotLanceStrength(h(10, 7, 6, 4), "PUNTO", DEFAULT_ROOM_RULES)).toBe(0.54);
    expect(evaluateBotLanceStrength(h(10, 6, 5, 4), "PUNTO", DEFAULT_ROOM_RULES)).toBe(0.36);
    expect(evaluateBotLanceStrength(h(7, 6, 5, 4), "PUNTO", DEFAULT_ROOM_RULES)).toBe(0.16);

    const baseView: BotTurnView = {
      config: DEFAULT_ROOM_RULES,
      phase: "LANCE_PUNTO",
      scores: { TEAM_A: 10, TEAM_B: 10 },
      seat: 0,
      manoSeat: 0,
      myHand: h(12, 11, 5, 4),
      currentBetting: null,
      decisionSeed: 17,
    };
    const eqNoPares = computeOptimalLanceEquity({ ...baseView, paresDeclarations: { 0: false, 1: false, 2: false, 3: false } }, "PUNTO").equity;
    const eqWithPares = computeOptimalLanceEquity({ ...baseView, paresDeclarations: { 0: false, 1: true, 2: false, 3: true } }, "PUNTO").equity;
    expect(eqNoPares).not.toBe(eqWithPares);

    const { state: puntoMano1 } = enterPuntoHand(1, { 0: h(12, 10, 6, 4), 1: h(12, 10, 5, 4), 2: h(10, 6, 5, 4), 3: h(7, 6, 5, 4) });
    expect(chooseBotActionForSeat(puntoMano1, 1, "OPTIMA")).toMatchObject({ type: "LANCE_ENVIDO", seat: 1 });
    const facingEnvido = step(puntoMano1, { type: "LANCE_ENVIDO", seat: 1, amount: 2 }).state;
    const profiles: readonly BotProfile[] = ["OPTIMA", "ESTANDAR", "PRUDENTE", "FAROLERO"];
    for (const prof of profiles) {
      expect(chooseBotActionForSeat(facingEnvido, 2, prof)).toEqual({ type: "LANCE_NO_QUIERO", seat: 2 });
    }
    const delegated = step(facingEnvido, { type: "LANCE_NO_QUIERO", seat: 2 }).state;
    expect(delegated.phase).toBe("LANCE_PUNTO");
    expect(delegated.hand?.activeSeat).toBe(0);

    expect(
      chooseOptimalCpuBettingAction({ ...baseView, myHand: h(10, 6, 5, 4), currentBetting: puntoMano1.hand!.currentBetting }, undefined, 0.5)
    ).toEqual({ type: "LANCE_PASO", seat: 0 });

    const musPartnerView: BotTurnView = {
      config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand: false },
      phase: "SPEAK_MUS",
      scores: { TEAM_A: 0, TEAM_B: 0 },
      seat: 2,
      manoSeat: 0,
      musCorridoActive: false,
      myHand: h(12, 10, 10, 10),
      currentBetting: null,
      decisionSeed: 9,
    };
    expect(shouldOptimalCpuCutMus(musPartnerView, undefined, 0.5)).toBe(true);
    expect(shouldOptimalCpuCutMus({ ...musPartnerView, musResponses: { 0: "MUS", 1: null, 2: null, 3: null } }, undefined, 0.5)).toBe(false);
    expect(shouldOptimalCpuCutMus({ ...musPartnerView, myHand: h(12, 3, 12, 1), musResponses: { 0: "MUS", 1: null, 2: null, 3: null } }, undefined, 0.5)).toBe(true);

    const musRivalPairView: BotTurnView = { ...musPartnerView, seat: 1, myHand: h(12, 11, 11, 11) };
    expect(shouldOptimalCpuCutMus(musRivalPairView, undefined, 0.2)).toBe(false);
    expect(shouldOptimalCpuCutMus({ ...musRivalPairView, musResponses: { 0: "MUS", 1: null, 2: "MUS", 3: null } }, undefined, 0.2)).toBe(true);
  });
});
