// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "../src/App.js";
import { WebPlatformAdapter, setPlatformAdapterForTesting, type HostInboundEvent, type HostServerInfo, type PlatformAdapter, type StartLanHostConfig } from "../src/adapters/index.js";
import { RULES_CHAPTERS } from "../src/components/rules/rules-manual-content.js";
import { useSessionStore } from "../src/store/index.js";

const BANNED_UI_TERMS =
  /\b(?:Bots?|Autómatas?|Ases|Adentro)\b|Mus corrido inicial|8 Reyes y 8 Pitos|\bAs de (?:Oros|Copas|Espadas|Bastos)\b/i;

class MockNativeHostAdapter extends WebPlatformAdapter implements PlatformAdapter {
  public override canHostLanServer(): boolean { return true; }
  public override async startLanHost(config: StartLanHostConfig, _onInbound: (event: HostInboundEvent) => void): Promise<HostServerInfo> {
    const url = `http://192.168.10.243:6498/?pin=${config.pin}`;
    return { port: 6498, pin: config.pin, roomName: config.roomName, interfaces: [{ name: "wlan0", ip: "192.168.10.243", priority: 100, kind: "wifi" }], primaryUrl: url, allUrls: [url] };
  }
}

function setWindowViewport(width: number, height: number): void {
  Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event("resize"));
}

describe("HomeScreen, LobbyScreen Castizo Variants & Tembleque RulesManualModal (GP-7)", () => {
  afterEach(async () => {
    setWindowViewport(1280, 800);
    await useSessionStore.getState().leaveSession();
    useSessionStore.getState().discardSavedSnapshot();
    setPlatformAdapterForTesting(null);
    cleanup();
  });

  it("enters a created CPU room directly on standalone Web without HomeScreen, QR pass, or leave button", async () => {
    setPlatformAdapterForTesting(new WebPlatformAdapter());
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("lobby-seat-card-0")).toBeTruthy();
    });
    expect(screen.queryByText("Crear sala")).toBeNull();
    expect(screen.queryByText("Pase de entrada a la mesa")).toBeNull();
    expect(screen.queryByRole("button", { name: /Salir de la sala/i })).toBeNull();
    expect(screen.queryByText(/PIN:\s*\d{4}/i)).toBeNull();

    expect(useSessionStore.getState().lobby?.seats[1]).toMatchObject({ kind: "BOT", botProfile: "EXTREMA" });
    expect(useSessionStore.getState().lobby?.seats[2]).toMatchObject({ kind: "BOT", botProfile: "EXTREMA" });
    expect(useSessionStore.getState().lobby?.seats[3]).toMatchObject({ kind: "BOT", botProfile: "EXTREMA" });

    for (const seatIdx of [2, 3, 4]) {
      const selectEl = screen.getByLabelText(`Configurar asiento ${seatIdx}`) as HTMLSelectElement;
      const values = Array.from(selectEl.options).map((o) => o.value);
      expect(values).toEqual(["EXTREMA", "OPTIMA", "ESTANDAR", "PRUDENTE", "FAROLERO"]);
    }
  });

  it("renders HomeScreen in native host mode, toggles optional castizo variants in LobbyScreen, and starts match", async () => {
    setPlatformAdapterForTesting(new MockNativeHostAdapter());
    render(<App />);

    expect(screen.getByText("Musete")).toBeTruthy();
    expect(screen.getByText("Crear sala")).toBeTruthy();
    expect(screen.getByText("Unirse a sala")).toBeTruthy();
    act(() => {
      useSessionStore.setState({
        discoveredRooms: [
          { fullname: "r1", roomName: "Mesa Abierta", pin: "6088", addresses: ["192.168.1.50"], port: 6498, occupiedSeats: 1, deckMode: "8_REYES", targetScore: 40 },
          { fullname: "r2", roomName: "Mesa Llena", pin: "4099", addresses: ["192.168.1.51"], port: 6498, occupiedSeats: 4, deckMode: "8_REYES", targetScore: 40 },
        ],
      });
    });
    expect((screen.getByTestId("join-discovered-room-6088") as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByTestId("join-discovered-room-4099") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: /Guía sin router Wi-Fi/i })).toBeNull();
    expect(screen.getByAltText("Pito de Oros de la baraja española")).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(BANNED_UI_TERMS);

    fireEvent.click(screen.getByRole("button", { name: /^Abrir mesa local$/i }));
    await waitFor(() => {
      expect(screen.getByText("Pase de entrada a la mesa")).toBeTruthy();
    });
    expect(screen.queryByText(/PIN:\s*\d{4}/i)).toBeNull();

    expect(document.body.textContent ?? "").toContain(
      "En 8 Reyes (Cerdos), los 3 valen como reyes y los 2 como pitos."
    );
    expect(screen.getByRole("button", { name: /^40 piedras$/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^30 piedras$/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Mejor de 3$/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Mejor de 5$/i })).toBeTruthy();
    expect(useSessionStore.getState().lobby?.rules.gamesPerVaca).toBe(3);
    fireEvent.click(screen.getByRole("button", { name: /^Mejor de 5$/i }));
    await waitFor(() => {
      expect(useSessionStore.getState().lobby?.rules.gamesPerVaca).toBe(5);
    });
    fireEvent.click(screen.getByRole("button", { name: /^Mejor de 3$/i }));
    await waitFor(() => {
      expect(useSessionStore.getState().lobby?.rules.gamesPerVaca).toBe(3);
    });
    expect(screen.getByRole("button", { name: /^Presenciales$/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Táctiles$/i })).toBeTruthy();
    expect(screen.queryByText(/Sillas en cruz/i)).toBeNull();

    // Verify optional castizo rule toggles (enabled by default)
    expect(useSessionStore.getState().lobby?.rules.enableMusCorridoFirstHand).toBe(true);
    expect(useSessionStore.getState().lobby?.rules.enableLaReal).toBe(true);
    expect(useSessionStore.getState().lobby?.rules.enablePerete).toBe(true);

    fireEvent.click(screen.getByTestId("toggle-la-rebonita-off"));
    fireEvent.click(screen.getByTestId("toggle-el-perete-off"));
    await waitFor(() => {
      expect(useSessionStore.getState().lobby?.rules.enableLaReal).toBe(false);
      expect(useSessionStore.getState().lobby?.rules.enablePerete).toBe(false);
    });

    fireEvent.click(screen.getByTestId("toggle-la-rebonita-on"));
    fireEvent.click(screen.getByTestId("toggle-el-perete-on"));
    await waitFor(() => {
      expect(useSessionStore.getState().lobby?.rules.enableLaReal).toBe(true);
      expect(useSessionStore.getState().lobby?.rules.enablePerete).toBe(true);
    });

    fireEvent.click(screen.getByTestId("toggle-mus-corrido-off"));
    await waitFor(() => {
      expect(useSessionStore.getState().lobby?.rules.enableMusCorridoFirstHand).toBe(false);
    });

    expect(document.body.textContent ?? "").not.toMatch(BANNED_UI_TERMS);

    expect(useSessionStore.getState().lobby?.rules.signalsMode).toBe("PRESENCIAL_FISICO");

    fireEvent.click(screen.getByRole("button", { name: /^Empezar$/i }));
    await waitFor(() => {
      expect(screen.getByTestId("game-table-screen")).toBeTruthy();
    });
    expect(useSessionStore.getState().lobby?.rules.signalsMode).toBe("DIGITAL_TACTIL");
    expect(useSessionStore.getState().playerView?.config.signalsMode).toBe("DIGITAL_TACTIL");
  });

  it("allows Host in LAN Lobby with empty seats to deal immediately, removes bulk CPU button, and supports disambiguation, rename, kick & swap", async () => {
    setPlatformAdapterForTesting(new MockNativeHostAdapter());
    localStorage.clear();
    useSessionStore.setState({ displayName: "Jugador" });
    await useSessionStore.getState().startHostLanRoom("Mesa Amigos");

    render(<App />);

    expect(await screen.findByText("Mesa Amigos")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Rellenar sillas con CPUs/i })).toBeNull();
    expect(screen.getByTestId("lobby-seat-name-0").textContent).toBe("Jugador");

    // Simulate a second player joining with default name "Jugador" -> auto-disambiguates to "Jugador 1" & "Jugador 2"
    const { sessionRuntime } = await import("../src/store/session-runtime.js");
    const ctrl = sessionRuntime.getController()!;
    const pin = useSessionStore.getState().lobby!.pin;
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "guest-1",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin, displayName: "Jugador" }),
    });

    await waitFor(() => {
      expect(screen.getByTestId("lobby-seat-name-0").textContent).toBe("Jugador 1");
      expect(screen.getByTestId("lobby-seat-name-1").textContent).toBe("Jugador 2");
    });

    // Host swaps Silla 2 (seat 1) with Silla 3 (seat 2) -> "Jugador 2" becomes "Jugador 3"
    await useSessionStore.getState().swapSeats(1, 2);
    await waitFor(() => {
      expect(screen.getByTestId("lobby-seat-name-0").textContent).toBe("Jugador 1");
      expect(screen.getByTestId("lobby-seat-name-2").textContent).toBe("Jugador 3");
    });

    // Host renames guest in Silla 3 to "Lucía" -> Silla 1 returns to "Jugador"
    fireEvent.click(screen.getByTestId("rename-seat-btn-2"));
    fireEvent.change(screen.getByTestId("rename-seat-input-2"), { target: { value: "Lucía" } });
    fireEvent.click(screen.getByTestId("rename-seat-save-2"));
    await waitFor(() => {
      expect(screen.getByTestId("lobby-seat-name-0").textContent).toBe("Jugador");
      expect(screen.getByTestId("lobby-seat-name-2").textContent).toBe("Lucía");
    });

    // Disconnected guest shows only the compact kick icon button next to rename (no redundant full-width button)
    ctrl.handleInboundEvent({ kind: "peerDisconnected", peerId: "guest-1" });
    await waitFor(() => expect(screen.getByText("Reconectando")).toBeTruthy());
    expect(screen.getByTestId("kick-seat-btn-2")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Echar de la sala$/i })).toBeNull();

    // Host kicks "Lucía" from Silla 3 -> seat returns to empty, then assigns CPU · Profesional
    fireEvent.click(screen.getByTestId("kick-seat-btn-2"));
    await waitFor(() => expect(useSessionStore.getState().lobby?.seats[2].kind).toBe("EMPTY"));

    const seat3Select = screen.getByLabelText("Configurar asiento 3") as HTMLSelectElement;
    const optionTexts = Array.from(seat3Select.options).map((o) => o.textContent);
    expect(optionTexts).toContain("CPU · Profesional");
    expect(optionTexts).toContain("CPU · Avanzada");
    fireEvent.change(seat3Select, { target: { value: "EXTREMA" } });
    await waitFor(() => {
      expect(useSessionStore.getState().lobby?.seats[2]).toMatchObject({ kind: "BOT", displayName: "CPU 3", botProfile: "EXTREMA" });
    });
    expect(screen.getByTestId("lobby-seat-card-2").textContent).toContain("Asiento CPU");
    expect(screen.getByTestId("lobby-seat-card-2").textContent).not.toContain("Asiento CPU · Profesional");

    const startBtn = screen.getByRole("button", { name: /^Empezar$/i }) as HTMLButtonElement;
    expect(startBtn.disabled).toBe(false);
    fireEvent.click(startBtn);

    await waitFor(() => expect(screen.getByTestId("game-table-screen")).toBeTruthy());
    expect(useSessionStore.getState().lobby?.seats[1]).toMatchObject({ kind: "BOT", displayName: "CPU 2", botProfile: "EXTREMA" });
    expect(useSessionStore.getState().lobby?.seats[2]).toMatchObject({ kind: "BOT", displayName: "CPU 3", botProfile: "EXTREMA" });
  });

  it("renders all 11 progressive RulesManualModal chapters, Tembleque glossary, '¡Fuera!', and zero 'Adentro'", async () => {
    setPlatformAdapterForTesting(new MockNativeHostAdapter());
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /^Reglamento$/i }));
    const modal = screen.getByTestId("rules-manual-modal");
    expect(modal).toBeTruthy();
    expect(RULES_CHAPTERS.length).toBe(11);
    expect(screen.queryByTestId("rules-chapter-tab-estrategia-optima")).toBeNull();

    const visitedTexts: string[] = [modal.textContent ?? ""];
    for (let i = 1; i < RULES_CHAPTERS.length; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: /Capítulo siguiente/i }));
      const text = screen.getByTestId("rules-manual-modal").textContent ?? "";
      expect(text).not.toMatch(BANNED_UI_TERMS);
      visitedTexts.push(text);
    }

    const fullManualText = visitedTexts.join("\n");
    for (const term of ["Cerdos", "Mus corrido y sin señas", "Para salirse", "¡Fuera!", "Solomillo", "Barco", "Besugo", "Duples Gallegos", "La Ley del Mus", "La Rebonita", "El Perete", "Mus Negro", "Equidistante", "Las de Madrid"]) {
      expect(fullManualText).toContain(term);
    }
    expect(fullManualText).not.toMatch(BANNED_UI_TERMS);

    // Jump directly to Tembleque glossary tab and verify La Rebonita card SVGs
    fireEvent.click(screen.getByTestId("rules-chapter-tab-vocabulario-castizo"));
    expect(screen.getByTestId("rules-card-bastos_7")).toBeTruthy();
    expect(screen.getByTestId("rules-card-espadas_7")).toBeTruthy();
    expect(screen.getByTestId("rules-card-copas_7")).toBeTruthy();
    expect(screen.getByTestId("rules-card-oros_10")).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("rules-manual-modal")).toBeNull();

    // Open RulesManualModal in GameTable mobile compact menu
    fireEvent.click(screen.getByRole("button", { name: /^Abrir mesa local$/i }));
    await waitFor(() => expect(screen.getByText("Pase de entrada a la mesa")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: /^Empezar$/i }));
    await waitFor(() => expect(screen.getByTestId("game-table-screen")).toBeTruthy());

    act(() => {
      setWindowViewport(360, 780);
    });
    fireEvent.click(screen.getByRole("button", { name: /Opciones de mesa/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Reglamento del Mus/i }));
    expect(screen.getByTestId("rules-manual-modal")).toBeTruthy();
  });

  it("hides QR network selector when only Wi-Fi or Hotspot is active, and shows it defaulting to Wi-Fi when both coexist", async () => {
    setPlatformAdapterForTesting(new MockNativeHostAdapter());
    await useSessionStore.getState().startHostLanRoom("Mesa Red");

    // 1. Only Wi-Fi active -> no selector, uses Wi-Fi URL
    useSessionStore.setState({
      hostServerInfo: {
        port: 6498, pin: "4821", roomName: "Mesa Red",
        interfaces: [{ name: "wlan0", ip: "192.168.10.243", priority: 100, kind: "wifi" }],
        primaryUrl: "http://192.168.10.243:6498/?pin=4821", allUrls: ["http://192.168.10.243:6498/?pin=4821"],
      },
      selectedQrUrl: null,
    });

    render(<App />);
    expect(await screen.findByText("Mesa Red")).toBeTruthy();
    expect(screen.queryByTestId("qr-network-mode-selector")).toBeNull();
    expect(screen.getByTestId("qr-active-url").textContent).toContain("192.168.10.243:6498");

    // 2. Only Hotspot active -> no selector, uses Hotspot URL
    act(() => {
      useSessionStore.setState({
        hostServerInfo: {
          port: 6498, pin: "4821", roomName: "Mesa Red",
          interfaces: [{ name: "swlan0", ip: "192.168.43.1", priority: 92, kind: "hotspot" }],
          primaryUrl: "http://192.168.43.1:6498/?pin=4821", allUrls: ["http://192.168.43.1:6498/?pin=4821"],
        },
        selectedQrUrl: null,
      });
    });
    expect(screen.queryByTestId("qr-network-mode-selector")).toBeNull();
    expect(screen.getByTestId("qr-active-url").textContent).toContain("192.168.43.1:6498");

    // 3. Wi-Fi + Hotspot coexisting -> selector appears, defaults to Wi-Fi, can switch to Hotspot
    act(() => {
      useSessionStore.setState({
        hostServerInfo: {
          port: 6498, pin: "4821", roomName: "Mesa Red",
          interfaces: [
            { name: "wlan0", ip: "192.168.10.243", priority: 100, kind: "wifi" },
            { name: "swlan0", ip: "192.168.43.1", priority: 92, kind: "hotspot" },
          ],
          primaryUrl: "http://192.168.10.243:6498/?pin=4821",
          allUrls: ["http://192.168.10.243:6498/?pin=4821", "http://192.168.43.1:6498/?pin=4821"],
        },
        selectedQrUrl: null,
      });
    });

    expect(screen.getByTestId("qr-network-mode-selector")).toBeTruthy();
    expect(screen.getByTestId("qr-active-url").textContent).toContain("192.168.10.243:6498");

    fireEvent.click(screen.getByTestId("qr-network-hotspot"));
    expect(screen.getByTestId("qr-active-url").textContent).toContain("192.168.43.1:6498");

    fireEvent.click(screen.getByTestId("qr-network-wifi"));
    expect(screen.getByTestId("qr-active-url").textContent).toContain("192.168.10.243:6498");
  });
});
