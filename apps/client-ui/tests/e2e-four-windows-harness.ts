import { chromium, type BrowserContext, type Page } from "playwright";

interface InboundEvent {
  kind: "peerConnected" | "peerMessage" | "peerDisconnected";
  peerId: string;
  remoteAddr?: string;
  rawJson?: string;
}

class InMemoryLanBus {
  public onHostInbound: ((ev: InboundEvent) => void) | null = null;
  public readonly guestReceivers = new Map<string, (rawJson: string) => void>();

  public connectGuest(peerId: string, onServerFrame: (rawJson: string) => void): void {
    this.guestReceivers.set(peerId, onServerFrame);
    this.onHostInbound?.({
      kind: "peerConnected",
      peerId,
      remoteAddr: `192.168.43.${10 + this.guestReceivers.size}:5000`,
    });
  }

  public sendFromGuestToHost(peerId: string, rawJson: string): void {
    this.onHostInbound?.({
      kind: "peerMessage",
      peerId,
      rawJson,
    });
  }

  public sendFromHostToGuest(peerId: string, rawJson: string): void {
    const cb = this.guestReceivers.get(peerId);
    if (cb) cb(rawJson);
  }
}

export async function injectTauriHostBridge(
  context: BrowserContext,
  bus: InMemoryLanBus
): Promise<void> {
  await context.exposeBinding(
    "__e2eHostSendToPeer",
    (_source, peerId: string, payload: string) => {
      bus.sendFromHostToGuest(peerId, payload);
    }
  );

  await context.addInitScript(() => {
    const win = window as unknown as Record<string, unknown>;
    let inboundCallback: ((ev: unknown) => void) | null = null;
    let channelMsgIndex = 0;

    win.__e2eDeliverInboundToHost = (ev: unknown) => {
      if (inboundCallback) {
        inboundCallback({ index: channelMsgIndex, message: ev });
        channelMsgIndex += 1;
      }
    };

    win.__TAURI_INTERNALS__ = {
      transformCallback: (cb: (ev: unknown) => void) => {
        inboundCallback = cb;
        return 1;
      },
      invoke: async (cmd: string, args: Record<string, unknown>) => {
        if (cmd === "get_lan_interfaces") {
          return [{ name: "ap0", ip: "192.168.43.1", priority: 100, kind: "hotspot" }];
        }
        if (cmd === "start_lan_host") {
          const params = (args.params ?? {}) as { pin?: string; roomName?: string };
          const pin = params.pin ?? "4821";
          return {
            port: 6498,
            pin,
            roomName: params.roomName ?? "Mesa E2E",
            interfaces: [{ name: "ap0", ip: "192.168.43.1", priority: 100, kind: "hotspot" }],
            primaryUrl: `http://192.168.43.1:6498/?pin=${pin}`,
            allUrls: [`http://192.168.43.1:6498/?pin=${pin}`],
          };
        }
        if (cmd === "send_to_peer") {
          const sendBinding = win.__e2eHostSendToPeer as (
            peerId: string,
            payload: string
          ) => Promise<void>;
          await sendBinding(String(args.peerId), String(args.payload));
          return null;
        }
        return null;
      },
    };
  });
}

export async function injectGuestWebSocketBridge(
  context: BrowserContext,
  peerId: string,
  bus: InMemoryLanBus
): Promise<void> {
  await context.exposeBinding("__e2eGuestConnect", () => {
    bus.connectGuest(peerId, (rawJson) => {
      for (const page of context.pages()) {
        void page.evaluate((payload) => {
          const w = window as unknown as {
            __e2eReceiveWsFrame?: (data: string) => void;
          };
          w.__e2eReceiveWsFrame?.(payload);
        }, rawJson);
      }
    });
  });

  await context.exposeBinding("__e2eGuestSend", (_source, rawJson: string) => {
    bus.sendFromGuestToHost(peerId, rawJson);
  });

  await context.addInitScript(() => {
    const win = window as unknown as Record<string, unknown>;
    class MockLanWebSocket {
      public static readonly CONNECTING = 0;
      public static readonly OPEN = 1;
      public static readonly CLOSING = 2;
      public static readonly CLOSED = 3;
      public readyState = 0;
      public onopen: (() => void) | null = null;
      public onmessage: ((ev: { data: string }) => void) | null = null;
      public onerror: (() => void) | null = null;
      public onclose: (() => void) | null = null;

      public constructor(public readonly url: string) {
        win.__e2eReceiveWsFrame = (payload: string) => {
          this.onmessage?.({ data: payload });
        };
        setTimeout(async () => {
          this.readyState = 1;
          const connectFn = win.__e2eGuestConnect as () => Promise<void>;
          await connectFn();
          this.onopen?.();
        }, 15);
      }

      public send(data: string): void {
        const sendFn = win.__e2eGuestSend as (raw: string) => Promise<void>;
        void sendFn(data);
      }

      public close(): void {
        this.readyState = 3;
        this.onclose?.();
      }
    }
    win.WebSocket = MockLanWebSocket;
  });
}

export async function runFourWindowBrowserVerification(baseUrl: string): Promise<void> {
  const browser = await chromium.launch({ headless: true });
  const bus = new InMemoryLanBus();

  try {
    const hostContext = await browser.newContext();
    await injectTauriHostBridge(hostContext, bus);
    const hostPage: Page = await hostContext.newPage();

    bus.onHostInbound = (ev) => {
      void hostPage.evaluate((inbound) => {
        const w = window as unknown as {
          __e2eDeliverInboundToHost?: (e: unknown) => void;
        };
        w.__e2eDeliverInboundToHost?.(inbound);
      }, ev);
    };

    await hostPage.goto(baseUrl);
    await hostPage.getByRole("button", { name: /Abrir mesa local/i }).click();
    await hostPage.waitForSelector('[data-testid="lobby-seat-card-0"]');

    const pinText = await hostPage.locator("header").textContent();
    const pinMatch = pinText?.match(/PIN:\s*(\d{4})/);
    const pin = pinMatch?.[1] ?? "4821";

    // Open 3 Guest Browser Windows scanning the QR URL (auto-joins directly into Lobby)
    const guestPages: Page[] = [];
    for (let i = 1; i <= 3; i += 1) {
      const ctx = await browser.newContext();
      await ctx.addInitScript((initialName: string) => {
        localStorage.setItem("musete:player-display-name", initialName);
      }, `Jugador ${i + 1}`);
      await injectGuestWebSocketBridge(ctx, `guest-peer-${i}`, bus);
      const page = await ctx.newPage();
      await page.goto(`${baseUrl}/?pin=${pin}`);
      await page.waitForSelector('[data-testid="lobby-seat-card-0"]');
      guestPages.push(page);
    }

    // Host starts match once all 4 windows are seated
    const startBtn = hostPage.getByRole("button", {
      name: /^Empezar$/i,
    });
    await startBtn.waitFor({ state: "visible" });
    await startBtn.click();

    const allPages = [hostPage, ...guestPages];
    for (const p of allPages) {
      await p.waitForSelector('[data-testid="game-table-screen"]');
      const cardCount = await p.locator('[data-testid^="my-hand-card-"]').count();
      if (cardCount !== 4) {
        throw new Error(`Expected 4 visible cards in player hand, got ${cardCount}`);
      }
    }

    console.log("OK: 4 concurrent browser windows connected, seated, and received isolated 4-card hands.");
  } finally {
    await browser.close();
  }
}
