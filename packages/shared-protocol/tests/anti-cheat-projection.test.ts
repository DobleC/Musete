import { describe, expect, it } from "vitest";
import {
  SEATS,
  applyGameAction,
  createMatch,
  type MatchState,
  type SeatIndex,
} from "@musete/mus-engine";
import {
  PublicPlayerViewSchema,
  ServerMessageSchema,
  projectPlayerView,
  sanitizeEventsForSeat,
} from "../src/index.js";

function must(state: MatchState, action: Parameters<typeof applyGameAction>[1]): MatchState {
  const res = applyGameAction(state, action);
  if (!res.ok) throw new Error(`${res.errorCode}: ${res.message}`);
  return res.state;
}

function assertZeroHiddenCardLeaks(state: MatchState): void {
  const hand = state.hand;
  if (!hand) return;

  for (const viewer of SEATS) {
    const view = projectPlayerView(state, viewer);
    expect(PublicPlayerViewSchema.safeParse(view).success).toBe(true);

    const serialized = JSON.stringify(view);

    // 1. RNG seed must NEVER appear as a property
    expect("rngSeed" in view).toBe(false);

    // 2. None of the drawPile or previousDiscards card IDs may appear anywhere in JSON
    for (const hiddenCard of [...hand.drawPile, ...hand.previousDiscards]) {
      expect(serialized).not.toContain(`"${hiddenCard.id}"`);
    }

    // 3. None of the other 3 seats' private cards may appear anywhere in JSON
    for (const otherSeat of SEATS) {
      if (otherSeat === viewer) continue;
      for (const rivalCard of hand.hands[otherSeat]) {
        expect(serialized).not.toContain(`"${rivalCard.id}"`);
      }
    }
  }
}

describe("Anti-Cheat State Projection (projectPlayerView)", () => {
  it("never leaks deck, discards, or rival hands across SPEAK_MUS, DISCARD, and Lances", () => {
    let s = createMatch({
      rngSeed: 20261220,
      config: { signalsMode: "DIGITAL_TACTIL" },
    });

    // Lobby projection
    const lobbyView = projectPlayerView(s, 0);
    expect(lobbyView.hand).toBeNull();
    expect(PublicPlayerViewSchema.safeParse(lobbyView).success).toBe(true);

    // Deal Hand 1 -> SPEAK_MUS
    s = must(s, { type: "START_MATCH" });
    assertZeroHiddenCardLeaks(s);

    // All 4 say MUS -> DISCARD
    for (const seat of SEATS) {
      s = must(s, { type: "SPEAK_MUS", seat, decision: "MUS" });
    }
    expect(s.phase).toBe("DISCARD");

    // Seat 0 and Seat 1 place face-down discards -> Seat 2 and 3 must ONLY see counts, NOT card IDs!
    const s0Discard = s.hand!.hands[0][0].id;
    const s1DiscardA = s.hand!.hands[1][0].id;
    const s1DiscardB = s.hand!.hands[1][1].id;
    s = must(s, { type: "SUBMIT_DISCARD", seat: 0, cardIds: [s0Discard] });
    s = must(s, { type: "SUBMIT_DISCARD", seat: 1, cardIds: [s1DiscardA, s1DiscardB] });

    assertZeroHiddenCardLeaks(s);
    const viewForSeat2 = projectPlayerView(s, 2);
    expect(viewForSeat2.hand?.seatStatuses[0]).toMatchObject({
      cardCount: 3,
      pendingDiscardCount: 1,
    });
    expect(viewForSeat2.hand?.seatStatuses[1]).toMatchObject({
      cardCount: 2,
      pendingDiscardCount: 2,
    });
    expect(viewForSeat2.hand?.seatStatuses[2].cardCount).toBe(4);
    expect(viewForSeat2.hand?.myPendingDiscardIds).toBeNull();
    expect(projectPlayerView(s, 1).hand?.myHand).toHaveLength(4);

    // Seat 2 and Seat 3 finish discarding -> previousDiscards now holds 5 cards; zero may leak!
    s = must(s, { type: "SUBMIT_DISCARD", seat: 2, cardIds: [s.hand!.hands[2][0].id] });
    s = must(s, { type: "SUBMIT_DISCARD", seat: 3, cardIds: [s.hand!.hands[3][0].id] });
    expect(s.hand?.previousDiscards).toHaveLength(5);
    expect(projectPlayerView(s, 2).hand?.seatStatuses[1].cardCount).toBe(4);
    assertZeroHiddenCardLeaks(s);

    // Cut Mus -> LANCE_GRANDE (active speaker rotated 0 -> 1 in Mus Corrido)
    s = must(s, { type: "SPEAK_MUS", seat: s.hand!.activeSeat!, decision: "CORTAR_MUS" });
    assertZeroHiddenCardLeaks(s);
  });

  it("conceals un-intercepted tactile signals from opposing seats in both views and events", () => {
    let s = must(
      createMatch({
        rngSeed: 1337,
        config: { signalsMode: "DIGITAL_TACTIL", enableMusCorridoFirstHand: false },
      }),
      { type: "START_MATCH" }
    );

    s = {
      ...s,
      hand: {
        ...s.hand!,
        hands: {
          ...s.hand!.hands,
          0: [
            { id: "oros_12", suit: "oros", faceValue: 12 },
            { id: "copas_12", suit: "copas", faceValue: 12 },
            { id: "espadas_3", suit: "espadas", faceValue: 3 },
            { id: "bastos_1", suit: "bastos", faceValue: 1 },
          ],
        },
      },
    };
    const emitRes = applyGameAction(s, {
      type: "EMIT_SIGNAL",
      seat: 0,
      signal: "TREINTA_Y_UNA",
    });
    expect(emitRes.ok).toBe(true);
    if (!emitRes.ok) return;
    s = emitRes.state;

    // Partner (Seat 2, TEAM_A) sees the exact signal
    const partnerView = projectPlayerView(s, 2);
    expect(partnerView.visibleSignal).toEqual({
      fromSeat: 0,
      signal: "TREINTA_Y_UNA",
      canIntercept: false,
      interceptedBySeat: null,
    });
    expect(sanitizeEventsForSeat(emitRes.events, 2)).toHaveLength(1);

    // Opponent (Seat 1, TEAM_B) does NOT receive "TREINTA_Y_UNA" in view OR events!
    const opponentView = projectPlayerView(s, 1);
    expect(opponentView.visibleSignal).toEqual({
      fromSeat: 0,
      signal: null,
      canIntercept: true,
      interceptedBySeat: null,
    });
    expect(JSON.stringify(opponentView)).not.toContain("TREINTA_Y_UNA");
    expect(sanitizeEventsForSeat(emitRes.events, 1)).toHaveLength(0);

    // Once Opponent Seat 1 intercepts the signal, it becomes visible to everyone!
    s = must(s, { type: "INTERCEPT_SIGNAL", seat: 1 });
    expect(projectPlayerView(s, 1).visibleSignal?.signal).toBe("TREINTA_Y_UNA");
    expect(projectPlayerView(s, 3).visibleSignal?.signal).toBe("TREINTA_Y_UNA");
  });

  it("keeps hands hidden on a Dejada game win, and reveals them only in legal Showdowns", () => {
    // 1. Dejada Game Win -> cards remain hidden!
    let dejadaGame = must(createMatch({ rngSeed: 1337 }), { type: "START_MATCH" });
    dejadaGame = { ...dejadaGame, scores: { TEAM_A: 39, TEAM_B: 15 } };
    dejadaGame = must(dejadaGame, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    dejadaGame = must(dejadaGame, { type: "LANCE_ENVIDO", seat: 0, amount: 2 });
    dejadaGame = must(dejadaGame, { type: "LANCE_NO_QUIERO", seat: 1 });
    dejadaGame = must(dejadaGame, { type: "LANCE_NO_QUIERO", seat: 3 });

    expect(dejadaGame.phase).toBe("GAME_FINISHED");
    assertZeroHiddenCardLeaks(dejadaGame);

    // 2. Accepted Órdago -> ORDAGO_SHOWDOWN legally reveals all 4 hands!
    let ordagoGame = must(createMatch({ rngSeed: 1337 }), { type: "START_MATCH" });
    ordagoGame = must(ordagoGame, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    ordagoGame = must(ordagoGame, { type: "LANCE_ORDAGO", seat: 0 });
    ordagoGame = must(ordagoGame, { type: "LANCE_QUIERO", seat: 1 });

    expect(ordagoGame.phase).toBe("ORDAGO_SHOWDOWN");
    for (const seat of SEATS as readonly SeatIndex[]) {
      const view = projectPlayerView(ordagoGame, seat);
      expect(view.hand?.showdown?.revealedHands).not.toBeNull();
      const syncMsg = {
        type: "PLAYER_VIEW_SYNC" as const,
        seq: 10,
        playerView: view,
        events: [],
      };
      expect(ServerMessageSchema.safeParse(syncMsg).success).toBe(true);
    }
  });

  it("projects signalsProhibited, discardRoundCount, and physicalAmarracos accurately", () => {
    let s = must(
      createMatch({ rngSeed: 4242, config: { signalsMode: "DIGITAL_TACTIL" } }),
      { type: "START_MATCH" }
    );
    s = { ...s, scores: { TEAM_A: 37, TEAM_B: 14 } };

    const v0 = projectPlayerView(s, 0);
    expect(PublicPlayerViewSchema.safeParse(v0).success).toBe(true);
    expect(v0.hand?.musCorridoActive).toBe(true);
    expect(v0.hand?.signalsProhibited).toBe(true);
    expect(v0.hand?.discardRoundCount).toBe(0);

    expect(v0.physicalAmarracos.teams.TEAM_A).toMatchObject({
      paraSalirse: true,
      remainingToWin: 3,
      amarracosCount: 0,
      piedrasCount: 2,
      amarracosWithdrawn: true,
    });
    expect(v0.physicalAmarracos.seats[0]).toMatchObject({
      role: "AMARRACOS_5",
      count: 0,
      amarracosWithdrawn: true,
    });
    expect(v0.physicalAmarracos.seats[2]).toMatchObject({
      role: "PIEDRAS_1",
      count: 2,
      paraSalirse: true,
    });
    expect(v0.physicalAmarracos.teams.TEAM_B).toMatchObject({
      paraSalirse: false,
      amarracosCount: 2,
      piedrasCount: 4,
    });

    for (const seat of SEATS) {
      s = must(s, { type: "SPEAK_MUS", seat, decision: "MUS" });
    }
    for (const seat of SEATS) {
      s = must(s, { type: "SUBMIT_DISCARD", seat, cardIds: [s.hand!.hands[seat][0].id] });
    }
    const afterDiscardView = projectPlayerView(s, 1);
    expect(afterDiscardView.hand?.discardRoundCount).toBe(1);
    expect(afterDiscardView.hand?.musCorridoActive).toBe(true);
    expect(afterDiscardView.hand?.signalsProhibited).toBe(true);
    assertZeroHiddenCardLeaks(s);
  });
});
