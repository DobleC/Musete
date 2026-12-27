// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { applyGameAction, createMatch, DEFAULT_ROOM_RULES, type Card, type MatchState } from "@musete/mus-engine";
import { projectPlayerView, type LobbyState } from "@musete/shared-protocol";
import { App } from "../src/App.js";
import { getCardFlightTargetAnchor, getDeckDealerOrCutterAnchor, getDeckLeftOfSeatAnchor } from "../src/components/table/deck-choreography-anchors.js";
import { getCoinRowDistribution, TableCoinCluster } from "../src/components/table/TableCoinCluster.js";
import { resolveTableLayoutMode } from "../src/hooks/useResponsiveTable.js";
import { useSessionStore, useUiPreferencesStore } from "../src/store/index.js";

const MULTIPLIER_REGEX = /\b(?:[15]\s*[x×]\s*\d+|\d+\s*[x×]\s*[15])\b/i;

function setWindowViewport(width: number, height: number): void {
  Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event("resize"));
}

function createMockLobby(signalsMode: "PRESENCIAL_FISICO" | "DIGITAL_TACTIL" = "PRESENCIAL_FISICO", enableMusCorridoFirstHand = false): LobbyState {
  return {
    roomName: "Mesa de Prueba Fase GP-11",
    pin: "4040",
    hostSeat: 0,
    rules: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand, signalsMode },
    seats: {
      0: { kind: "HUMAN", seat: 0, displayName: "Carlos", connected: true, isHost: true },
      1: { kind: "BOT", seat: 1, displayName: "CPU Derecha", botProfile: "ESTANDAR" },
      2: { kind: "HUMAN", seat: 2, displayName: "Compañero", connected: true, isHost: false },
      3: { kind: "BOT", seat: 3, displayName: "CPU Izquierda", botProfile: "PRUDENTE" },
    },
  };
}

function createActiveMatchState(signalsMode: "PRESENCIAL_FISICO" | "DIGITAL_TACTIL" = "PRESENCIAL_FISICO", enableMusCorridoFirstHand = false): MatchState {
  const initial = createMatch({ config: { ...DEFAULT_ROOM_RULES, enableMusCorridoFirstHand, signalsMode }, rngSeed: 123456 });
  const started = applyGameAction(initial, { type: "START_MATCH" });
  if (!started.ok) throw new Error("Failed to start match");
  return started.state;
}

function countSeatCoins(seat: number, kind: "silver" | "copper"): number {
  return screen.getByTestId(`seat-amarracos-${seat}`).querySelectorAll(`[data-coin="${kind}"]`).length;
}

describe("GameTableScreen Felt Coin Clusters, Deck Anchors & Showdown (GP-11)", () => {
  afterEach(() => {
    setWindowViewport(1280, 800);
    useSessionStore.setState({ role: "NONE", lobby: null, playerView: null, recentEvents: [], errorBanner: null });
    cleanup();
  });

  it("classifies viewports and computes exact geometric coin row distributions (N = 0..8)", () => {
    expect(resolveTableLayoutMode(360, 780)).toBe("portrait-mobile");
    expect(resolveTableLayoutMode(390, 844)).toBe("portrait-mobile");
    expect(resolveTableLayoutMode(844, 390)).toBe("landscape-compact");
    expect(resolveTableLayoutMode(1280, 800)).toBe("desktop-table");

    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map(getCoinRowDistribution)).toEqual([
      [], [1], [2], [1, 2], [2, 2], [2, 3], [3, 3], [3, 4], [4, 4],
    ]);

    for (const density of ["portrait", "landscape", "desktop"] as const) {
      for (const slot of ["bottom", "right", "top", "left"] as const) {
        expect(getDeckLeftOfSeatAnchor(slot, density)).not.toEqual(getCardFlightTargetAnchor(slot, density));
        expect(getDeckDealerOrCutterAnchor(slot, density)).not.toEqual(getCardFlightTargetAnchor(slot, density));
      }
    }
  });

  it("renders non-overlapping coin formations on the felt OUTSIDE table-seat-* across all layouts", () => {
    setWindowViewport(360, 780);
    const baseState = createActiveMatchState();
    const view = projectPlayerView({ ...baseState, scores: { TEAM_A: 17, TEAM_B: 0 }, gamesWon: { TEAM_A: 1, TEAM_B: 0 } }, 0);

    useSessionStore.setState({ role: "SOLO_LOCAL", assignedSeat: 0, lobby: createMockLobby(), playerView: view, recentEvents: [] });
    const { rerender, unmount } = render(<App />);

    expect(screen.queryByTestId("amarracos-scoreboard")).toBeNull();
    expect(document.querySelector("header")).toBeNull();
    expect(screen.getByTestId("table-options-menu-button").closest("main")).not.toBeNull();
    expect(screen.getByTestId("betting-action-bar").className).toContain("h-[62px]");
    expect(screen.getByTestId("hand-turn-counter").textContent).toBe("Mano1Juego1Vaca1");
    expect(document.body.textContent ?? "").not.toMatch(MULTIPLIER_REGEX);

    expect(countSeatCoins(0, "silver")).toBe(3);
    expect(screen.getByTestId("seat-amarracos-0").querySelector('[data-coin-row="0"]')?.children.length).toBe(1);
    expect(screen.getByTestId("seat-amarracos-0").querySelector('[data-coin-row="1"]')?.children.length).toBe(2);
    expect(countSeatCoins(2, "copper")).toBe(2);
    expect(screen.getByTestId("seat-amarracos-1").textContent).toBe("");
    expect(countSeatCoins(1, "silver")).toBe(0);
    expect(screen.getByTestId("seat-amarracos-3").textContent).toBe("");
    expect(countSeatCoins(3, "copper")).toBe(0);

    for (const [w, h] of [[360, 780], [844, 390], [1280, 800]] as const) {
      act(() => setWindowViewport(w, h));
      for (const seat of [0, 1, 2, 3] as const) {
        const cluster = screen.getByTestId(`seat-amarracos-${seat}`);
        expect(cluster.closest('[data-testid^="table-seat-"]')).toBeNull();
        expect(cluster.innerHTML).not.toContain("-space-x-");
        expect(cluster.getAttribute("data-coin-placement")).toBe(
          seat === 0 ? "in-front-of-hand" : "below-seat"
        );
      }
    }

    act(() => setWindowViewport(360, 780));
    useSessionStore.setState({ playerView: projectPlayerView({ ...baseState, scores: { TEAM_A: 6, TEAM_B: 34 } }, 0) });
    rerender(<App />);
    expect(countSeatCoins(1, "silver")).toBe(6);
    expect(countSeatCoins(3, "copper")).toBe(4);
    expect(document.body.textContent ?? "").not.toMatch(MULTIPLIER_REGEX);
    unmount();

    const maxCoins = render(
      <div>
        <TableCoinCluster
          placement="below-seat"
          density="rail"
          seatAmarracos={{ seat: 0, team: "TEAM_A", role: "AMARRACOS_5", unitValue: 5, count: 7, paraSalirse: false, amarracosWithdrawn: false, remainingToWin: 5 }}
        />
        <TableCoinCluster
          placement="below-seat"
          density="rail"
          seatAmarracos={{ seat: 2, team: "TEAM_A", role: "PIEDRAS_1", unitValue: 1, count: 5, paraSalirse: true, amarracosWithdrawn: true, remainingToWin: 5 }}
        />
      </div>
    );
    expect(maxCoins.container.querySelectorAll('[data-coin="silver"]').length).toBe(7);
    expect(maxCoins.container.querySelectorAll('[data-coin="copper"]').length).toBe(5);
  });

  it("renders semi-transparent dashed silver coins and repeated copper coins without text labels at >= 35/40", () => {
    const state: MatchState = { ...createActiveMatchState(), scores: { TEAM_A: 37, TEAM_B: 38 } };
    setWindowViewport(1280, 800);
    useSessionStore.setState({ role: "SOLO_LOCAL", assignedSeat: 0, lobby: createMockLobby(), playerView: projectPlayerView(state, 0), recentEvents: [] });
    render(<App />);

    expect(screen.queryByTestId("amarracos-scoreboard")).toBeNull();
    expect(screen.getByTestId("seat-amarracos-0").textContent).toBe("");
    expect(countSeatCoins(0, "silver")).toBe(7);
    expect(screen.getByTestId("seat-amarracos-0").querySelectorAll('[data-coin-withdrawn="true"]').length).toBe(7);
    expect(countSeatCoins(2, "copper")).toBe(2);
    expect(screen.getByTestId("seat-amarracos-2").textContent).toBe("");

    act(() => setWindowViewport(360, 780));
    expect(screen.getByTestId("seat-amarracos-0").textContent).toBe("");
    expect(countSeatCoins(0, "silver")).toBe(7);
    expect(countSeatCoins(3, "copper")).toBe(3);
    expect(screen.getByTestId("seat-amarracos-3").textContent).toBe("");
    expect(document.body.textContent ?? "").not.toMatch(MULTIPLIER_REGEX);
  });

  it("hides Mano/Postre and displays unified 'Mus corrido y sin señas' until someone cuts Mus", () => {
    setWindowViewport(360, 780);
    let state = createActiveMatchState("DIGITAL_TACTIL", true);
    useSessionStore.setState({ role: "SOLO_LOCAL", assignedSeat: 0, lobby: createMockLobby("DIGITAL_TACTIL", true), playerView: projectPlayerView(state, 0), recentEvents: [] });
    const { rerender } = render(<App />);

    for (const s of [0, 1, 2, 3] as const) {
      const seatText = screen.getByTestId(`table-seat-${s}`).textContent ?? "";
      expect(seatText).not.toContain("Mano");
      expect(seatText).not.toContain("Postre");
    }
    expect(screen.getByTestId("table-center-mat").textContent).toContain("Mus corrido y sin señas");
    expect(screen.queryByTestId("signals-prohibited-notice")).toBeNull();

    const mus0 = applyGameAction(state, { type: "SPEAK_MUS", seat: 0, decision: "MUS" });
    if (!mus0.ok) throw new Error(mus0.message);
    const cut1 = applyGameAction(mus0.state, { type: "SPEAK_MUS", seat: 1, decision: "CORTAR_MUS" });
    if (!cut1.ok) throw new Error(cut1.message);
    state = cut1.state;

    useSessionStore.setState({ playerView: projectPlayerView(state, 0) });
    rerender(<App />);
    expect(screen.getByTestId("table-seat-1").textContent).toContain("M");
    expect(screen.getByTestId("table-seat-0").textContent).toContain("Postre");
  });

  it("supports parallel discard selection and contextual BetStepper + signals when allowed", () => {
    let state = createActiveMatchState("DIGITAL_TACTIL", false);
    while (state.phase === "SPEAK_MUS") {
      const active = state.hand!.activeSeat!;
      const res = applyGameAction(state, { type: "SPEAK_MUS", seat: active, decision: "MUS" });
      if (!res.ok) throw new Error(res.message);
      state = res.state;
    }

    const view = projectPlayerView(state, 0);
    const dispatchSpy = vi.fn().mockResolvedValue(undefined);
    useSessionStore.setState({ role: "SOLO_LOCAL", assignedSeat: 0, lobby: createMockLobby("DIGITAL_TACTIL", false), playerView: view, dispatchGameAction: dispatchSpy });

    const { unmount } = render(<App />);
    const [firstCard, secondCard] = view.hand!.myHand;
    fireEvent.click(screen.getByTestId(`my-hand-card-${firstCard.id}`));
    fireEvent.click(screen.getByTestId(`my-hand-card-${secondCard.id}`));
    fireEvent.click(screen.getByRole("button", { name: /Descartar \(2\)/i }));
    expect(dispatchSpy).toHaveBeenCalledWith({ type: "SUBMIT_DISCARD", seat: 0, cardIds: [firstCard.id, secondCard.id] });
    unmount();

    const cutRes = applyGameAction(createActiveMatchState("DIGITAL_TACTIL", false), { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    if (!cutRes.ok) throw new Error(cutRes.message);
    useSessionStore.setState({ playerView: projectPlayerView(cutRes.state, 0) });
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Elegir piedras de envite/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fijar 5 piedras/i }));
    fireEvent.click(screen.getByRole("button", { name: /Envidar 5/i }));
    expect(dispatchSpy).toHaveBeenCalledWith({ type: "LANCE_ENVIDO", seat: 0, amount: 5 });
  });

  it("renders HandShowdownModal with '¡Fuera!' seal, Juego/Punto points and castizo badges", () => {
    const c = (suit: Card["suit"], faceValue: Card["faceValue"]): Card => ({ id: `${suit}_${faceValue}`, suit, faceValue });
    let state: MatchState = {
      ...createActiveMatchState(),
      config: { ...DEFAULT_ROOM_RULES, enableLaReal: true },
    };
    state = {
      ...state,
      hand: {
        ...state.hand!,
        hands: {
          0: [c("oros", 12), c("copas", 12), c("espadas", 3), c("bastos", 1)],
          1: [c("bastos", 7), c("espadas", 7), c("copas", 7), c("oros", 10)],
          2: [c("bastos", 12), c("espadas", 12), c("oros", 3), c("copas", 3)],
          3: [c("oros", 4), c("copas", 5), c("espadas", 6), c("bastos", 7)],
        },
      },
    };

    for (const action of [
      { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" } as const,
      { type: "LANCE_ORDAGO", seat: 0 } as const,
      { type: "LANCE_QUIERO", seat: 1 } as const,
    ]) {
      const res = applyGameAction(state, action);
      if (!res.ok) throw new Error(res.message);
      state = res.state;
    }

    useSessionStore.setState({ role: "SOLO_LOCAL", assignedSeat: 0, lobby: createMockLobby(), playerView: projectPlayerView(state, 0) });
    render(<App />);

    const modal = screen.getByTestId("hand-showdown-modal");
    expect(modal.textContent).toContain("¡Fuera!");
    expect(modal.textContent).not.toMatch(/\bAdentro\b/i);
    expect(screen.getByTestId("showdown-hand-points-0").textContent).toBe("Reyes: 3·Pitos: 1·Pares: Medias·Juego: 31");
    expect(screen.getByTestId("showdown-hand-points-1").textContent).toBe("Pares: Medias·Juego: 31");
    expect(screen.getByTestId("showdown-hand-points-2").textContent).toBe("Reyes: 4·Pares: Duples·Juego: 40");
    expect(screen.getByTestId("showdown-hand-points-3").textContent).toBe("Punto: 22");
    expect(screen.getByTestId("showdown-hand-badge-0").textContent).toBe("Solomillo");
    expect(screen.getByTestId("showdown-hand-badge-1").textContent).toBe("Real verdadera");
    expect(screen.getByTestId("showdown-hand-badge-2").textContent).toBe("Piara");
    expect(screen.getByTestId("showdown-hand-badge-3").textContent).toBe("El Perete");
    expect(modal.textContent).toContain("Pareja A gana el juego");
    expect(modal.textContent).not.toContain("(1-3)");
    expect(modal.textContent).not.toContain("Mano: asiento");
    expect(screen.getByTestId("showdown-games-won-TEAM_A").textContent).toBe("1");
    expect(screen.getByTestId("showdown-vacas-won-TEAM_A").textContent).toBe("0");

    act(() => useUiPreferencesStore.getState().setShowHandPoints(false));
    expect(screen.queryByTestId("showdown-hand-points-0")).toBeNull();
    act(() => useUiPreferencesStore.getState().setShowHandPoints(true));
  });

  it("toggles animationSpeed (x1/x2), showHandPoints and QR invite modal via floating 3-dots menu", () => {
    localStorage.clear();
    useUiPreferencesStore.getState().setShowHandPoints(true);
    setWindowViewport(1280, 800);
    useSessionStore.setState({ role: "SOLO_LOCAL", assignedSeat: 0, lobby: createMockLobby(), playerView: projectPlayerView(createActiveMatchState(), 0), recentEvents: [] });
    const { unmount } = render(<App />);

    expect(document.querySelector("header")).toBeNull();
    const desktopMenuBtn = screen.getByTestId("table-options-menu-button");
    expect(desktopMenuBtn.closest("main")).not.toBeNull();
    fireEvent.click(desktopMenuBtn);

    const menuItems = screen.getAllByRole("menuitem").map((el) => el.textContent ?? "");
    expect(menuItems.slice(0, 5)).toEqual(["Reglamento del Mus", "Silenciar sonido", "Velocidad: Normal", "Puntuaciones: Activadas", "Código QR de la sala"]);

    const pointsToggle = screen.getByTestId("hand-points-toggle");
    fireEvent.click(pointsToggle);
    expect(pointsToggle.textContent).toContain("Puntuaciones: Desactivadas");
    expect(localStorage.getItem("musete.showHandPoints")).toBe("false");
    fireEvent.click(pointsToggle);
    expect(pointsToggle.textContent).toContain("Puntuaciones: Activadas");

    const desktopToggle = screen.getByTestId("animation-speed-toggle");
    fireEvent.click(desktopToggle);
    expect(desktopToggle.textContent).toContain("Velocidad: Rápido");
    expect(localStorage.getItem("musete.animationSpeed")).toBe("FAST");
    fireEvent.click(desktopToggle);
    expect(desktopToggle.textContent).toContain("Velocidad: Lento");
    expect(localStorage.getItem("musete.animationSpeed")).toBe("SLOW");
    fireEvent.click(desktopToggle);
    expect(desktopToggle.textContent).toContain("Velocidad: Normal");
    expect(localStorage.getItem("musete.animationSpeed")).toBe("NORMAL");

    fireEvent.click(screen.getByTestId("open-table-qr-invite-button"));
    expect(screen.getByTestId("table-qr-invite-modal")).toBeDefined();
    expect(screen.getByTestId("room-pin-badge").textContent).toBe("4040");
    unmount();

    // Non-host guest viewerSeat = 1 cannot see animation speed but sees QR invite when 2+ humans play
    useSessionStore.setState({ role: "GUEST_LAN", assignedSeat: 1, lobby: createMockLobby(), playerView: projectPlayerView(createActiveMatchState(), 1) });
    const { unmount: unmountGuest } = render(<App />);
    fireEvent.click(screen.getByTestId("table-options-menu-button"));
    expect(screen.queryByTestId("animation-speed-toggle")).toBeNull();
    expect(screen.getByTestId("open-table-qr-invite-button")).toBeDefined();
    unmountGuest();

    // Solo match with 1 human + 3 CPUs hides the QR invite button
    const soloSeats = { ...createMockLobby().seats, 2: { kind: "BOT" as const, seat: 2 as const, displayName: "CPU Compañero", botProfile: "EXTREMA" as const } };
    useSessionStore.setState({ role: "SOLO_LOCAL", assignedSeat: 0, lobby: { ...createMockLobby(), seats: soloSeats }, playerView: projectPlayerView(createActiveMatchState(), 0) });
    render(<App />);
    fireEvent.click(screen.getByTestId("table-options-menu-button"));
    expect(screen.queryByTestId("open-table-qr-invite-button")).toBeNull();
  });
});
