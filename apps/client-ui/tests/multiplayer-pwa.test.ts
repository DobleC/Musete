// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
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
import { HostMatchController, type SnapshotStorageBackend } from "../src/host/index.js";
import { registerPwaServiceWorker } from "../src/pwa/register-sw.js";

class FourWindowLanBridgeAdapter implements PlatformAdapter {
  public readonly kind = "tauri" as const;
  public readonly peerFrames = new Map<string, ServerMessage[]>();
  public readonly rawFramesByPeer = new Map<string, string[]>();

  public canHostLanServer(): boolean {
    return true;
  }
  public async getLanInterfaces(): Promise<LanInterfaceCandidate[]> {
    return [{ name: "wlan0", ip: "192.168.43.1", priority: 100, kind: "hotspot" }];
  }
  public async startLanHost(
    config: StartLanHostConfig,
    _onInbound: (event: HostInboundEvent) => void
  ): Promise<HostServerInfo> {
    return {
      port: 4173,
      pin: config.pin,
      roomName: config.roomName,
      interfaces: [{ name: "wlan0", ip: "192.168.43.1", priority: 100, kind: "hotspot" }],
      primaryUrl: `http://192.168.43.1:4173/?pin=${config.pin}`,
      allUrls: [`http://192.168.43.1:4173/?pin=${config.pin}`],
    };
  }
  public async stopLanHost(): Promise<void> {}
  public async sendToPeer(peerId: string, jsonPayload: string): Promise<void> {
    const rawList = this.rawFramesByPeer.get(peerId) ?? [];
    rawList.push(jsonPayload);
    this.rawFramesByPeer.set(peerId, rawList);

    const parsed = ServerMessageSchema.parse(JSON.parse(jsonPayload));
    const list = this.peerFrames.get(peerId) ?? [];
    list.push(parsed);
    this.peerFrames.set(peerId, list);
  }
  public async broadcastToPeers(): Promise<number> {
    return 0;
  }
  public async scanLanRooms(_cb: (room: DiscoveredLanRoom) => void): Promise<StopScanFn> {
    return async () => {};
  }
  public async requestWakeLock(): Promise<ReleaseWakeLockFn> {
    return async () => {};
  }
}

class InMemorySnapshotStore implements SnapshotStorageBackend {
  private readonly store = new Map<string, string>();
  public getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
  public setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
  public removeItem(key: string): void {
    this.store.delete(key);
  }
}

describe("Phase 5: 4-Player Concurrent E2E Session & PWA Offline Support (T5.1)", () => {
  it("orchestrates 4 concurrent human seats through Mus, Discard, Bets, Showdown, and Reconnection without leaking hidden cards", async () => {
    const adapter = new FourWindowLanBridgeAdapter();
    const storage = new InMemorySnapshotStore();
    const controller = new HostMatchController({
      adapter,
      roomName: "Mesa 4 Ventanas E2E",
      pin: "8844",
      hostDisplayName: "Jugador 1 (Host)",
      rngSeed: 202605,
      storage,
    });

    const hostFrames: ServerMessage[] = [];
    controller.getLocalLoopbackTransport().onMessage((msg) => hostFrames.push(msg));
    controller.connectLocalHostSession();

    // Connect 3 Guest Windows (Seats 1, 2, 3)
    const guestPeers = [
      { peerId: "win-seat-1", name: "Jugador 2 (Rival Der)" },
      { peerId: "win-seat-2", name: "Jugador 3 (Compañero)" },
      { peerId: "win-seat-3", name: "Jugador 4 (Rival Izq)" },
    ] as const;

    for (const guest of guestPeers) {
      controller.handleInboundEvent({
        kind: "peerMessage",
        peerId: guest.peerId,
        rawJson: JSON.stringify({
          type: "JOIN_ROOM",
          pin: "8844",
          displayName: guest.name,
        }),
      });
    }

    const lobby = controller.getLobbyState();
    expect(lobby.seats[0].kind).toBe("HUMAN");
    expect(lobby.seats[1].kind).toBe("HUMAN");
    expect(lobby.seats[2].kind).toBe("HUMAN");
    expect(lobby.seats[3].kind).toBe("HUMAN");

    // Host starts the match
    let seq = 1;
    const sendAsSeat = async (seat: 0 | 1 | 2 | 3, action: Record<string, unknown>) => {
      seq += 1;
      if (seat === 0) {
        await controller.getLocalLoopbackTransport().send({
          type: "GAME_ACTION",
          seq,
          action: action as never,
        });
      } else {
        controller.handleInboundEvent({
          kind: "peerMessage",
          peerId: `win-seat-${seat}`,
          rawJson: JSON.stringify({
            type: "GAME_ACTION",
            seq,
            action,
          }),
        });
      }
    };

    await sendAsSeat(0, { type: "START_MATCH" });
    expect(controller.getAuthoritativeMatchState().phase).toBe("SPEAK_MUS");

    // Verify strict anti-cheat across all 3 remote guest windows before Showdown
    const fullState = controller.getAuthoritativeMatchState();
    for (const guestSeat of [1, 2, 3] as const) {
      const peerId = `win-seat-${guestSeat}`;
      const rawFrames = adapter.rawFramesByPeer.get(peerId) ?? [];
      const latestRaw = rawFrames[rawFrames.length - 1] ?? "";
      expect(latestRaw).not.toContain("drawPile\":");
      expect(latestRaw).not.toContain("rngSeed");

      // Ensure no rival card IDs appear in this guest's wire payload
      for (const otherSeat of [0, 1, 2, 3] as const) {
        if (otherSeat === guestSeat) continue;
        for (const rivalCard of fullState.hand!.hands[otherSeat]) {
          expect(latestRaw).not.toContain(`"${rivalCard.id}"`);
        }
      }
    }

    // All 4 seats speak "MUS" -> transitions to DISCARD
    for (const seat of [0, 1, 2, 3] as const) {
      await sendAsSeat(seat, { type: "SPEAK_MUS", seat, decision: "MUS" });
    }
    expect(controller.getAuthoritativeMatchState().phase).toBe("DISCARD");

    // All 4 seats discard 1 card -> transitions back to SPEAK_MUS
    for (const seat of [0, 1, 2, 3] as const) {
      const firstCardId = controller.getAuthoritativeMatchState().hand!.hands[seat][0]!.id;
      await sendAsSeat(seat, {
        type: "SUBMIT_DISCARD",
        seat,
        cardIds: [firstCardId],
      });
    }
    expect(controller.getAuthoritativeMatchState().phase).toBe("SPEAK_MUS");

    // After corrido discard, speaker rotated 0 -> 1; Seats 1, 2, 3 say MUS and Seat 0 cuts Mus -> LANCE_GRANDE (Mano = 0)
    for (const seat of [1, 2, 3] as const) {
      await sendAsSeat(seat, { type: "SPEAK_MUS", seat, decision: "MUS" });
    }
    await sendAsSeat(0, { type: "SPEAK_MUS", seat: 0, decision: "CORTAR_MUS" });
    expect(controller.getAuthoritativeMatchState().phase).toBe("LANCE_GRANDE");

    // Simulate mobile sleep/disconnect of Seat 2 (Partner) and immediate reconnect with token
    const seat2Welcome = adapter.peerFrames
      .get("win-seat-2")
      ?.find((m) => m.type === "WELCOME_SESSION");
    const seat2Token =
      seat2Welcome?.type === "WELCOME_SESSION" ? seat2Welcome.reconnectToken : "";
    expect(seat2Token).toContain("musete-s2-");

    controller.handleInboundEvent({ kind: "peerDisconnected", peerId: "win-seat-2" });
    expect(controller.getLobbyState().seats[2]).toMatchObject({
      kind: "HUMAN",
      connected: false,
    });

    controller.handleInboundEvent({
      kind: "peerMessage",
      peerId: "win-seat-2",
      rawJson: JSON.stringify({
        type: "RECONNECT_SESSION",
        pin: "8844",
        reconnectToken: seat2Token,
      }),
    });
    expect(controller.getLobbyState().seats[2]).toMatchObject({
      kind: "HUMAN",
      connected: true,
    });

    // Seat 0 bets Envido (2) in Grande, Seat 1 accepts (Quiero)
    await sendAsSeat(0, { type: "LANCE_ENVIDO", seat: 0, amount: 2 });
    await sendAsSeat(1, { type: "LANCE_QUIERO", seat: 1 });
    expect(controller.getAuthoritativeMatchState().phase).toBe("LANCE_CHICA");

    // Pass remaining active betting lances until HAND_SHOWDOWN
    let guard = 0;
    while (
      controller.getAuthoritativeMatchState().phase !== "HAND_SHOWDOWN" &&
      guard < 20
    ) {
      guard += 1;
      const activeSeat = controller.getAuthoritativeMatchState().hand?.activeSeat;
      if (activeSeat === null || activeSeat === undefined) break;
      await sendAsSeat(activeSeat, { type: "LANCE_PASO", seat: activeSeat });
    }

    expect(controller.getAuthoritativeMatchState().phase).toBe("HAND_SHOWDOWN");
    const showdownState = controller.getAuthoritativeMatchState();
    expect(showdownState.hand?.showdown?.revealedHands).not.toBeNull();
    expect(showdownState.hand?.showdown?.steps.length).toBeGreaterThanOrEqual(2);

    controller.dispose();
  });

  it("validates PWA Web App Manifest, Service Worker registration, and offline 49-card asset list", async () => {
    const clientUiRoot = fs.existsSync(path.resolve(process.cwd(), "public"))
      ? process.cwd()
      : path.resolve(process.cwd(), "apps/client-ui");
    const manifestPath = path.join(clientUiRoot, "public/manifest.webmanifest");
    const swPath = path.join(clientUiRoot, "public/sw.js");

    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(swPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      name: string;
      short_name: string;
      display: string;
      icons: Array<{ src: string; sizes?: string; purpose?: string }>;
    };
    expect(manifest.short_name).toBe("Musete");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons[0]?.src).toBe("/icon-192.png");
    expect(manifest.icons[0]?.sizes).toBe("192x192");
    expect(manifest.icons.some((i) => i.purpose === "maskable")).toBe(true);

    const swSource = fs.readFileSync(swPath, "utf8");
    expect(swSource).toContain("musete-pwa-v6");
    expect(swSource).toContain("IS_TAURI_WEBVIEW");
    expect(swSource).toContain("/cards/reverso.svg");
    expect(swSource).toContain("/fonts/fraunces-latin-wght-normal.woff2");

    const registerMock = vi.fn().mockResolvedValue({});
    const ok = await registerPwaServiceWorker(
      { register: registerMock },
      { win: {}, loc: { protocol: "https:", hostname: "musete.local" } }
    );
    expect(ok).toBe(true);
    expect(registerMock).toHaveBeenCalledWith("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });

    // Inside Tauri WebView (tauri.localhost or __TAURI_INTERNALS__), SW must NEVER register and stale registrations must be unregistered
    const unregisterStale = vi.fn().mockResolvedValue(true);
    const tauriRegisterMock = vi.fn().mockResolvedValue({});
    const tauriResult = await registerPwaServiceWorker(
      {
        register: tauriRegisterMock,
        getRegistrations: async () => [{ unregister: unregisterStale }],
      },
      { win: { __TAURI_INTERNALS__: {} }, loc: { protocol: "http:", hostname: "tauri.localhost" } }
    );
    expect(tauriResult).toBe(false);
    expect(tauriRegisterMock).not.toHaveBeenCalled();
    expect(unregisterStale).toHaveBeenCalledTimes(1);

    const failMock = vi.fn().mockRejectedValue(new Error("SW unsupported"));
    expect(
      await registerPwaServiceWorker(
        { register: failMock },
        { win: {}, loc: { protocol: "http:", hostname: "localhost" } }
      )
    ).toBe(false);
    expect(await registerPwaServiceWorker(null)).toBe(false);
  });
});
