// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import {
  LocalLoopbackTransport,
  WebPlatformAdapter,
  acquireScreenWakeLock,
  isTauriEnvironment,
} from "../src/adapters/index.js";
import {
  buildWsUrlFromHostInput,
  parseQrRoomParamsFromLocation,
} from "../src/store/session-url-helpers.js";

describe("PlatformAdapter & WakeLock (T3.1)", () => {
  it("detects Tauri v2 environment strictly via __TAURI_INTERNALS__", () => {
    expect(isTauriEnvironment({})).toBe(false);
    expect(isTauriEnvironment({ __TAURI__: {} })).toBe(false);
    expect(isTauriEnvironment({ __TAURI_INTERNALS__: {} })).toBe(true);
  });

  it("WebPlatformAdapter reports canHostLanServer() = false and rejects startLanHost()", async () => {
    const web = new WebPlatformAdapter();
    expect(web.kind).toBe("web");
    expect(web.canHostLanServer()).toBe(false);
    expect(await web.getLanInterfaces()).toEqual([]);

    await expect(
      web.startLanHost({ roomName: "Test", pin: "1234" }, () => {})
    ).rejects.toThrow(/Tauri/);
  });

  it("acquireScreenWakeLock requests wakeLock and releases cleanly", async () => {
    const releaseSpy = vi.fn().mockResolvedValue(undefined);
    const requestSpy = vi.fn().mockResolvedValue({
      released: false,
      release: releaseSpy,
    });

    const originalWakeLock = (navigator as unknown as Record<string, unknown>).wakeLock;
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: { request: requestSpy },
    });

    const releaseFn = await acquireScreenWakeLock();
    expect(requestSpy).toHaveBeenCalledWith("screen");

    await releaseFn();
    expect(releaseSpy).toHaveBeenCalledTimes(1);

    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: originalWakeLock,
    });
  });

  it("LocalLoopbackTransport delivers validated ServerMessages and forwards ClientMessages", async () => {
    const receivedByHost: unknown[] = [];
    const loopback = new LocalLoopbackTransport((msg) => {
      receivedByHost.push(msg);
    });

    await loopback.connect();
    expect(loopback.getState()).toBe("CONNECTED");

    await loopback.send({ type: "PING", clientTimestamp: 1000 });
    expect(receivedByHost).toEqual([{ type: "PING", clientTimestamp: 1000 }]);

    const serverFrames: unknown[] = [];
    loopback.onMessage((frame) => serverFrames.push(frame));

    loopback.deliverFromHost({
      type: "PONG",
      clientTimestamp: 1000,
      serverTimestamp: 1005,
    });
    expect(serverFrames).toHaveLength(1);
  });

  it("parses QR room URL parameters and formats manual host WebSocket URLs", () => {
    const parsed = parseQrRoomParamsFromLocation({
      search: "?pin=4821",
      host: "192.168.43.1:4173",
      protocol: "http:",
    });
    expect(parsed).toEqual({
      pin: "4821",
      hostAddress: "192.168.43.1:4173",
      wsUrl: "ws://192.168.43.1:4173/ws",
    });

    expect(buildWsUrlFromHostInput("192.168.1.33")).toBe("ws://192.168.1.33:6498/ws");
    expect(buildWsUrlFromHostInput("http://172.20.10.1:5555/")).toBe(
      "ws://172.20.10.1:5555/ws"
    );
  });
});
