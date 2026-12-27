import { describe, expect, it } from "vitest";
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
  HostMatchController,
  RECONNECT_TOKEN_GRACE_MS,
  loadHostMatchSnapshot,
  normalizeBasePlayerName,
  type SnapshotStorageBackend,
} from "../src/host/index.js";

class SecurityTestAdapter implements PlatformAdapter {
  public readonly kind = "tauri" as const;
  public readonly sentByPeer = new Map<string, ServerMessage[]>();
  public readonly disconnectedPeers: string[] = [];

  public canHostLanServer(): boolean { return true; }
  public async getLanInterfaces(): Promise<LanInterfaceCandidate[]> { return []; }
  public async startLanHost(cfg: StartLanHostConfig, _cb: (e: HostInboundEvent) => void): Promise<HostServerInfo> {
    return { port: 6498, pin: cfg.pin, roomName: cfg.roomName, interfaces: [], primaryUrl: `http://127.0.0.1:6498/?pin=${cfg.pin}`, allUrls: [] };
  }
  public async stopLanHost(): Promise<void> {}
  public async sendToPeer(peerId: string, jsonPayload: string): Promise<void> {
    const parsed = ServerMessageSchema.parse(JSON.parse(jsonPayload));
    this.sentByPeer.set(peerId, [...(this.sentByPeer.get(peerId) ?? []), parsed]);
  }
  public async disconnectPeer(peerId: string): Promise<void> {
    this.disconnectedPeers.push(peerId);
  }
  public async broadcastToPeers(): Promise<number> { return 0; }
  public async scanLanRooms(_cb: (r: DiscoveredLanRoom) => void): Promise<StopScanFn> { return async () => {}; }
  public async requestWakeLock(): Promise<ReleaseWakeLockFn> { return async () => {}; }
}

class MemStorage implements SnapshotStorageBackend {
  private readonly map = new Map<string, string>();
  public getItem(k: string): string | null { return this.map.get(k) ?? null; }
  public setItem(k: string, v: string): void { this.map.set(k, v); }
  public removeItem(k: string): void { this.map.delete(k); }
}

describe("Host LAN Security Hardening & Perete Snapshot Integrity", () => {
  it("blocks seat hijacking during 15s grace window, blocks hostSeat spoof, and disconnects kicked or oversized frames", async () => {
    const adapter = new SecurityTestAdapter();
    const storage = new MemStorage();
    const ctrl = new HostMatchController({
      adapter,
      roomName: "Mesa Segura",
      pin: "4821",
      hostDisplayName: "Carlos",
      rngSeed: 42,
      botThinkDelayMs: 0,
      storage,
    });
    ctrl.connectLocalHostSession();

    // Invisible Unicode characters are stripped so names cannot spoof "Carlos"
    expect(normalizeBasePlayerName("Carlos\u200B\u202E")).toBe("Carlos");
    expect(normalizeBasePlayerName("\u200B\u200C")).toBe("Jugador");

    // Oversized JSON frame (> 4096 chars) is rejected before JSON.parse and disconnects peer
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "dos-peer",
      rawJson: "x".repeat(5000),
    });
    expect(adapter.sentByPeer.get("dos-peer")?.[0]).toMatchObject({
      type: "ACTION_REJECTED",
      code: "PAYLOAD_TOO_LARGE",
    });
    await Promise.resolve();
    expect(adapter.disconnectedPeers).toContain("dos-peer");

    // Kick player bans peerId on same socket and triggers disconnectPeer
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "troll-peer",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "4821", displayName: "Troll" }),
    });
    await ctrl.getLocalLoopbackTransport().send({ type: "KICK_PLAYER", targetSeat: 1 });
    expect(adapter.disconnectedPeers).toContain("troll-peer");
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "troll-peer",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "4821", displayName: "Troll" }),
    });
    expect(ctrl.getLobbyState().seats[1].kind).toBe("EMPTY");

    // Remote peer cannot hijack hostSeat (0) even with host's token
    const hostToken = ctrl["peers"].seatTokens[0];
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "attacker-peer",
      rawJson: JSON.stringify({ type: "RECONNECT_SESSION", pin: "4821", reconnectToken: hostToken }),
    });
    expect(ctrl["peers"].getSeatByPeer("attacker-peer")).toBeUndefined();

    // Join legitimate guest "Laura" on seat 1 and start match (seats 2 & 3 auto-filled with CPUs)
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "laura-ws1",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "4821", displayName: "Laura" }),
    });
    const lauraToken = ctrl["peers"].seatTokens[1];
    await ctrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });

    // Laura suffers a 2s Wi-Fi micro-drop -> "Intruso" tries JOIN_ROOM -> blocked by 15s grace window!
    ctrl.handleInboundEvent({ kind: "peerDisconnected", peerId: "laura-ws1" });
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "intruder-ws",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "4821", displayName: "Intruso" }),
    });
    expect(adapter.sentByPeer.get("intruder-ws")?.[0]).toMatchObject({
      type: "ACTION_REJECTED",
      code: "ROOM_FULL",
    });
    // Laura's reconnectToken remains intact and she reconnects cleanly!
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "laura-ws2",
      rawJson: JSON.stringify({ type: "RECONNECT_SESSION", pin: "4821", reconnectToken: lauraToken }),
    });
    expect(ctrl["peers"].getSeatByPeer("laura-ws2")).toBe(1);

    // After >15s of disconnection, a replacement player can reclaim the abandoned seat
    ctrl.handleInboundEvent({ kind: "peerDisconnected", peerId: "laura-ws2" });
    ctrl["peers"].disconnectedAtBySeat[1] = Date.now() - RECONNECT_TOKEN_GRACE_MS - 1000;
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "reemplazo-ws",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "4821", displayName: "Amigo" }),
    });
    expect(ctrl["peers"].getSeatByPeer("reemplazo-ws")).toBe(1);
    ctrl.dispose();
  });

  it("preserves pereteForcedMus and peretePrioritySeats across snapshot save & restore", () => {
    const adapter = new SecurityTestAdapter();
    const storage = new MemStorage();
    const ctrl = new HostMatchController({
      adapter,
      roomName: "Mesa Perete",
      pin: "9988",
      hostDisplayName: "Host",
      fillWithBots: true,
      rngSeed: 12,
      botThinkDelayMs: 99999,
      storage,
    });
    ctrl.connectLocalHostSession();
    void ctrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });

    const cur = ctrl.getAuthoritativeMatchState();
    ctrl["matchState"] = {
      ...cur,
      phase: "DISCARD",
      hand: {
        ...cur.hand!,
        pereteForcedMus: true,
        peretePrioritySeats: [2],
        activeSeat: null,
      },
    };
    ctrl["persistSnapshot"]();

    const loaded = loadHostMatchSnapshot(storage);
    expect(loaded?.matchState.hand?.pereteForcedMus).toBe(true);
    expect(loaded?.matchState.hand?.peretePrioritySeats).toEqual([2]);
    ctrl.dispose();
  });

  it("supports instant LEAVE_ROOM in lobby, blocks boomerang reconnect after kick, and replaces mid-match kicked player with CPU", async () => {
    const adapter = new SecurityTestAdapter();
    const storage = new MemStorage();
    const ctrl = new HostMatchController({
      adapter,
      roomName: "Mesa Kick Instantáneo",
      pin: "5522",
      hostDisplayName: "Host",
      rngSeed: 7,
      botThinkDelayMs: 0,
      storage,
    });
    ctrl.connectLocalHostSession();

    // 1. Voluntary LEAVE_ROOM in LOBBY immediately frees the seat without leaving "Reconectando"
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "voluntary-peer",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "5522", displayName: "Pablo" }),
    });
    expect(ctrl.getLobbyState().seats[1].kind).toBe("HUMAN");
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "voluntary-peer",
      rawJson: JSON.stringify({ type: "LEAVE_ROOM" }),
    });
    expect(ctrl.getLobbyState().seats[1].kind).toBe("EMPTY");

    // 2. Disconnected guest kicked in LOBBY has its reconnectToken banned (receives KICKED_FROM_ROOM, never INVALID_RECONNECT_TOKEN)
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "dropped-peer-1",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "5522", displayName: "Diego" }),
    });
    const diegoToken = ctrl["peers"].seatTokens[1];
    ctrl.handleInboundEvent({ kind: "peerDisconnected", peerId: "dropped-peer-1" });
    await ctrl.getLocalLoopbackTransport().send({ type: "KICK_PLAYER", targetSeat: 1 });
    expect(ctrl.getLobbyState().seats[1].kind).toBe("EMPTY");

    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "dropped-peer-2",
      rawJson: JSON.stringify({ type: "RECONNECT_SESSION", pin: "5522", reconnectToken: diegoToken }),
    });
    expect(adapter.sentByPeer.get("dropped-peer-2")?.[0]).toMatchObject({
      type: "KICKED_FROM_ROOM",
    });

    // 3. Mid-match KICK_PLAYER works immediately at any time without waiting and converts seat to CPU · Profesional
    ctrl.handleInboundEvent({
      kind: "peerMessage",
      peerId: "midmatch-guest",
      rawJson: JSON.stringify({ type: "JOIN_ROOM", pin: "5522", displayName: "Elena" }),
    });
    await ctrl.getLocalLoopbackTransport().send({ type: "GAME_ACTION", seq: 1, action: { type: "START_MATCH" } });
    expect(ctrl.getAuthoritativeMatchState().phase).not.toBe("LOBBY");

    await ctrl.getLocalLoopbackTransport().send({ type: "KICK_PLAYER", targetSeat: 1 });
    expect(ctrl.getLobbyState().seats[1]).toMatchObject({
      kind: "BOT",
      botProfile: "EXTREMA",
    });
    expect(adapter.sentByPeer.get("midmatch-guest")?.some((m) => m.type === "KICKED_FROM_ROOM")).toBe(true);
    ctrl.dispose();
  });
});
