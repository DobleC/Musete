// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import {
  applyGameAction, createMatch, DEFAULT_ROOM_RULES,
  type Card, type EngineDomainEvent, type GameAction, type MatchState,
} from "@musete/mus-engine";
import { projectPlayerView, type LobbyState } from "@musete/shared-protocol";
import { App } from "../src/App.js";
import {
  DECLARATION_TURN_DELAY_MS, DECLARATION_VOICE_HOLD_MS,
  LANCE_OMITTED_PAUSE_MS, LANCE_TRANSITION_PAUSE_MS, NO_QUIERO_HOLD_MS, PASO_CLOSED_HOLD_MS, PERETE_BANNER_MS, QUIERO_ACCEPTED_HOLD_MS,
  computeSingleDeclarationRoundMs, scaleCenterNoticeDurationMs, scaleDurationMs,
} from "../src/presentation/presentation-timing.js";
import { useSessionStore, useUiPreferencesStore } from "../src/store/index.js";

const c = (suit: Card["suit"], faceValue: Card["faceValue"]): Card => ({
  id: `${suit}_${faceValue}`, suit, faceValue,
});

function createLobby(enableMusCorridoFirstHand = true): LobbyState {
  return {
    roomName: "Mesa Declaraciones 1-a-1", pin: "8284", hostSeat: 0,
    rules: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand },
    seats: {
      0: { kind: "HUMAN", seat: 0, displayName: "Carlos", connected: true, isHost: true },
      1: { kind: "BOT", seat: 1, displayName: "CPU Derecha", botProfile: "OPTIMA" },
      2: { kind: "HUMAN", seat: 2, displayName: "Compañero", connected: true, isHost: false },
      3: { kind: "BOT", seat: 3, displayName: "CPU Izquierda", botProfile: "ESTANDAR" },
    },
  };
}

function syncStoreState(state: MatchState, events: readonly EngineDomainEvent[]): void {
  useSessionStore.setState({
    role: "SOLO_LOCAL", assignedSeat: 0,
    lobby: createLobby(state.config.enableMusCorridoFirstHand),
    playerView: projectPlayerView(state, 0),
    recentEvents: [...events],
  });
}

function runAction(state: MatchState, action: GameAction) {
  const res = applyGameAction(state, action);
  if (!res.ok) throw new Error(res.message);
  return res;
}

describe("1-by-1 Automatic Pares & Juego Declarations & Lance Ceremony (T-UX-3)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    useUiPreferencesStore.getState().setAnimationSpeed("NORMAL");
  });

  afterEach(() => {
    cleanup();
    useSessionStore.setState({ role: "NONE", lobby: null, playerView: null, recentEvents: [], errorBanner: null });
    useUiPreferencesStore.getState().setAnimationSpeed("NORMAL");
    vi.useRealTimers();
  });

  it("visits each seat 1-by-1 with slight delay across Los Pares & El Juego and clears voices cleanly", () => {
    const started = runAction(
      createMatch({ config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand: false }, rngSeed: 5151 }),
      { type: "START_MATCH" }
    );
    const contestedHands = {
      0: [c("oros", 12), c("copas", 12), c("espadas", 11), c("bastos", 1)],
      1: [c("oros", 11), c("copas", 11), c("espadas", 10), c("bastos", 4)],
      2: [c("oros", 1), c("copas", 4), c("espadas", 6), c("bastos", 7)],
      3: [c("copas", 1), c("espadas", 4), c("bastos", 6), c("oros", 7)],
    } as const;
    const withContestedHands: MatchState = {
      ...started.state,
      hand: { ...started.state.hand!, hands: contestedHands },
    };
    syncStoreState(withContestedHands, []);
    render(<App />);

    const cut = runAction(withContestedHands, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    act(() => syncStoreState(cut.state, cut.events));
    expect(screen.getByTestId("lance-transition-plaque").textContent).toContain("La Grande");
    act(() => vi.advanceTimersByTime(LANCE_TRANSITION_PAUSE_MS + 5));
    expect(screen.queryByTestId("lance-transition-plaque")).toBeNull();

    let grandeEnd = cut;
    for (const s of [0, 1, 2, 3] as const) grandeEnd = runAction(grandeEnd.state, { type: "LANCE_PASO", seat: s });
    act(() => syncStoreState(grandeEnd.state, grandeEnd.events));
    expect(screen.getByTestId("center-transition-notice").textContent).toContain("Grande en paso");
    expect(screen.getByTestId("seat-speech-3").textContent).toBe("Paso");
    act(() => vi.advanceTimersByTime(PASO_CLOSED_HOLD_MS + 10));
    expect(screen.getByTestId("lance-transition-plaque").textContent).toContain("La Chica");
    expect(screen.queryByTestId("seat-speech-3")).toBeNull();
    act(() => vi.advanceTimersByTime(LANCE_TRANSITION_PAUSE_MS));
    expect(screen.queryByTestId("lance-transition-plaque")).toBeNull();

    let chicaEnd = grandeEnd;
    for (const s of [0, 1, 2, 3] as const) chicaEnd = runAction(chicaEnd.state, { type: "LANCE_PASO", seat: s });
    expect(chicaEnd.state.phase).toBe("LANCE_PARES");
    act(() => syncStoreState(chicaEnd.state, chicaEnd.events));

    expect(screen.getByTestId("center-transition-notice").textContent).toContain("Chica en paso");
    expect(screen.getByTestId("seat-speech-3").textContent).toBe("Paso");
    expect(screen.queryByTestId("seat-speech-0")).toBeNull();
    expect(screen.queryByTestId("seat-speech-1")).toBeNull();
    expect(screen.queryByTestId("seat-speech-2")).toBeNull();
    act(() => vi.advanceTimersByTime(PASO_CLOSED_HOLD_MS));
    expect(screen.queryByTestId("lance-transition-plaque")).toBeNull();
    expect(screen.queryByTestId("seat-speech-0")).toBeNull();

    act(() => vi.advanceTimersByTime(DECLARATION_TURN_DELAY_MS));
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Pares: Sí");
    expect(screen.queryByTestId("seat-speech-1")).toBeNull();

    act(() => vi.advanceTimersByTime(DECLARATION_VOICE_HOLD_MS + DECLARATION_TURN_DELAY_MS));
    expect(screen.getByTestId("seat-speech-1").textContent).toBe("Pares: Sí");
    expect(screen.queryByTestId("seat-speech-2")).toBeNull();

    act(() =>
      vi.advanceTimersByTime(
        DECLARATION_VOICE_HOLD_MS + 2 * (DECLARATION_TURN_DELAY_MS + DECLARATION_VOICE_HOLD_MS) + 10
      )
    );
    expect(screen.getByTestId("lance-transition-plaque").textContent).toContain("Los Pares");
    act(() => vi.advanceTimersByTime(computeSingleDeclarationRoundMs(false, "NORMAL")));
    expect(screen.queryByTestId("lance-transition-plaque")).toBeNull();

    let paresEnd = chicaEnd;
    for (const s of [0, 1] as const) paresEnd = runAction(paresEnd.state, { type: "LANCE_PASO", seat: s });
    expect(paresEnd.state.phase).toBe("LANCE_JUEGO");
    act(() => syncStoreState(paresEnd.state, paresEnd.events));

    expect(screen.getByTestId("seat-speech-1").textContent).toBe("Paso");
    expect(screen.queryByTestId("seat-speech-0")).toBeNull();
    act(() => vi.advanceTimersByTime(PASO_CLOSED_HOLD_MS + DECLARATION_TURN_DELAY_MS));
    expect(screen.queryByTestId("lance-transition-plaque")).toBeNull();
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Juego: Sí");
    expect(screen.queryByTestId("seat-speech-1")).toBeNull();
    act(() => vi.advanceTimersByTime(computeSingleDeclarationRoundMs(false, "NORMAL")));
    expect(screen.queryByTestId("lance-transition-plaque")).toBeNull();
  });

  it("shows only 'No quiero' on the declining seat without flashing all Pares/Juego voices at once", () => {
    const started = runAction(
      createMatch({ config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand: false }, rngSeed: 5151 }),
      { type: "START_MATCH" }
    );
    const chicaDefenseState: MatchState = {
      ...started.state, phase: "LANCE_CHICA",
      hand: {
        ...started.state.hand!, manoSeat: 0, activeSeat: 3,
        hands: {
          0: [c("oros", 12), c("copas", 12), c("espadas", 11), c("bastos", 1)],
          1: [c("oros", 11), c("copas", 11), c("espadas", 10), c("bastos", 4)],
          2: [c("oros", 1), c("copas", 4), c("espadas", 6), c("bastos", 7)],
          3: [c("copas", 1), c("espadas", 4), c("bastos", 6), c("oros", 7)],
        },
        currentBetting: {
          lance: "CHICA", eligibleSeats: [0, 1, 2, 3], activeSeat: 3, status: "AWAITING_DEFENSE",
          attackingTeam: "TEAM_A", defendingResponses: { 1: "NO_QUIERO" }, previousCommittedBet: 0,
          currentOffer: 2, committedBet: 0, dejadaWinnerTeam: null, dejadaPointsAwarded: 0,
        },
      },
    };

    syncStoreState(chicaDefenseState, []);
    render(<App />);

    const declinedChica = runAction(chicaDefenseState, { type: "LANCE_NO_QUIERO", seat: 3 });
    expect(declinedChica.state.phase).toBe("LANCE_PARES");
    act(() => syncStoreState(declinedChica.state, declinedChica.events));

    expect(screen.getByTestId("seat-speech-3").textContent).toBe("No quiero");
    expect(screen.getByTestId("center-transition-notice").textContent).toContain("Envite a Chica no querido");
    expect(screen.getByTestId("center-transition-notice").textContent).not.toContain("(+1 piedra)");
    expect(screen.queryByTestId("seat-speech-0")).toBeNull();
    expect(screen.queryByTestId("seat-speech-1")).toBeNull();
    expect(screen.queryByTestId("seat-speech-2")).toBeNull();

    act(() => vi.advanceTimersByTime(NO_QUIERO_HOLD_MS + DECLARATION_TURN_DELAY_MS));
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Pares: Sí");
    expect(screen.queryByTestId("seat-speech-1")).toBeNull();
    expect(screen.queryByTestId("seat-speech-2")).toBeNull();
    expect(screen.queryByTestId("seat-speech-3")).toBeNull();

    act(() => vi.advanceTimersByTime(computeSingleDeclarationRoundMs(false, "NORMAL")));
    const envidoPares = runAction(declinedChica.state, { type: "LANCE_ENVIDO", seat: 0, amount: 2 });
    const acceptedPares = runAction(envidoPares.state, { type: "LANCE_QUIERO", seat: 1 });
    expect(acceptedPares.state.phase).toBe("LANCE_JUEGO");
    act(() => syncStoreState(acceptedPares.state, acceptedPares.events));

    expect(screen.getByTestId("seat-speech-1").textContent).toBe("Quiero");
    expect(screen.getByTestId("center-transition-notice").textContent).toContain("Envite visto");
    expect(screen.getByTestId("center-transition-notice").textContent).toContain(
      "A Pares, quedan pendientes 2 piedras al recuento"
    );
    expect(screen.queryByTestId("seat-speech-0")).toBeNull();
    expect(screen.queryByTestId("seat-speech-2")).toBeNull();
    expect(screen.queryByTestId("seat-speech-3")).toBeNull();

    act(() => vi.advanceTimersByTime(QUIERO_ACCEPTED_HOLD_MS + DECLARATION_TURN_DELAY_MS));
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Juego: Sí");
    expect(screen.queryByTestId("seat-speech-1")).toBeNull();
  });

  it("runs 1-by-1 declarations when Pares/Juego are omitted and gates HandShowdownModal across x1, x2 & OFF", () => {
    const started = runAction(
      createMatch({ config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand: false }, rngSeed: 5151 }),
      { type: "START_MATCH" }
    );
    const preChicaEnd: MatchState = {
      ...started.state, phase: "LANCE_CHICA",
      hand: {
        ...started.state.hand!, manoSeat: 0, activeSeat: 3,
        hands: {
          0: [c("oros", 12), c("copas", 11), c("espadas", 10), c("bastos", 1)],
          1: [c("oros", 1), c("copas", 4), c("espadas", 5), c("bastos", 7)],
          2: [c("copas", 1), c("espadas", 4), c("bastos", 5), c("oros", 7)],
          3: [c("espadas", 1), c("bastos", 4), c("oros", 5), c("copas", 6)],
        },
        currentBetting: {
          lance: "CHICA", eligibleSeats: [0, 1, 2, 3], activeSeat: 3, status: "NO_BET",
          attackingTeam: null, defendingResponses: {}, previousCommittedBet: 0,
          currentOffer: null, committedBet: 0, dejadaWinnerTeam: null, dejadaPointsAwarded: 0,
        },
      },
    };

    syncStoreState(preChicaEnd, []);
    const { unmount } = render(<App />);

    const endChica = runAction(preChicaEnd, { type: "LANCE_PASO", seat: 3 });
    expect(endChica.state.phase).toBe("HAND_SHOWDOWN");
    expect(endChica.state.scores.TEAM_A).toBeGreaterThan(0);
    expect(endChica.state.hand?.showdown?.preShowdownScores).toEqual({ TEAM_A: 0, TEAM_B: 0 });
    act(() => syncStoreState(endChica.state, endChica.events));

    expect(screen.queryByTestId("hand-showdown-modal")).toBeNull();
    expect(screen.getByTestId("seat-amarracos-0").querySelectorAll('[data-coin="silver"]').length).toBe(0);
    expect(screen.getByTestId("seat-amarracos-2").querySelectorAll('[data-coin="copper"]').length).toBe(0);
    const fourSeatsSpeakMs = 4 * (DECLARATION_TURN_DELAY_MS + DECLARATION_VOICE_HOLD_MS);

    act(() => vi.advanceTimersByTime(PASO_CLOSED_HOLD_MS + fourSeatsSpeakMs + 10));
    expect(screen.queryByTestId("hand-showdown-modal")).toBeNull();
    expect(screen.getByTestId("seat-amarracos-0").querySelectorAll('[data-coin="silver"]').length).toBe(0);
    expect(screen.getByTestId("seat-amarracos-2").querySelectorAll('[data-coin="copper"]').length).toBe(0);
    expect(screen.getByTestId("center-transition-notice").textContent).toContain("Sin pares en la mesa");
    expect(screen.getByTestId("seat-speech-3").textContent).toBe("Pares: No");

    act(() => vi.advanceTimersByTime(LANCE_OMITTED_PAUSE_MS + fourSeatsSpeakMs));
    expect(screen.queryByTestId("hand-showdown-modal")).toBeNull();
    expect(screen.getByTestId("center-transition-notice").textContent).toContain("Solo una pareja lleva Juego");
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Juego: Sí");

    act(() => vi.advanceTimersByTime(LANCE_OMITTED_PAUSE_MS + 20));
    expect(screen.getByTestId("hand-showdown-modal")).toBeTruthy();
    expect(screen.getByTestId("seat-amarracos-0").querySelectorAll('[data-coin="silver"]').length).toBe(0);
    expect(screen.getByTestId("seat-amarracos-2").querySelectorAll('[data-coin="copper"]').length).toBe(0);

    const nextHand = runAction(endChica.state, { type: "CONTINUE_AFTER_SHOWDOWN" });
    act(() => syncStoreState(nextHand.state, nextHand.events));
    const totalCoinsTeamA =
      screen.getByTestId("seat-amarracos-0").querySelectorAll('[data-coin="silver"]').length * 5 +
      screen.getByTestId("seat-amarracos-2").querySelectorAll('[data-coin="copper"]').length;
    expect(totalCoinsTeamA).toBe(endChica.state.scores.TEAM_A);
    unmount();

    useUiPreferencesStore.getState().setAnimationSpeed("FAST");
    syncStoreState(preChicaEnd, []);
    const fastApp = render(<App />);
    act(() => syncStoreState({ ...started.state, phase: "LANCE_PUNTO" }, [
      { type: "LANCE_OMITTED", lance: "JUEGO", reason: "NONE_ELIGIBLE", eligibleTeam: null, nextTarget: "PUNTO" },
      { type: "PHASE_CHANGED", from: "LANCE_PARES", to: "LANCE_PUNTO" },
    ]));
    const fastSpeakMs = 4 * (
      scaleDurationMs(DECLARATION_TURN_DELAY_MS, "FAST") +
      scaleDurationMs(DECLARATION_VOICE_HOLD_MS, "FAST")
    );
    act(() => vi.advanceTimersByTime(fastSpeakMs + 10));
    expect(screen.getByTestId("lance-transition-plaque").textContent).toContain("Al Punto");
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Juego: No");
    act(() => vi.advanceTimersByTime(scaleCenterNoticeDurationMs(LANCE_OMITTED_PAUSE_MS, "FAST") + 20));
    expect(screen.queryByTestId("center-transition-notice")).toBeNull();

    act(() => syncStoreState({ ...started.state, phase: "SPEAK_MUS" }, [{ type: "PERETE_FORCED_MUS", seats: [2] }]));
    expect(screen.getByTestId("center-transition-notice").textContent).toContain("¡Perete en la mesa!");
    expect(screen.getByTestId("seat-speech-2").textContent).toBe("¡Perete!");
    act(() => vi.advanceTimersByTime(scaleCenterNoticeDurationMs(PERETE_BANNER_MS, "FAST") + 10));
    expect(screen.queryByTestId("center-transition-notice")).toBeNull();
    fastApp.unmount();

    useUiPreferencesStore.getState().setAnimationSpeed("OFF");
    syncStoreState(endChica.state, endChica.events);
    render(<App />);
    expect(screen.getByTestId("hand-showdown-modal")).toBeTruthy();
  });
});
