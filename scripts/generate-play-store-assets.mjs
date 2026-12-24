#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import {
  attachDistStaticRoute,
  connectMockGuestPage,
  createMockTauriHostContext,
  findSystemBrowserExecutable,
  startDistServer,
} from "../apps/client-ui/tests/visual-audit-bridge.mjs";
import {
  placeCustomEnvido,
  waitForNoticeClear,
  waitForRestingDeck,
} from "../apps/client-ui/tests/visual-audit-scenarios.mjs";
import {
  buildAppIconHtml,
  buildFeatureGraphicHtml,
  buildPlayStoreListingMarkdown,
} from "./play-store-branding-templates.mjs";

const rootDir = process.cwd();
const distDir = path.join(rootDir, "apps/client-ui/dist");
const outDir = path.join(rootDir, ".artifacts/play-store");
const phoneDir = path.join(outDir, "phone-screenshots");
const tabletDir = path.join(outDir, "tablet-10in-screenshots");

if (!fs.existsSync(path.join(distDir, "index.html"))) {
  console.error(
    "ERROR: No existe apps/client-ui/dist/index.html. Ejecuta `pnpm run build:web` primero."
  );
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(phoneDir, { recursive: true });
fs.mkdirSync(tabletDir, { recursive: true });

// Viewport base 360x640 con deviceScaleFactor 3 => 1080x1920 px exactos (9:16 vertical)
const PHONE_VP = { width: 360, height: 640, scale: 3 };
// Viewport base 1280x800 con deviceScaleFactor 2 => 2560x1600 px exactos (16:10 tablet)
const TABLET_VP = { width: 1280, height: 800, scale: 2 };

async function capturePhoneAndTablet(hostPage, slug) {
  await hostPage.setViewportSize({ width: PHONE_VP.width, height: PHONE_VP.height });
  await hostPage.evaluate(() => {
    globalThis.window.dispatchEvent(new globalThis.Event("resize"));
  });
  await hostPage.waitForTimeout(160);
  await hostPage.screenshot({
    path: path.join(phoneDir, `${slug}-1080x1920.png`),
    omitBackground: false,
  });

  await hostPage.setViewportSize({ width: TABLET_VP.width, height: TABLET_VP.height });
  await hostPage.evaluate(() => {
    globalThis.window.dispatchEvent(new globalThis.Event("resize"));
  });
  await hostPage.waitForTimeout(160);
  await hostPage.screenshot({
    path: path.join(tabletDir, `${slug}-2560x1600.png`),
    omitBackground: false,
  });
  console.log(`  OK Captura Play Store [${slug}] -> 1080x1920 (Phone) + 2560x1600 (Tablet)`);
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

  console.log("1/8 Generando icono 512x512 px y Feature Graphic 1024x500 px...");
  const brandCtx = await browser.newContext({ deviceScaleFactor: 1, serviceWorkers: "block" });
  await attachDistStaticRoute(brandCtx, distDir);
  const brandPage = await brandCtx.newPage();

  await brandPage.setViewportSize({ width: 512, height: 512 });
  await brandPage.goto(baseUrl);
  await brandPage.setContent(buildAppIconHtml(), { waitUntil: "networkidle" });
  await brandPage.evaluate(() => globalThis.document.fonts.ready);
  await brandPage.screenshot({
    path: path.join(outDir, "icon-512x512.png"),
    omitBackground: false,
  });

  await brandPage.setViewportSize({ width: 1024, height: 500 });
  await brandPage.setContent(buildFeatureGraphicHtml(), { waitUntil: "networkidle" });
  await brandPage.evaluate(() => globalThis.document.fonts.ready);
  await brandPage.screenshot({
    path: path.join(outDir, "feature-graphic-1024x500.png"),
    omitBackground: false,
  });
  await brandCtx.close();
  console.log("  OK icon-512x512.png + feature-graphic-1024x500.png");

  // Contexto Host con deviceScaleFactor: 3 para capturas nítidas Play Store
  const { hostContext, hostPage, guestReceivers, deliverToHost } =
    await createMockTauriHostContext(browser, distDir, { deviceScaleFactor: 3 });

  await hostPage.setViewportSize({ width: PHONE_VP.width, height: PHONE_VP.height });
  await hostPage.goto(baseUrl);
  await hostPage.evaluate(() => globalThis.document.fonts.ready);
  await hostPage.fill("#player-name-input", "Carlos");

  console.log("2/8 Capturando 01-home (Pantalla de inicio)...");
  await capturePhoneAndTablet(hostPage, "01-inicio-modos");

  console.log("3/8 Capturando 02-manual (Reglamento y Glosario de Tembleque)...");
  await hostPage.getByRole("button", { name: /^Reglamento$/i }).click();
  const rulesModal = hostPage.getByTestId("rules-manual-modal");
  await rulesModal.waitFor({ state: "visible" });
  await hostPage.getByTestId("rules-chapter-tab-vocabulario-castizo").click();
  await hostPage.waitForTimeout(150);
  await capturePhoneAndTablet(hostPage, "02-reglamento-glosario");
  await hostPage.getByRole("button", { name: /Cerrar reglamento/i }).click();
  await rulesModal.waitFor({ state: "hidden" });

  console.log("4/8 Capturando 03-lobby (Sala de espera con QR, parejas y variantes)...");
  await hostPage.getByRole("button", { name: /Abrir mesa local/i }).click();
  await hostPage.waitForSelector('[data-testid="room-pin-badge"]');
  await hostPage.getByRole("button", { name: /^Táctiles$/i }).click();
  const pin = (await hostPage.getByTestId("room-pin-badge").textContent())?.trim() ?? "4821";
  const guestNames = ["Lucía", "Mateo", "Elena"];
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
  await capturePhoneAndTablet(hostPage, "03-sala-qr-parejas");

  console.log("5/8 Capturando 04-mesa-mus (Mesa activa, baraja física y habla de Mus)...");
  const allPages = [hostPage, ...guests.map((g) => g.page)];
  await hostPage.getByRole("button", { name: /^Empezar$/i }).click();
  for (const p of allPages) {
    await p.waitForSelector('[data-testid="game-table-screen"]');
  }
  await waitForRestingDeck(allPages, 0);
  await hostPage.getByRole("button", { name: /^Mus$/i }).click();
  await waitForRestingDeck(allPages, 1);
  await capturePhoneAndTablet(hostPage, "04-mesa-habla-mus");

  console.log("6/8 Capturando 05-envite-grande (Lance de Grande y envite en mesa)...");
  await guests[0].page.getByRole("button", { name: /^Corto$/i }).click();
  await waitForNoticeClear(hostPage);
  await waitForRestingDeck(allPages, 1);
  await guests[0].page.getByRole("button", { name: /^Paso$/i }).click();
  await placeCustomEnvido(guests[1].page, 15);
  await guests[2].page.getByRole("button", { name: /^Subir$/i }).click();
  await guests[2].page.getByRole("button", { name: /^Subir \+3$/i }).click();
  await hostPage.getByRole("button", { name: /Quiero \(18\)/i }).waitFor({ state: "visible" });
  await capturePhoneAndTablet(hostPage, "05-mesa-envite-grande");

  console.log("7/8 Capturando 06-showdown-fuera (Acta de recuento tras Órdago)...");
  await hostPage.getByRole("button", { name: /^No quiero$/i }).click();
  await guests[1].page.getByRole("button", { name: /^No quiero$/i }).click();
  await waitForNoticeClear(hostPage);
  await waitForRestingDeck([hostPage], 1);
  await guests[0].page.getByRole("button", { name: /^Órdago$/i }).click();
  await guests[1].page.getByRole("button", { name: /Quiero órdago/i }).click();
  const showdownModal = hostPage.getByTestId("hand-showdown-modal");
  await showdownModal.waitFor({ state: "visible", timeout: 12000 });
  await capturePhoneAndTablet(hostPage, "06-recuento-ordago");

  console.log("8/8 Capturando 07-senas-tactiles (Cajón de señas en Juego 2)...");
  await hostPage.getByRole("button", { name: /Iniciar siguiente juego/i }).click();
  await showdownModal.waitFor({ state: "hidden" });
  await waitForRestingDeck(allPages, 2);
  await hostPage.getByRole("button", { name: /Pasar seña al compañero/i }).click();
  await hostPage.getByTestId("emit-signal-DOS_REYES").waitFor({ state: "visible" });
  await capturePhoneAndTablet(hostPage, "07-senas-tactiles");

  fs.writeFileSync(
    path.join(outDir, "PLAY_STORE_FICHA_ES.md"),
    buildPlayStoreListingMarkdown(),
    "utf8"
  );

  for (const g of guests) {
    await g.ctx.close();
  }
  await hostContext.close();
  console.log(`\nOK: Todos los activos multimedia de Google Play generados en:\n  ${outDir}`);
} finally {
  await browser.close();
}
