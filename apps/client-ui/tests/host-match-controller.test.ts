import { afterEach, describe, expect, it, vi } from "vitest";
import { applyGameAction, createMatch } from "@musete/mus-engine";
import { ServerMessageSchema, type ServerMessage } from "@musete/shared-protocol";
import type {
  DiscoveredLanRoom,
  HostInboundEvent,
  HostServerInfo,
  LanInterfaceCandidate,
  PlatformAdapter,
  ReleaseWakeLockFn,
  StartLanHostConfig,
  StopScanFn,
} from "../src/adapters/index.js";
import {
  CpuTurnScheduler,
  HostMatchController,
  computeHumanCpuDelayMs,
  loadHostMatchSnapshot,
  type SnapshotStorageBackend,
} from "../src/host/index.js";

class MockHostPlatformAdapter implements PlatformAdapter {
  public readonly kind = "tauri" as const;
  public readonly sentByPeer = new Map<string, ServerMessage[]>();

  public canHostLanServer(): boolean { return true; }
  public async getLanInterfaces(): Promise<LanInterfaceCandidate[]> {
    return [{ name: "ap0", ip: "192.168.43.1", priority: 100, kind: "hotspot" }];
  }
  public async startLanHost(config: StartLanHostConfig, _onInbound: (event: HostInboundEvent) => void): Promise<HostServerInfo> {
    const url = `http://192.168.43.1:4173/?pin=${config.pin}`;
    return { port: 4173, pin: config.pin, roomName: config.roomName, interfaces: [{ name: "ap0", ip: "192.168.43.1", priority: 100, kind: "hotspot" }], primaryUrl: url, allUrls: [url] };
  }
  public async stopLanHost(): Promise<void> {}
  public async sendToPeer(peerId: string, jsonPayload: string): Promise<void> {
    const parsed = ServerMessageSchema.parse(JSON.parse(jsonPayload));
    const list = this.sentByPeer.get(peerId) ?? [];
    list.push(parsed);
    this.sentByPeer.set(peerId, list);
  }
  public async broadcastToPeers(): Promise<number> { return 0; }
  public async scanLanRooms(_cb: (room: DiscoveredLanRoom) => void): Promise<StopScanFn> { return async () => {}; }
  public async requestWakeLock(): Promise<ReleaseWakeLockFn> { return async () => {}; }
}

class MemorySnapshotStorage implements SnapshotStorageBackend {
  private readonly map = new Map<string, string>();
  public getItem(key: string): string | null { return this.map.get(key) ?? null; }
  public setItem(key: string, value: string): void { this.map.set(key, value); }
  public removeItem(key: string): void { this.map.delete(key); }
}

describe("HostMatchController, Auto-Fill CPUs & Human Cadence (T3.2 / T-GP-2.1)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("handles 4-player join, seat switching, anti-cheat unicast projection, and reconnection", async () => {
    const adapter = new MockHostPlatformAdapter();
    const storage = new MemorySnapshotStorage();
    const controller = new HostMatchController({
      adapter,
      roomName: "Mesa Bar Central",
      pin: "4821",
      hostDisplayName: "Carlos",
      rngSeed: 999,
      botThinkDelayMs: 0,
      storage,
    });

    const hostMessages: ServerMessage[] = [];
    controller.getLocalLoopbackTransport().onMessage((m) => hostMessages.push(m));
    controller.connectLocalHostSession();

    controller.handleInboundEvent({ kind: "peerMessage", peerId: "peer-1", rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "0000", displayName: "Ana" }) });
    expect(adapter.sentByPeer.get("peer-1")?.[0]?.type).toBe("ACTION_REJECTED");

    controller.handleInboundEvent({ kind: "peerMessage", peerId: "peer-1", rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "4821", displayName: "Ana" }) });
    controller.handleInboundEvent({ kind: "peerMessage", peerId: "peer-2", rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "4821", displayName: "Luis" }) });

    await controller.getLocalLoopbackTransport().send({ type: "CONFIGURE_BOT_SEAT", seat: 3, botProfile: "ESTANDAR" });
    await controller.getLocalLoopbackTransport().send({ type: "UPDATE_ANIMATION_SPEED", animationSpeed: "FAST" });
    expect(controller.getLobbyState().animationSpeed).toBe("FAST");
    controller.handleInboundEvent({ kind: "peerMessage", peerId: "peer-1", rawJson: JSON.stringify({ type: "UPDATE_ANIMATION_SPEED", animationSpeed: "OFF" }) });
    expect(controller.getLobbyState().animationSpeed).toBe("FAST");
    expect(controller.getLobbyState().seats[1].kind).toBe("HUMAN");
    expect(controller.getLobbyState().seats[2].kind).toBe("HUMAN");
    expect(controller.getLobbyState().seats[3]).toMatchObject({ kind: "BOT", displayName: "CPU 4" });

    await controller.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });

    const peer1Frames = adapter.sentByPeer.get("peer-1") ?? [];
    const peer1Welcome = peer1Frames.find((f) => f.type === "WELCOME_SESSION");
    const peer1Sync = peer1Frames.find((f) => f.type === "PLAYER_VIEW_SYNC");
    expect(peer1Welcome?.type).toBe("WELCOME_SESSION");
    expect(peer1Sync?.type).toBe("PLAYER_VIEW_SYNC");

    if (peer1Sync?.type === "PLAYER_VIEW_SYNC") {
      expect(peer1Sync.playerView.viewerSeat).toBe(1);
      expect(peer1Sync.playerView.hand?.myHand).toHaveLength(4);
      const rawSent = JSON.stringify(peer1Sync);
      expect(rawSent).not.toContain("drawPile\":");
      expect(rawSent).not.toContain("rngSeed");
    }

    const token = peer1Welcome?.type === "WELCOME_SESSION" ? peer1Welcome.reconnectToken : "";
    controller.handleInboundEvent({ kind: "peerDisconnected", peerId: "peer-1" });
    expect(controller.getLobbyState().seats[1]).toMatchObject({ kind: "HUMAN", connected: false });

    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "peer-1b",
      rawJson: JSON.stringify({ type: "RECONNECT_SESSION", pin: "4821", reconnectToken: token }),
    });
    expect(controller.getLobbyState().seats[1]).toMatchObject({ kind: "HUMAN", connected: true });

    const saved = loadHostMatchSnapshot(storage);
    expect(saved?.matchState.phase).toBe("SPEAK_MUS");

    const restored = new HostMatchController({ adapter, roomName: "Ignored", pin: "0000", hostDisplayName: "Carlos", restoreSnapshot: saved });
    expect(restored.getLobbyState().pin).toBe("4821");
    expect(restored.getAuthoritativeMatchState().phase).toBe("SPEAK_MUS");
    controller.dispose();
    restored.dispose();
  });

  it("auto-fills Seats 1..3 with CPUs when starting with only Host seated and refreshes crypto seed", async () => {
    const seenSeat0Hands = new Set<string>();

    for (let i = 0; i < 4; i += 1) {
      const adapter = new MockHostPlatformAdapter();
      const controller = new HostMatchController({
        adapter,
        roomName: "Mesa 1 Humano",
        pin: "1111",
        hostDisplayName: "Anfitrión",
        botThinkDelayMs: 0,
      });
      const hostFrames: ServerMessage[] = [];
      controller.getLocalLoopbackTransport().onMessage((m) => hostFrames.push(m));
      controller.connectLocalHostSession();

      expect(controller.getLobbyState().seats[1].kind).toBe("EMPTY");
      expect(controller.getLobbyState().seats[2].kind).toBe("EMPTY");
      expect(controller.getLobbyState().seats[3].kind).toBe("EMPTY");

      await controller.getLocalLoopbackTransport().send({
        type: "GAME_ACTION",
        seq: 1,
        action: { type: "START_MATCH" },
      });

      const lobby = controller.getLobbyState();
      expect(lobby.seats[0]).toMatchObject({ kind: "HUMAN", displayName: "Anfitrión" });
      expect(lobby.seats[1]).toMatchObject({ kind: "BOT", displayName: "CPU 2", botProfile: "EXTREMA" });
      expect(lobby.seats[2]).toMatchObject({ kind: "BOT", displayName: "CPU 3", botProfile: "EXTREMA" });
      expect(lobby.seats[3]).toMatchObject({ kind: "BOT", displayName: "CPU 4", botProfile: "EXTREMA" });
      expect(lobby.rules.signalsMode).toBe("DIGITAL_TACTIL");
      expect(controller.getAuthoritativeMatchState().config.signalsMode).toBe("DIGITAL_TACTIL");

      const types = hostFrames.map((f) => f.type);
      const lobbyIdx = types.indexOf("LOBBY_UPDATED");
      const syncIdx = types.indexOf("PLAYER_VIEW_SYNC");
      expect(lobbyIdx).toBeGreaterThanOrEqual(0);
      expect(syncIdx).toBeGreaterThan(lobbyIdx);
      expect(["SPEAK_MUS", "DISCARD"]).toContain(controller.getAuthoritativeMatchState().phase);

      const sig = controller.getAuthoritativeMatchState().hand?.hands[0].map((c) => c.id).join(",") ?? "";
      seenSeat0Hands.add(sig);
      controller.dispose();
    }

    expect(seenSeat0Hands.size).toBeGreaterThan(1);
  });

  it("auto-fills only empty seats (1 & 3) with 2 Humans (0 & 2) and blocks START_MATCH if guest is disconnected", async () => {
    const adapter = new MockHostPlatformAdapter();
    const controller = new HostMatchController({
      adapter,
      roomName: "Mesa Pareja Humana",
      pin: "2222",
      hostDisplayName: "Carlos",
      rngSeed: 42,
      botThinkDelayMs: 0,
    });
    const hostFrames: ServerMessage[] = [];
    controller.getLocalLoopbackTransport().onMessage((m) => hostFrames.push(m));
    controller.connectLocalHostSession();

    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "partner-peer",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "2222", displayName: "Marta", preferredSeat: 2 }),
    });
    expect(controller.getLobbyState().seats[2]).toMatchObject({ kind: "HUMAN", displayName: "Marta", connected: true });
    expect(controller.getLobbyState().seats[1].kind).toBe("EMPTY");
    expect(controller.getLobbyState().seats[3].kind).toBe("EMPTY");

    const partnerWelcome = adapter.sentByPeer.get("partner-peer")?.find((f) => f.type === "WELCOME_SESSION");
    const token = partnerWelcome?.type === "WELCOME_SESSION" ? partnerWelcome.reconnectToken : "";

    controller.handleInboundEvent({ kind: "peerDisconnected", peerId: "partner-peer" });
    await controller.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });

    const rejected = hostFrames.find((f) => f.type === "ACTION_REJECTED");
    expect(rejected).toMatchObject({ type: "ACTION_REJECTED", code: "GUEST_DISCONNECTED" });
    expect(controller.getAuthoritativeMatchState().phase).toBe("LOBBY");

    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "partner-peer-2",
      rawJson: JSON.stringify({ type: "RECONNECT_SESSION", pin: "2222", reconnectToken: token }),
    });

    await controller.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 2, action: { type: "START_MATCH" } });

    const lobby = controller.getLobbyState();
    expect(lobby.seats[0]).toMatchObject({ kind: "HUMAN", displayName: "Carlos" });
    expect(lobby.seats[1]).toMatchObject({ kind: "BOT", displayName: "CPU 2", botProfile: "EXTREMA" });
    expect(lobby.seats[2]).toMatchObject({ kind: "HUMAN", displayName: "Marta" });
    expect(lobby.seats[3]).toMatchObject({ kind: "BOT", displayName: "CPU 4", botProfile: "EXTREMA" });
    expect(controller.getAuthoritativeMatchState().phase).toBe("SPEAK_MUS");
    controller.dispose();

    const mixedController = new HostMatchController({
      adapter: new MockHostPlatformAdapter(),
      roomName: "Mesa Dos Parejas Mixtas",
      pin: "2223",
      hostDisplayName: "Carlos",
      rngSeed: 43,
      botThinkDelayMs: 0,
    });
    mixedController.connectLocalHostSession();
    mixedController.handleInboundEvent({
      kind: "peerMessage",
      peerId: "rival-human-peer",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "2223", displayName: "Luis", preferredSeat: 1 }),
    });
    await mixedController.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });
    const mixedLobby = mixedController.getLobbyState();
    expect(mixedLobby.seats[0]).toMatchObject({ kind: "HUMAN", displayName: "Carlos" });
    expect(mixedLobby.seats[1]).toMatchObject({ kind: "HUMAN", displayName: "Luis" });
    expect(mixedLobby.seats[2]).toMatchObject({ kind: "BOT", displayName: "CPU 3", botProfile: "EXTREMA" });
    expect(mixedLobby.seats[3]).toMatchObject({ kind: "BOT", displayName: "CPU 4", botProfile: "EXTREMA" });
    mixedController.dispose();
  });

  it("enforces human jitter delay bounds and cancels pending CPU timers cleanly on dispose()", async () => {
    let base = createMatch({ rngSeed: 77 });
    const started = applyGameAction(base, { type: "START_MATCH" });
    if (!started.ok) throw new Error("Failed start");
    base = started.state;

    for (const u of [0, 0.5, 0.999999]) {
      const musDelay = computeHumanCpuDelayMs({ type: "SPEAK_MUS", seat: 1, decision: "MUS" }, base, u);
      const pasoDelay = computeHumanCpuDelayMs({ type: "LANCE_PASO", seat: 1 }, base, u);
      const discardDelay = computeHumanCpuDelayMs({ type: "SUBMIT_DISCARD", seat: 1, cardIds: ["oros_1"] }, base, u);
      const stdBetDelay = computeHumanCpuDelayMs({ type: "LANCE_ENVIDO", seat: 1, amount: 2 }, base, u);
      const highBetDelay = computeHumanCpuDelayMs({ type: "LANCE_ENVIDO", seat: 1, amount: 5 }, base, u);
      const ordagoDelay = computeHumanCpuDelayMs({ type: "LANCE_ORDAGO", seat: 1 }, base, u);

      expect(musDelay).toBeGreaterThanOrEqual(700);
      expect(musDelay).toBeLessThanOrEqual(1100);
      expect(pasoDelay).toBeGreaterThanOrEqual(700);
      expect(pasoDelay).toBeLessThanOrEqual(1100);
      expect(discardDelay).toBeGreaterThanOrEqual(900);
      expect(discardDelay).toBeLessThanOrEqual(1400);
      expect(stdBetDelay).toBeGreaterThanOrEqual(850);
      expect(stdBetDelay).toBeLessThanOrEqual(1300);
      expect(highBetDelay).toBeGreaterThanOrEqual(1100);
      expect(highBetDelay).toBeLessThanOrEqual(1800);
      expect(ordagoDelay).toBeGreaterThanOrEqual(1100);
      expect(ordagoDelay).toBeLessThanOrEqual(1800);
    }

    vi.useFakeTimers();
    const scheduler = new CpuTurnScheduler();
    const spy = vi.fn();
    scheduler.schedule(950, spy);
    expect(scheduler.hasPending()).toBe(true);
    scheduler.dispose();
    expect(scheduler.hasPending()).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(spy).not.toHaveBeenCalled();

    const adapter = new MockHostPlatformAdapter();
    const liveController = new HostMatchController({
      adapter,
      roomName: "Mesa Live Cadence",
      pin: "3333",
      hostDisplayName: "Carlos",
      fillWithBots: true,
      rngSeed: 101,
    });
    liveController.connectLocalHostSession();
    await liveController.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });
    await liveController.getLocalLoopbackTransport().send({
      type: "GAME_ACTION",
      seq: 2,
      action: { type: "SPEAK_MUS", seat: 0, decision: "MUS" },
    });

    expect(liveController.getAuthoritativeMatchState().hand?.activeSeat).toBe(1);
    liveController.dispose();
    vi.advanceTimersByTime(10_000);
    expect(liveController.getAuthoritativeMatchState().hand?.activeSeat).toBe(1);
  });
});
