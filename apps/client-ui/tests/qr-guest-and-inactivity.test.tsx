// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { applyGameAction, createMatch, DEFAULT_ROOM_RULES } from "@musete/mus-engine";
import {
  ROOM_INACTIVITY_TIMEOUT_MS,
  ServerMessageSchema,
  projectPlayerView,
  type ServerMessage,
} from "@musete/shared-protocol";
import { App } from "../src/App.js";
import {
  WebPlatformAdapter,
  setPlatformAdapterForTesting,
  type DiscoveredLanRoom,
  type HostInboundEvent,
  type HostServerInfo,
  type LanInterfaceCandidate,
  type PlatformAdapter,
  type ReleaseWakeLockFn,
  type StartLanHostConfig,
  type StopScanFn,
} from "../src/adapters/index.js";
import {
  HostMatchController,
  createInitialLobbyState,
  loadHostMatchSnapshot,
  saveHostMatchSnapshot,
  type SnapshotStorageBackend,
} from "../src/host/index.js";
import {
  getSavedGuestReconnectToken,
  purgeStaleOrOtherRoomGuestTokens,
  saveGuestReconnectToken,
  useSessionStore,
} from "../src/store/index.js";

class ControllableQrWebSocket {
  public static readonly CONNECTING = 0;
  public static readonly OPEN = 1;
  public static readonly CLOSING = 2;
  public static readonly CLOSED = 3;
  public static instances: ControllableQrWebSocket[] = [];

  public readyState = 0;
  public sentFrames: string[] = [];
  public onopen: (() => void) | null = null;
  public onmessage: ((ev: { data: string }) => void) | null = null;
  public onerror: (() => void) | null = null;
  public onclose: (() => void) | null = null;

  public constructor(public readonly url: string) {
    ControllableQrWebSocket.instances.push(this);
  }
  public send(data: string): void { this.sentFrames.push(data); }
  public close(): void { this.readyState = 3; this.onclose?.(); }
  public simulateOpen(): void { this.readyState = 1; this.onopen?.(); }
  public simulateServerFrame(payload: ServerMessage): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }
}

class MockLanAdapter implements PlatformAdapter {
  public readonly kind = "tauri" as const;
  public readonly sentByPeer = new Map<string, ServerMessage[]>();
  public canHostLanServer(): boolean { return true; }
  public async getLanInterfaces(): Promise<LanInterfaceCandidate[]> { return []; }
  public async startLanHost(c: StartLanHostConfig, _cb: (e: HostInboundEvent) => void): Promise<HostServerInfo> {
    return { port: 6498, pin: c.pin, roomName: c.roomName, interfaces: [], primaryUrl: `http://192.168.43.1:6498/?pin=${c.pin}`, allUrls: [] };
  }
  public async stopLanHost(): Promise<void> {}
  public async sendToPeer(peerId: string, jsonPayload: string): Promise<void> {
    const parsed = ServerMessageSchema.parse(JSON.parse(jsonPayload));
    this.sentByPeer.set(peerId, [...(this.sentByPeer.get(peerId) ?? []), parsed]);
  }
  public async broadcastToPeers(): Promise<number> { return 0; }
  public async scanLanRooms(_cb: (r: DiscoveredLanRoom) => void): Promise<StopScanFn> { return async () => {}; }
  public async requestWakeLock(): Promise<ReleaseWakeLockFn> { return async () => {}; }
}

class MemoryStore implements SnapshotStorageBackend {
  private readonly map = new Map<string, string>();
  public getItem(k: string): string | null { return this.map.get(k) ?? null; }
  public setItem(k: string, v: string): void { this.map.set(k, v); }
  public removeItem(k: string): void { this.map.delete(k); }
}

describe("Direct QR Web Guest Entry, Token Hygiene & 10-Min Room Inactivity", () => {
  const originalWebSocket = globalThis.WebSocket;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    ControllableQrWebSocket.instances = [];
    globalThis.WebSocket = ControllableQrWebSocket as unknown as typeof WebSocket;
  });

  afterEach(async () => {
    window.history.replaceState({}, "", "/");
    await useSessionStore.getState().leaveSession();
    setPlatformAdapterForTesting(null);
    vi.useRealTimers();
    globalThis.WebSocket = originalWebSocket;
    cleanup();
  });

  it("auto-joins directly from QR URL without HomeScreen or prompt, and hides all leave buttons", async () => {
    setPlatformAdapterForTesting(new WebPlatformAdapter());
    window.history.replaceState({}, "", "/?pin=4821");

    render(<App />);

    // Never renders HomeScreen or QR prompt while connecting
    expect(screen.getByTestId("qr-guest-status-screen")).toBeTruthy();
    expect(screen.queryByText("Crear sala")).toBeNull();
    expect(screen.queryByText(/Invitación directa a mesa detectada/i)).toBeNull();

    await act(async () => {
      await Promise.resolve();
    });
    const ws = ControllableQrWebSocket.instances[0]!;
    expect(ws).toBeTruthy();

    const lobby = createInitialLobbyState({ roomName: "Mesa QR", pin: "4821", hostDisplayName: "Anfitrión" });
    act(() => {
      ws.simulateOpen();
      ws.simulateServerFrame({
        type: "WELCOME_SESSION",
        assignedSeat: 1,
        reconnectToken: "musete-s1-0123456789abcdef",
        lobby: {
          ...lobby,
          seats: { ...lobby.seats, 1: { kind: "HUMAN", seat: 1, displayName: "Invitado", connected: true, isHost: false } },
        },
        playerView: null,
      });
    });

    // Directly in LobbyScreen, zero leave button
    expect(screen.getByText("Mesa QR")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Salir de la sala/i })).toBeNull();

    // Transition to active GameTableScreen -> FloatingTableMenu has no "Salir de la mesa"
    const started = applyGameAction(createMatch({ config: DEFAULT_ROOM_RULES, rngSeed: 123 }), { type: "START_MATCH" });
    if (!started.ok) throw new Error(started.message);
    act(() => {
      ws.simulateServerFrame({
        type: "PLAYER_VIEW_SYNC",
        seq: 1,
        playerView: projectPlayerView(started.state, 1),
        events: [...started.events],
      });
    });

    expect(screen.getByTestId("game-table-screen")).toBeTruthy();
    fireEvent.click(screen.getByTestId("table-options-menu-button"));
    expect(screen.queryByRole("menuitem", { name: /Salir de la mesa/i })).toBeNull();

    // Non-host guest cannot see or modify animation speed, but receives host speed updates
    expect(screen.queryByTestId("animation-speed-toggle")).toBeNull();
    act(() => {
      ws.simulateServerFrame({
        type: "LOBBY_UPDATED",
        lobby: { ...lobby, animationSpeed: "FAST" },
      });
    });
    expect(localStorage.getItem("musete.animationSpeed")).toBe("FAST");

    // Vaca finishes -> HandShowdownModal offers "Iniciar siguiente vaca" (never "Volver al inicio")
    const finishedState = {
      ...started.state,
      phase: "ORDAGO_SHOWDOWN" as const,
      gamesWon: { TEAM_A: 2, TEAM_B: 0 },
      vacasWon: { TEAM_A: 1, TEAM_B: 0 },
      matchWinnerTeam: "TEAM_A" as const,
      hand: {
        ...started.state.hand!,
        showdown: {
          kind: "ORDAGO_RESOLVED" as const,
          steps: [{ lance: "GRANDE" as const, winningTeam: "TEAM_A" as const, winningSeat: 0 as const, pointsAwarded: 40, reason: "Órdago aceptado a GRANDE", gameClosedHere: true }],
          revealedHands: started.state.hand!.hands,
          ordagoLance: "GRANDE" as const,
          gameWinnerTeam: "TEAM_A" as const,
        },
      },
    };
    act(() => {
      ws.simulateServerFrame({
        type: "PLAYER_VIEW_SYNC",
        seq: 2,
        playerView: projectPlayerView(finishedState, 1),
        events: [],
      });
    });

    expect(screen.getByTestId("hand-showdown-modal").textContent).toContain("Pareja A gana la vaca");
    expect(screen.getByRole("button", { name: /Iniciar siguiente vaca/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Volver al inicio/i })).toBeNull();

    // When room closes, guest lands on QrGuestStatusScreen (not HomeScreen) and stops reconnecting
    act(() => {
      ws.simulateServerFrame({
        type: "ROOM_CLOSED",
        reason: "INACTIVITY_TIMEOUT",
        message: "La sala se ha cerrado tras 10 minutos de inactividad.",
      });
    });
    expect(screen.getByTestId("qr-guest-status-screen").textContent).toContain(
      "La sala se ha cerrado tras 10 minutos de inactividad."
    );
    expect(screen.queryByText("Crear sala")).toBeNull();
    expect(getSavedGuestReconnectToken("4821")).toBeUndefined();
  });

  it("purges old/other-room tokens when joining another room on another day", () => {
    const day1 = 1_700_000_000_000;
    saveGuestReconnectToken("4821", "musete-s1-day1token000000", day1);
    expect(getSavedGuestReconnectToken("4821", day1 + 60_000)).toBe("musete-s1-day1token000000");

    // > 10 minutes later on the same PIN: token automatically expires
    expect(
      getSavedGuestReconnectToken("4821", day1 + ROOM_INACTIVITY_TIMEOUT_MS + 1000)
    ).toBeUndefined();

    // Joining a different room PIN purges tokens from previous rooms immediately
    saveGuestReconnectToken("4821", "musete-s1-fresh0000000000", day1);
    purgeStaleOrOtherRoomGuestTokens("9315", day1 + 30_000);
    expect(getSavedGuestReconnectToken("4821", day1 + 30_000)).toBeUndefined();
  });

  it("closes room after 10 minutes of real inactivity (ignoring PINGs) and expires stale snapshots", async () => {
    const adapter = new MockLanAdapter();
    const storage = new MemoryStore();
    const onTimeout = vi.fn();

    const controller = new HostMatchController({
      adapter,
      roomName: "Mesa 10 Minutos",
      pin: "7744",
      hostDisplayName: "Host",
      storage,
      onInactivityTimeout: onTimeout,
    });
    controller.connectLocalHostSession();
    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "guest-web-1",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "7744", displayName: "Móvil" }),
    });

    // Advance 6 minutes while sending periodic PINGs -> room stays alive, but timer is NOT reset by PING
    vi.advanceTimersByTime(6 * 60 * 1000);
    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "guest-web-1",
      rawJson: JSON.stringify({ type: "PING", clientTimestamp: Date.now() }),
    });
    expect(onTimeout).not.toHaveBeenCalled();

    // Real lobby action at minute 6 resets the 10-minute window
    await controller.getLocalLoopbackTransport().send({
      type: "UPDATE_ROOM_RULES",
      rules: { targetScore: 30 },
    });
    vi.advanceTimersByTime(9 * 60 * 1000);
    expect(onTimeout).not.toHaveBeenCalled();

    // Reaching 10 full minutes since last real action closes the room and notifies guests
    vi.advanceTimersByTime(60 * 1000 + 50);
    expect(onTimeout).toHaveBeenCalledTimes(1);
    const guestFrames = adapter.sentByPeer.get("guest-web-1") ?? [];
    expect(guestFrames[guestFrames.length - 1]).toMatchObject({
      type: "ROOM_CLOSED",
      reason: "INACTIVITY_TIMEOUT",
    });
    expect(loadHostMatchSnapshot(storage)).toBeNull();

    // Saved snapshot older than 10 minutes is discarded on load
    saveHostMatchSnapshot(
      {
        version: 1,
        savedAt: Date.now(),
        seq: 1,
        lobby: controller.getLobbyState(),
        matchState: controller.getAuthoritativeMatchState(),
        seatTokens: { 0: "musete-s0-0123456789abcdef", 1: "musete-s1-0123456789abcdef", 2: "musete-s2-0123456789abcdef", 3: "musete-s3-0123456789abcdef" },
        lastProcessedSeqBySeat: { 0: 0, 1: 0, 2: 0, 3: 0 },
      },
      storage
    );
    expect(
      loadHostMatchSnapshot(storage, Date.now() + ROOM_INACTIVITY_TIMEOUT_MS + 5000)
    ).toBeNull();
  });
});
