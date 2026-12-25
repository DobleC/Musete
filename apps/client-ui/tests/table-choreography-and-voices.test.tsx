// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  applyGameAction, createMatch, DEFAULT_ROOM_RULES,
  type EngineDomainEvent, type GameAction, type MatchState,
} from "@musete/mus-engine";
import { projectPlayerView, type LobbyState } from "@musete/shared-protocol";
import { App } from "../src/App.js";
import {
  CORRIDO_DECK_SLIDE_MS, CUT_AT_CUTTER_MS, CUT_MS,
  DEAL_CARD_FLIGHT_MS, DEAL_CARD_STAGGER_MS, DEAL_REVEAL_FLIP_MS, DISCARD_SPEECH_HOLD_MS, SHUFFLE_MS, scaleDurationMs,
} from "../src/presentation/presentation-timing.js";
import { useSessionStore, useUiPreferencesStore } from "../src/store/index.js";

function createLobby(enableMusCorridoFirstHand = true): LobbyState {
  return {
    roomName: "Mesa Coreografía GP-12", pin: "8283", hostSeat: 0,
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

describe("Table Choreography, Cut-Returning Deck & Voices (T-GP-12.1)", () => {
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

  it("animates SHUFFLING -> CUTTING -> CUT_RETURNING -> 1-by-1 DEALING -> RESTING across NORMAL, FAST, and OFF", () => {
    const started = runAction(
      createMatch({ config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand: false }, rngSeed: 4242 }),
      { type: "START_MATCH" }
    );
    syncStoreState(started.state, started.events);
    const { unmount } = render(<App />);

    const deck = screen.getByTestId("table-physical-deck");
    expect(deck.getAttribute("data-deck-stage")).toBe("SHUFFLING");
    expect(deck.getAttribute("data-deck-left-of-seat")).toBe("0");
    expect(screen.getByTestId("rival-hand-hidden-1").querySelectorAll("img").length).toBe(0);

    const firstMyCard = screen.getByTestId(`my-hand-card-${started.state.hand!.hands[0][0].id}`);
    expect(firstMyCard.className).toContain("bg-wood-800");
    expect(firstMyCard.className).toContain("opacity-0");

    act(() => vi.advanceTimersByTime(SHUFFLE_MS));
    expect(deck.getAttribute("data-deck-stage")).toBe("CUTTING");
    expect(screen.getByTestId("deck-cut-half-left")).toBeTruthy();
    expect(screen.getByTestId("deck-cut-half-right")).toBeTruthy();

    act(() => vi.advanceTimersByTime(CUT_AT_CUTTER_MS));
    expect(deck.getAttribute("data-deck-stage")).toBe("CUT_RETURNING");
    expect(screen.queryByTestId("deck-cut-half-left")).toBeNull();

    act(() => vi.advanceTimersByTime(CUT_MS - CUT_AT_CUTTER_MS));
    expect(deck.getAttribute("data-deck-stage")).toBe("DEALING");
    expect(screen.getByTestId("flying-deal-card")).toBeTruthy();

    act(() => vi.advanceTimersByTime(DEAL_CARD_STAGGER_MS));
    expect(firstMyCard.className).not.toContain("opacity-0");
    expect(firstMyCard.getAttribute("data-card-facedown")).toBe("true");
    expect(firstMyCard.querySelector("img")?.getAttribute("src")).toBe("/cards/reverso.svg");
    expect(screen.getByTestId("rival-hand-hidden-1").querySelectorAll("img").length).toBe(0);

    act(() => vi.advanceTimersByTime(15 * DEAL_CARD_STAGGER_MS + DEAL_CARD_FLIGHT_MS));
    expect(deck.getAttribute("data-deck-stage")).toBe("RESTING");
    expect(firstMyCard.getAttribute("data-card-facedown")).toBe("false");
    expect(firstMyCard.querySelector("img")?.getAttribute("src")).toContain(started.state.hand!.hands[0][0].id);
    expect(screen.getByTestId("rival-hand-hidden-1").querySelectorAll("img").length).toBe(4);
    act(() => vi.advanceTimersByTime(DEAL_REVEAL_FLIP_MS));
    unmount();

    useUiPreferencesStore.getState().setAnimationSpeed("FAST");
    syncStoreState(started.state, started.events);
    const fastApp = render(<App />);
    expect(screen.getByTestId("table-physical-deck").getAttribute("data-deck-stage")).toBe("SHUFFLING");
    const fastTotalMs = scaleDurationMs(SHUFFLE_MS + CUT_MS + 16 * DEAL_CARD_STAGGER_MS + DEAL_CARD_FLIGHT_MS + DEAL_REVEAL_FLIP_MS, "FAST") + 10;
    act(() => vi.advanceTimersByTime(fastTotalMs));
    expect(screen.getByTestId("table-physical-deck").getAttribute("data-deck-stage")).toBe("RESTING");
    fastApp.unmount();

    useUiPreferencesStore.getState().setAnimationSpeed("OFF");
    syncStoreState(started.state, started.events);
    render(<App />);
    expect(screen.getByTestId("table-physical-deck").getAttribute("data-deck-stage")).toBe("RESTING");
    expect(screen.getByTestId("rival-hand-hidden-1").querySelectorAll("img").length).toBe(4);
  });

  it("slides physical deck in Mus corrido y sin señas and heralds La Grande on Corto", () => {
    const started = runAction(
      createMatch({ config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand: true }, rngSeed: 9090 }),
      { type: "START_MATCH" }
    );
    syncStoreState(started.state, []);
    render(<App />);
    const deck = screen.getByTestId("table-physical-deck");
    expect(deck.getAttribute("data-deck-stage")).toBe("RESTING");
    expect(deck.getAttribute("data-deck-left-of-seat")).toBe("0");

    const mus0 = runAction(started.state, { type: "SPEAK_MUS", seat: 0, decision: "MUS" });
    act(() => syncStoreState(mus0.state, mus0.events));
    expect(deck.getAttribute("data-deck-stage")).toBe("PASSING_CORRIDO");
    expect(deck.getAttribute("data-deck-left-of-seat")).toBe("1");
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Mus");

    act(() => vi.advanceTimersByTime(CORRIDO_DECK_SLIDE_MS));
    expect(deck.getAttribute("data-deck-stage")).toBe("RESTING");

    const cut1 = runAction(mus0.state, { type: "SPEAK_MUS", seat: 1, decision: "CORTAR_MUS" });
    act(() => syncStoreState(cut1.state, cut1.events));
    expect(deck.getAttribute("data-deck-left-of-seat")).toBe("1");
    expect(screen.getByTestId("seat-speech-1").textContent).toBe("Corto");
    expect(screen.getByTestId("lance-transition-plaque").textContent).toContain("La Grande");
  });

  it("renders expressive voice bubbles for viewer seat (0) and rivals across Corto, Descarto, Paso, Envido, No quiero, and ¡Órdago!", () => {
    const started = runAction(
      createMatch({ config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand: false }, rngSeed: 3131 }),
      { type: "START_MATCH" }
    );
    syncStoreState(started.state, []);
    render(<App />);

    let st = started.state;
    while (st.phase === "SPEAK_MUS" && st.hand?.activeSeat !== null && st.hand?.activeSeat !== undefined) {
      st = runAction(st, { type: "SPEAK_MUS", seat: st.hand.activeSeat, decision: "MUS" }).state;
    }
    const [d0, d1] = st.hand!.hands[0];
    const disc0 = runAction(st, { type: "SUBMIT_DISCARD", seat: 0, cardIds: [d0.id, d1.id] });
    act(() => syncStoreState(disc0.state, disc0.events));
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Descarto 2");
    expect(screen.getByTestId("seat-speech-0").getAttribute("data-voice-tone")).toBe("brass");
    expect(screen.getByTestId("flying-discard-card-0-0")).toBeTruthy();
    act(() => vi.advanceTimersByTime(DISCARD_SPEECH_HOLD_MS + 10));
    expect(screen.queryByTestId("seat-speech-0")).toBeNull();

    const cut0 = runAction(started.state, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    act(() => syncStoreState(cut0.state, cut0.events));
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Corto");

    const paso0 = runAction(cut0.state, { type: "LANCE_PASO", seat: 0 });
    act(() => syncStoreState(paso0.state, paso0.events));
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("Paso");

    const env1 = runAction(paso0.state, { type: "LANCE_ENVIDO", seat: 1, amount: 4 });
    act(() => syncStoreState(env1.state, env1.events));
    expect(screen.getByTestId("seat-speech-1").textContent).toBe("Envido 4");

    const no2 = runAction(env1.state, { type: "LANCE_NO_QUIERO", seat: 2 });
    act(() => syncStoreState(no2.state, no2.events));
    expect(screen.getByTestId("seat-speech-2").textContent).toBe("No quiero");
    expect(screen.getByTestId("seat-speech-2").getAttribute("data-voice-tone")).toBe("terracotta");

    const ord0 = runAction(no2.state, { type: "LANCE_ORDAGO", seat: 0 });
    act(() => syncStoreState(ord0.state, ord0.events));
    expect(screen.getByTestId("seat-speech-0").textContent).toBe("¡Órdago!");
    expect(screen.getByTestId("seat-speech-0").getAttribute("data-voice-tone")).toBe("ceremonial");

    // Accepting Órdago holds modal, then flips rival hands on the table during the last notice before opening HandShowdownModal
    const quiero1 = runAction(ord0.state, { type: "LANCE_QUIERO", seat: 1 });
    act(() => syncStoreState(quiero1.state, quiero1.events));
    expect(screen.queryByTestId("hand-showdown-modal")).toBeNull();
    expect(screen.queryByTestId("rival-hand-revealed-1")).toBeNull();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByTestId("hand-showdown-modal")).toBeNull();
    expect(screen.getByTestId("rival-hand-revealed-1")).toBeTruthy();
  });

  it("disables untruthful signal buttons in TactileSignalsDrawer while enabling matching hand signals", () => {
    useUiPreferencesStore.getState().setAnimationSpeed("OFF");
    const started = runAction(
      createMatch({
        config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand: false, signalsMode: "DIGITAL_TACTIL" },
        rngSeed: 3131,
      }),
      { type: "START_MATCH" }
    );
    const solomilloState: MatchState = {
      ...started.state,
      hand: {
        ...started.state.hand!,
        hands: {
          ...started.state.hand!.hands,
          0: [
            { id: "oros_12", suit: "oros", faceValue: 12 },
            { id: "copas_12", suit: "copas", faceValue: 12 },
            { id: "espadas_3", suit: "espadas", faceValue: 3 },
            { id: "bastos_1", suit: "bastos", faceValue: 1 },
          ],
        },
      },
    };
    syncStoreState(solomilloState, []);
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Pasar seña al compañero/i }));
    expect((screen.getByTestId("emit-signal-TRES_REYES") as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByTestId("emit-signal-MEDIAS") as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByTestId("emit-signal-TREINTA_Y_UNA") as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByTestId("emit-signal-DOS_REYES") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId("emit-signal-DOS_ASES") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId("emit-signal-DUPLES") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId("emit-signal-CIEGO") as HTMLButtonElement).disabled).toBe(true);
  });
});
