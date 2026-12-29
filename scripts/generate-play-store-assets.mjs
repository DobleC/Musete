#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import {
  attachDistStaticRoute,
  connectMockGuestPage,
  createMockTauriHostContext,
  findSystemBrowserExecutable,
} from "../apps/client-ui/tests/visual-audit-bridge.mjs";
import { buildPlayStoreListingMarkdown } from "./play-store-branding-templates.mjs";
import { generateAllPlatformIconsAndFeatureGraphic } from "./play-store-icon-exporter.mjs";
import {
  buildScenario04MusSpeakSnapshot,
  buildScenario05EnviteGrandeSnapshot,
  buildScenario06ShowdownSnapshot,
  buildScenario07SignalsSnapshot,
  HOST_SNAPSHOT_STORAGE_KEY,
} from "./play-store-match-scenarios.mjs";

const rootDir = process.cwd();
const args = new Set(process.argv.slice(2));
const onlyTable = args.has("--only-table");
const onlyBrand = args.has("--only-brand");
const distDir = path.join(rootDir, "apps/client-ui/dist");
const outDir = path.join(rootDir, ".artifacts/play-store");
const phoneDir = path.join(outDir, "phone-screenshots");
const tabletDir = path.join(outDir, "tablet-10in-screenshots");
const desktopDir = path.join(outDir, "desktop-16x9-screenshots");

if (!fs.existsSync(path.join(distDir, "index.html"))) {
  console.error(
    "ERROR: No existe apps/client-ui/dist/index.html. Ejecuta `pnpm run build:web` primero."
  );
  process.exit(1);
}

if (!onlyTable && !onlyBrand) {
  fs.rmSync(outDir, { recursive: true, force: true });
}
fs.mkdirSync(phoneDir, { recursive: true });
fs.mkdirSync(tabletDir, { recursive: true });
fs.mkdirSync(desktopDir, { recursive: true });

// Viewport base 360x640 con deviceScaleFactor 3 => 1080x1920 px exactos (9:16 vertical)
const PHONE_VP = { width: 360, height: 640 };
// Viewport base 1280x800 con deviceScaleFactor 2 => 2560x1600 px exactos (16:10 tablet)
const TABLET_VP = { width: 1280, height: 800 };
// Viewport base 1280x720 con deviceScaleFactor 1.5 => 1920x1080 px exactos (16:9 desktop/chromebook)
const DESKTOP_VP = { width: 1280, height: 720 };

async function capturePhoneAndTablet(hostPage, slug) {
  await hostPage.setViewportSize({ width: PHONE_VP.width, height: PHONE_VP.height });
  await hostPage.evaluate(() => {
    globalThis.window.dispatchEvent(new globalThis.Event("resize"));
  });
  await hostPage.waitForTimeout(220);
  await hostPage.screenshot({
    path: path.join(phoneDir, `${slug}-1080x1920.png`),
    omitBackground: false,
  });

  await hostPage.setViewportSize({ width: TABLET_VP.width, height: TABLET_VP.height });
  await hostPage.evaluate(() => {
    globalThis.window.dispatchEvent(new globalThis.Event("resize"));
  });
  await hostPage.waitForTimeout(220);
  await hostPage.screenshot({
    path: path.join(tabletDir, `${slug}-2560x1600.png`),
    omitBackground: false,
  });

  await hostPage.setViewportSize({ width: DESKTOP_VP.width, height: DESKTOP_VP.height });
  await hostPage.evaluate(() => {
    globalThis.window.dispatchEvent(new globalThis.Event("resize"));
  });
  await hostPage.waitForTimeout(220);
  const rawDesktopBuf = await hostPage.screenshot({ omitBackground: false });
  const b64Desktop1080p = await hostPage.evaluate(async (src) => {
    const img = new globalThis.Image();
    img.src = src;
    await img.decode();
    const c = globalThis.document.createElement("canvas");
    c.width = 1920;
    c.height = 1080;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, 1920, 1080);
    return c.toDataURL("image/png").split(",")[1];
  }, `data:image/png;base64,${rawDesktopBuf.toString("base64")}`);
  fs.writeFileSync(
    path.join(desktopDir, `${slug}-1920x1080.png`),
    Buffer.from(b64Desktop1080p, "base64")
  );

  console.log(
    `  OK Captura Play Store [${slug}] -> 1080x1920 (Phone) + 2560x1600 (Tablet) + 1920x1080 (Desktop 16:9)`
  );
}

async function loadSnapshotScenarioOnHost(hostPage, baseUrl, snapshot, deliverToHost) {
  await hostPage.evaluate(
    ({ key, snap }) => {
      globalThis.localStorage.setItem("musete.animationSpeed", "OFF");
      globalThis.localStorage.setItem("musete.showHandPoints", "true");
      globalThis.localStorage.setItem(key, JSON.stringify(snap));
    },
    { key: HOST_SNAPSHOT_STORAGE_KEY, snap: snapshot }
  );
  await hostPage.goto(baseUrl);
  await hostPage.evaluate(() => globalThis.document.fonts.ready);
  const resumeBtn = hostPage.getByRole("button", { name: /Reanudar partida/i });
  await resumeBtn.waitFor({ state: "visible" });
  await resumeBtn.click();
  await hostPage.waitForSelector('[data-testid="game-table-screen"]', { timeout: 8000 });
  for (const seat of [1, 2, 3]) {
    await deliverToHost({
      kind: "peerMessage",
      peerId: `snap-human-${seat}`,
      rawJson: JSON.stringify({
        type: "RECONNECT_SESSION",
        pin: snapshot.lobby.pin,
        reconnectToken: snapshot.seatTokens[seat],
      }),
    });
  }
  await hostPage.waitForFunction(() => {
    const imgs = Array.from(globalThis.document.querySelectorAll("img"));
    return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
  });
  await hostPage.waitForTimeout(220);
}

const executablePath = findSystemBrowserExecutable();
const browser = await chromium.launch({
  headless: true,
  args: [
    "--disable-renderer-backgrounding",
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
  ],
  ...(executablePath ? { executablePath } : {}),
});

try {
  const baseUrl = "http://127.0.0.1:41730";

  if (!onlyTable) {
    console.log("1/8 Generando iconos Multiplataforma (Play Store, Android, iOS, Desktop y Web) + Feature Graphic...");
    const brandCtx = await browser.newContext({ deviceScaleFactor: 1, serviceWorkers: "block" });
    await attachDistStaticRoute(brandCtx, distDir);
    const brandPage = await brandCtx.newPage();
    await brandPage.goto(baseUrl);
    await generateAllPlatformIconsAndFeatureGraphic({ brandPage, rootDir, distDir, outDir });
    await brandCtx.close();
    console.log("  OK Iconos Play Store + Android + iOS + Desktop (.ico/.png) + Web + Feature Graphic");
    if (onlyBrand) {
      process.exit(0);
    }
  }

  const { hostContext, hostPage, guestReceivers, deliverToHost } =
    await createMockTauriHostContext(browser, distDir, { deviceScaleFactor: 3 });

  await hostPage.setViewportSize({ width: PHONE_VP.width, height: PHONE_VP.height });
  await hostPage.goto(baseUrl);
  await hostPage.evaluate(() => globalThis.document.fonts.ready);

  if (!onlyTable) {
    await hostPage.fill("#player-name-input", "Carlos");

    console.log("2/8 Capturando 05-inicio-modos (Pantalla de inicio)...");
    await capturePhoneAndTablet(hostPage, "05-inicio-modos");

    console.log("3/8 Capturando 06-reglamento-glosario (Reglamento y Glosario de Tembleque)...");
    await hostPage.getByRole("button", { name: /^Reglamento$/i }).click();
    const rulesModal = hostPage.getByTestId("rules-manual-modal");
    await rulesModal.waitFor({ state: "visible" });
    await hostPage.getByTestId("rules-chapter-tab-vocabulario-castizo").click();
    await hostPage.waitForTimeout(150);
    await capturePhoneAndTablet(hostPage, "06-reglamento-glosario");
    await hostPage.getByRole("button", { name: /Cerrar reglamento/i }).click();
    await rulesModal.waitFor({ state: "hidden" });

    console.log("4/8 Capturando 07-sala-qr-parejas (Sala de espera con QR, parejas y variantes)...");
    await hostPage.getByRole("button", { name: /Abrir mesa local/i }).click();
    await hostPage.waitForSelector('[data-testid="room-pin-badge"]');
    await hostPage.getByRole("button", { name: /^Táctiles$/i }).click();
    const pin = (await hostPage.getByTestId("room-pin-badge").textContent())?.trim() ?? "4821";
    const guestNames = ["Laura", "Paloma", "Jimena"];
    const guests = [];
    for (let i = 0; i < 3; i += 1) {
      guests.push(
        await connectMockGuestPage({
          browser,
          baseUrl,
          distDir,
          pin,
          peerId: `store-guest-${i + 1}`,
          displayName: guestNames[i],
          guestReceivers,
          deliverToHost,
        })
      );
    }
    await hostPage.evaluate(() => globalThis.window.scrollTo(0, 0));
    await hostPage.waitForTimeout(200);
    await capturePhoneAndTablet(hostPage, "07-sala-qr-parejas");
    for (const g of guests) {
      await g.ctx.close();
    }
  }

  console.log("5/8 Capturando 01-mesa-habla-mus (Seed 918273: 3 Reyes + As de Oros, 12-9 piedras)...");
  await loadSnapshotScenarioOnHost(hostPage, baseUrl, buildScenario04MusSpeakSnapshot(), deliverToHost);
  await capturePhoneAndTablet(hostPage, "01-mesa-habla-mus");

  console.log("6/8 Capturando 02-mesa-envite-grande (Seed 445566: Duples de Reyes y Cerdos, 27-23 piedras, Envite 12)...");
  await loadSnapshotScenarioOnHost(hostPage, baseUrl, buildScenario05EnviteGrandeSnapshot(), deliverToHost);
  await capturePhoneAndTablet(hostPage, "02-mesa-envite-grande");

  console.log("7/8 Capturando 03-recuento-ordago (Seed 778899: Recuento 4 lances con La Rebonita, Solomillo y Duples)...");
  await loadSnapshotScenarioOnHost(hostPage, baseUrl, buildScenario06ShowdownSnapshot(), deliverToHost);
  await hostPage.getByTestId("hand-showdown-modal").waitFor({ state: "visible" });
  await capturePhoneAndTablet(hostPage, "03-recuento-ordago");

  console.log("8/8 Capturando 04-senas-tactiles (Seed 334411: Mano 31 + 2 Reyes con señas activas iluminadas)...");
  await loadSnapshotScenarioOnHost(hostPage, baseUrl, buildScenario07SignalsSnapshot(), deliverToHost);
  await hostPage.getByRole("button", { name: /Pasar seña al compañero/i }).click();
  await hostPage.getByTestId("emit-signal-DOS_REYES").waitFor({ state: "visible" });
  await capturePhoneAndTablet(hostPage, "04-senas-tactiles");

  fs.writeFileSync(
    path.join(outDir, "PLAY_STORE_FICHA_ES.md"),
    buildPlayStoreListingMarkdown(),
    "utf8"
  );

  await hostContext.close();
  console.log(`\nOK: Todos los activos multimedia de Google Play generados en:\n  ${outDir}`);
} finally {
  await browser.close();
}
