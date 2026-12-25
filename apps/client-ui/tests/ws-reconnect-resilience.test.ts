// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createInitialLobbyState, HostMatchController } from "../src/host/index.js";
import { WebPlatformAdapter, WsClientTransport } from "../src/adapters/index.js";

class ControllableWebSocket {
  public static readonly CONNECTING = 0;
  public static readonly OPEN = 1;
  public static readonly CLOSING = 2;
  public static readonly CLOSED = 3;
  public static instances: ControllableWebSocket[] = [];

  public readyState = 0;
  public sentFrames: string[] = [];
  public onopen: (() => void) | null = null;
  public onmessage: ((ev: { data: string }) => void) | null = null;
  public onerror: (() => void) | null = null;
  public onclose: (() => void) | null = null;

  public constructor(public readonly url: string) {
    ControllableWebSocket.instances.push(this);
  }

  public send(data: string): void {
    this.sentFrames.push(data);
  }

  public close(): void {
    this.readyState = 3;
    this.onclose?.();
  }

  public simulateOpen(): void {
    this.readyState = 1;
    this.onopen?.();
  }

  public simulateServerFrame(payload: unknown): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }

  public simulateDrop(): void {
    this.readyState = 3;
    this.onclose?.();
  }
}

describe("WsClientTransport & HostPeerRegistry LAN Reconnection Resilience (BUG-018)", () => {
  const originalWebSocket = globalThis.WebSocket;

  beforeEach(() => {
    vi.useFakeTimers();
    ControllableWebSocket.instances = [];
    globalThis.WebSocket = ControllableWebSocket as unknown as typeof WebSocket;
  });

  afterEach(() => {
    vi.useRealTimers();
    globalThis.WebSocket = originalWebSocket;
  });

  it("aborts hung CONNECTING sockets on timeout, ignores stale onclose, sends PINGs, and flushes queued actions on reconnect", async () => {
    const lobby = createInitialLobbyState({
      roomName: "Mesa Test",
      pin: "4821",
      hostDisplayName: "Host",
    });

    const transport = new WsClientTransport({
      wsUrl: "ws://192.168.10.243:4173/ws",
      pin: "4821",
      displayName: "Jugador 3",
      connectTimeoutMs: 1000,
      heartbeatIntervalMs: 2000,
    });

    const connectPromise = transport.connect();
    const ws1 = ControllableWebSocket.instances[0]!;
    ws1.simulateOpen();
    await connectPromise;

    ws1.simulateServerFrame({
      type: "WELCOME_SESSION",
      assignedSeat: 2,
      reconnectToken: "musete-s2-abc123",
      lobby,
      playerView: null,
    });
    expect(transport.getState()).toBe("CONNECTED");

    // Verify 2s heartbeat sends PING frame
    vi.advanceTimersByTime(2000);
    expect(ws1.sentFrames.some((f) => f.includes('"type":"PING"'))).toBe(true);
    ws1.simulateServerFrame({
      type: "PONG",
      clientTimestamp: Date.now(),
      serverTimestamp: Date.now(),
    });

    // Simulate Wi-Fi drop on ws1 -> immediate attempt 0 creates ws2 which hangs in CONNECTING
    ws1.simulateDrop();
    expect(transport.getState()).toBe("RECONNECTING");
    vi.advanceTimersByTime(10);
    const ws2 = ControllableWebSocket.instances[1]!;
    expect(ws2.readyState).toBe(0);

    // Player taps "Mus" while ws2 is still reconnecting -> queues without throwing "WebSocket is not open"
    await expect(
      transport.send({
        type: "GAME_ACTION",
        seq: 5,
        action: { type: "SPEAK_MUS", seat: 2, decision: "MUS" },
      })
    ).resolves.toBeUndefined();

    // ws2 hangs past connectTimeoutMs (1000ms) -> aborted and ws3 opens
    vi.advanceTimersByTime(1300);
    const ws3 = ControllableWebSocket.instances[ControllableWebSocket.instances.length - 1]!;
    expect(ws3).not.toBe(ws2);
    ws3.simulateOpen();

    // Even if stale ws2 fires a delayed close callback, ws3 remains CONNECTED
    ws2.onclose?.();
    expect(transport.getState()).toBe("CONNECTED");

    ws3.simulateServerFrame({
      type: "WELCOME_SESSION",
      assignedSeat: 2,
      reconnectToken: "musete-s2-abc123",
      lobby,
      playerView: null,
    });

    // Queued SPEAK_MUS action was automatically flushed after WELCOME_SESSION
    expect(ws3.sentFrames.some((f) => f.includes('"SPEAK_MUS"'))).toBe(true);

    await transport.disconnect();
  });

  it("resets lastProcessedSeqBySeat on RECONNECT_SESSION so browser reload (seq = 2) works on first tap", () => {
    const controller = new HostMatchController({
      adapter: new WebPlatformAdapter(),
      roomName: "Mesa Reload",
      pin: "1234",
      hostDisplayName: "Host",
      fillWithBots: false,
      rngSeed: 42,
    });
    controller.connectLocalHostSession();

    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "guest-p1",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "1234", displayName: "Móvil" }),
    });
    const token = controller["peers"].seatTokens[1];

    // Guest selects seat 2 with high seq = 10 before reloading browser
    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "guest-p1",
      rawJson: JSON.stringify({ type: "SELECT_SEAT", targetSeat: 2 }),
    });
    controller["peers"].lastProcessedSeqBySeat[2] = 10;

    // Host starts match (auto-fills empty seats 1 & 3 with CPUs; seat 0 is Mano in corrido)
    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "__HOST_LOCAL__",
      rawJson: JSON.stringify({ type: "GAME_ACTION", seq: 2, action: { type: "START_MATCH" } }),
    });
    void controller.getLocalLoopbackTransport().send({
      type: "GAME_ACTION",
      seq: 2,
      action: { type: "START_MATCH" },
    });

    // Guest browser reloads (new peerId, seq resets to 2) and reconnects with saved token
    controller.handleInboundEvent({ kind: "peerDisconnected", peerId: "guest-p1" });
    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "guest-p2",
      rawJson: JSON.stringify({
        type: "RECONNECT_SESSION",
        pin: "1234",
        reconnectToken: token,
      }),
    });

    expect(controller["peers"].lastProcessedSeqBySeat[2]).toBe(-1);

    // If guest scans the QR from a fresh browser / incognito without reconnectToken, JOIN_ROOM reclaims disconnected seat 2
    controller.handleInboundEvent({ kind: "peerDisconnected", peerId: "guest-p2" });
    const disconnectedSeat2 = controller.getLobbyState().seats[2];
    expect(disconnectedSeat2.kind).toBe("HUMAN");
    if (disconnectedSeat2.kind === "HUMAN") {
      expect(disconnectedSeat2.connected).toBe(false);
    }
    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "guest-p3-fresh-qr",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "1234", displayName: "Móvil" }),
    });
    expect(controller["peers"].getSeatByPeer("guest-p3-fresh-qr")).toBe(2);
    const reconnectedSeat2 = controller.getLobbyState().seats[2];
    if (reconnectedSeat2.kind === "HUMAN") {
      expect(reconnectedSeat2.connected).toBe(true);
    }
    controller.dispose();
  });
});
