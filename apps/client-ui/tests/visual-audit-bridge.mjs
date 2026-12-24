import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".json": "application/json; charset=utf-8",
};

export function findSystemBrowserExecutable() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

export function startDistServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlObj = new URL(req.url ?? "/", "http://127.0.0.1");
      let relPath = decodeURIComponent(urlObj.pathname);
      if (relPath === "/") relPath = "/index.html";
      const filePath = path.join(distDir, relPath);

      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream",
          "Cache-Control": "no-store",
        });
        fs.createReadStream(filePath).pipe(res);
        return;
      }

      const indexFallback = path.join(distDir, "index.html");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      fs.createReadStream(indexFallback).pipe(res);
    });

    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

export function attachDistStaticRoute(context, distDir) {
  return context.route((url) => url.hostname === "127.0.0.1", async (route) => {
    const urlObj = new URL(route.request().url());
    let relPath = decodeURIComponent(urlObj.pathname);
    if (relPath === "/") relPath = "/index.html";
    const normalizedRel = relPath.replace(/^\/+/, "");
    const filePath = path.join(distDir, normalizedRel);

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      await route.fulfill({
        status: 200,
        contentType: MIME_TYPES[ext] ?? "application/octet-stream",
        headers: { "Cache-Control": "no-store" },
        body: fs.readFileSync(filePath),
      });
      return;
    }

    if (path.extname(normalizedRel) !== "") {
      await route.fulfill({ status: 404, contentType: "text/plain", body: "Not Found" });
      return;
    }

    const indexFallback = path.join(distDir, "index.html");
    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: fs.readFileSync(indexFallback),
    });
  });
}

export async function createMockTauriHostContext(browser, distDir, contextOptions = {}) {
  const guestReceivers = new Map();
  const hostContext = await browser.newContext({
    serviceWorkers: "block",
    ...contextOptions,
  });
  if (distDir) {
    await attachDistStaticRoute(hostContext, distDir);
  }

  await hostContext.exposeBinding("__qaHostSend", (_src, peerId, payload) => {
    const cb = guestReceivers.get(peerId);
    if (cb) cb(payload);
  });

  await hostContext.addInitScript(() => {
    const win = globalThis.window;
    let inboundCb = null;
    let msgIdx = 0;

    win.__qaDeliverInbound = (ev) => {
      if (inboundCb) {
        inboundCb({ index: msgIdx++, message: ev });
      }
    };

    win.__TAURI_INTERNALS__ = {
      transformCallback: (cb) => {
        inboundCb = cb;
        return 1;
      },
      invoke: async (cmd, args) => {
        if (cmd === "get_lan_interfaces") {
          return [{ name: "ap0", ip: "192.168.43.1", priority: 100, kind: "hotspot" }];
        }
        if (cmd === "start_lan_host") {
          const pin = args?.params?.pin ?? "4821";
          return {
            port: 6498,
            pin,
            roomName: args?.params?.roomName ?? "Mesa Artesanal",
            interfaces: [{ name: "ap0", ip: "192.168.43.1", priority: 100, kind: "hotspot" }],
            primaryUrl: `http://192.168.43.1:6498/?pin=${pin}`,
            allUrls: [`http://192.168.43.1:6498/?pin=${pin}`],
          };
        }
        if (cmd === "send_to_peer") {
          await win.__qaHostSend(String(args.peerId), String(args.payload));
          return null;
        }
        return null;
      },
    };
  });

  const hostPage = await hostContext.newPage();
  const deliverToHost = (ev) =>
    hostPage.evaluate((inbound) => globalThis.window.__qaDeliverInbound?.(inbound), ev);

  return { hostContext, hostPage, guestReceivers, deliverToHost };
}

export async function connectMockGuestPage({
  browser,
  baseUrl,
  distDir,
  pin,
  peerId,
  displayName,
  guestReceivers,
  deliverToHost,
}) {
  const ctx = await browser.newContext({ serviceWorkers: "block" });
  if (distDir) {
    await attachDistStaticRoute(ctx, distDir);
  }

  await ctx.exposeBinding("__qaGuestConnect", () => {
    guestReceivers.set(peerId, (rawJson) => {
      for (const p of ctx.pages()) {
        void p.evaluate(
          (payload) => globalThis.window.__qaReceiveWs?.(payload),
          rawJson
        );
      }
    });
    void deliverToHost({
      kind: "peerConnected",
      peerId,
      remoteAddr: `192.168.43.20:5100`,
    });
  });

  await ctx.exposeBinding("__qaGuestSend", (_src, rawJson) => {
    void deliverToHost({ kind: "peerMessage", peerId, rawJson });
  });

  await ctx.addInitScript((initialName) => {
    const win = globalThis.window;
    globalThis.localStorage.setItem("musete:player-display-name", initialName);
    class MockLanWs {
      static CONNECTING = 0;
      static OPEN = 1;
      static CLOSING = 2;
      static CLOSED = 3;
      readyState = 0;

      constructor(url) {
        this.url = url;
        win.__qaReceiveWs = (payload) => this.onmessage?.({ data: payload });
        setTimeout(async () => {
          this.readyState = 1;
          await win.__qaGuestConnect();
          this.onopen?.();
        }, 10);
      }

      send(data) {
        void win.__qaGuestSend(data);
      }

      close() {
        this.readyState = 3;
        this.onclose?.();
      }
    }
    win.WebSocket = MockLanWs;
  }, displayName);

  const page = await ctx.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseUrl}/?pin=${pin}`);
  await page.waitForSelector('[data-testid="lobby-seat-card-0"]');
  if ((await page.getByRole("button", { name: /Salir de la sala/i }).count()) > 0) {
    throw new Error("Un invitado web por QR no debe mostrar el botón 'Salir de la sala'");
  }

  return { ctx, page };
}
