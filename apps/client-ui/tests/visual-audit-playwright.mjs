#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import {
  connectMockGuestPage,
  createMockTauriHostContext,
  findSystemBrowserExecutable,
  startDistServer,
} from "./visual-audit-bridge.mjs";
import { auditPageScreen, REQUIRED_VIEWPORTS } from "./visual-audit-checks.mjs";
import { runCoinClusterFormationsAudit } from "./visual-audit-coin-formations.mjs";
import {
  passRemainingLancesUntilShowdown,
  runMusPairsAndPuntoScenario,
  verifyMusPairSpeakingOrder,
} from "./visual-audit-postre-rotation.mjs";
import {
  auditRulesManualScenario,
  openLobbyWithCastizoVariants,
  placeCustomEnvido,
  setAnimationSpeedOnAllPages,
  verifyAnimationSpeedControls,
  verifyLanceTransitionPlaque,
  waitForNoticeClear,
  waitForRestingDeck,
} from "./visual-audit-scenarios.mjs";

const rootDir = process.cwd();
const distDir = path.join(rootDir, "apps/client-ui/dist");
const screenshotsDir = path.join(rootDir, ".artifacts/screenshots");

if (!fs.existsSync(path.join(distDir, "index.html"))) {
  console.error(
    "ERROR: No existe apps/client-ui/dist/index.html. Ejecuta `pnpm run build:web` antes de `pnpm run test:visual`."
  );
  process.exit(1);
}

fs.rmSync(screenshotsDir, { recursive: true, force: true });
fs.mkdirSync(screenshotsDir, { recursive: true });

function expectedTableModeForViewport(vp) {
  if (vp.height <= 540 && vp.width > vp.height) return "landscape-compact";
  return vp.width < 768 ? "portrait-mobile" : "desktop-table";
}

async function auditAcrossAllViewports(page, screenName, options = {}) {
  for (const viewport of REQUIRED_VIEWPORTS) {
    const expectedMode = expectedTableModeForViewport(viewport);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.evaluate(() => {
      globalThis.window.dispatchEvent(new globalThis.Event("resize"));
    });
    await page.waitForFunction(
      ({ w, h, mode }) => {
        if (globalThis.window.innerWidth !== w || globalThis.window.innerHeight !== h) {
          return false;
        }
        const tableEl = globalThis.document.querySelector('[data-testid="game-table-screen"]');
        return !tableEl || tableEl.getAttribute("data-layout-mode") === mode;
      },
      { w: viewport.width, h: viewport.height, mode: expectedMode }
    );
    await page.waitForTimeout(90);
    await auditPageScreen(page, {
      screenName,
      viewport,
      requireNoVerticalScroll: Boolean(options.requireNoVerticalScroll),
      checkTableCollisions: Boolean(options.checkTableCollisions),
      requirePhysicalCoins: Boolean(options.requirePhysicalCoins),
    });
    if (options.screenshotPrefix) {
      await page.screenshot({
        path: path.join(screenshotsDir, `${options.screenshotPrefix}-${viewport.slug}.png`),
      });
    }
    console.log(`  OK [${screenName}] ${viewport.slug}`);
  }
}

const { server, port } = await startDistServer(distDir);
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
  const baseUrl = `http://127.0.0.1:${port}`;
  const { hostContext, hostPage, guestReceivers, deliverToHost } =
    await createMockTauriHostContext(browser, distDir);

  await hostPage.setViewportSize({ width: 390, height: 844 });
  await hostPage.goto(baseUrl);
  await hostPage.evaluate(() => globalThis.document.fonts.ready);

  console.log("1/12 Auditando HomeScreen en 5 viewports...");
  await auditAcrossAllViewports(hostPage, "HomeScreen", { screenshotPrefix: "home" });

  console.log("2/12 Auditando RulesManualModal (Tembleque + ¡Fuera!) en 5 viewports...");
  await auditRulesManualScenario(hostPage, auditAcrossAllViewports);

  console.log("3/12 Auditando LobbyScreen (variantes castizas) en 5 viewports...");
  await openLobbyWithCastizoVariants(hostPage, auditAcrossAllViewports);

  console.log("4/12 Auditando HotspotGuideModal en 5 viewports...");
  await hostPage.getByRole("button", { name: /Sin Wi-Fi/i }).click();
  await hostPage.getByRole("dialog").waitFor({ state: "visible" });
  await auditAcrossAllViewports(hostPage, "HotspotGuideModal", { screenshotPrefix: "hotspot-modal" });
  await hostPage.getByRole("button", { name: /Entendido/i }).click();
  await hostPage.getByRole("dialog").waitFor({ state: "hidden" });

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
        peerId: `qa-guest-${i + 1}`,
        displayName: guestNames[i],
        guestReceivers,
        deliverToHost,
      })
    );
  }
  const allPages = [hostPage, ...guests.map((g) => g.page)];

  await hostPage.setViewportSize({ width: 1280, height: 800 });
  await hostPage.getByRole("button", { name: /^Empezar$/i }).click();
  for (const p of allPages) {
    await p.waitForSelector('[data-testid="game-table-screen"]');
  }

  // Ritual inicial en Normal (x1) (~6.1s): esperar asentamiento de la baraja en asiento 0
  await waitForRestingDeck(allPages, 0);

  const centerPhaseBox = hostPage.getByTestId("center-phase-box");
  await centerPhaseBox.waitFor({ state: "visible" });
  const noticeText = (await centerPhaseBox.textContent()) ?? "";
  if (!/Mus corrido y sin señas/i.test(noticeText)) {
    throw new Error(`Aviso de Mus corrido y sin señas inesperado en recuadro central: "${noticeText}"`);
  }

  await hostPage.getByRole("button", { name: /^Mus$/i }).click();
  await waitForRestingDeck(allPages, 1);
  if ((await hostPage.getByTestId("seat-speech-0").textContent())?.trim() !== "Mus") {
    throw new Error("Bocadillo seat-speech-0 no mostró 'Mus'");
  }

  console.log("5/12 Auditando GameTable-MusCorrido en 5 viewports...");
  await auditAcrossAllViewports(hostPage, "GameTable-MusCorrido", {
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
    screenshotPrefix: "game-table-corrido",
  });

  // Lucía (seat 1) corta Mus -> verificar LanceTransitionPlaque "La Grande" en Normal (x1)
  await hostPage.setViewportSize({ width: 1280, height: 800 });
  await guests[0].page.getByRole("button", { name: /^Corto$/i }).click();
  await verifyLanceTransitionPlaque(
    hostPage,
    "GRANDE",
    "La Grande",
    path.join(screenshotsDir, "lance-plaque-grande-1280x800.png")
  );
  await waitForRestingDeck(allPages, 1);
  console.log("  OK [T-GP-12.2] LanceTransitionPlaque (La Grande) verificada en Normal (x1)");

  await guests[0].page.getByRole("button", { name: /^Paso$/i }).click();
  await placeCustomEnvido(guests[1].page, 35);
  await guests[2].page.getByRole("button", { name: /^Subir$/i }).click();
  await guests[2].page.getByRole("button", { name: /^Subir \+3$/i }).click();
  await hostPage.getByRole("button", { name: /Quiero \(38\)/i }).waitFor({ state: "visible" });

  console.log("6/12 Auditando GameTable-Defense + Selector de Velocidad en 5 viewports...");
  await verifyAnimationSpeedControls(hostPage, screenshotsDir);
  await auditAcrossAllViewports(hostPage, "GameTable-Defense", {
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
    screenshotPrefix: "game-table-defense",
  });

  await hostPage.getByRole("button", { name: /^No quiero$/i }).click();
  await guests[1].page.getByRole("button", { name: /^No quiero$/i }).click();
  await waitForNoticeClear(hostPage);
  await hostPage.locator('[data-amarracos-withdrawn="true"]').first().waitFor({ state: "visible" });
  await waitForRestingDeck([hostPage], 1);

  console.log("7/12 Auditando GameTable-ParaSalirse (35/40 piedras) en 5 viewports...");
  await auditAcrossAllViewports(hostPage, "GameTable-ParaSalirse", {
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
    screenshotPrefix: "game-table-para-salirse",
  });

  console.log("8/12 Auditando HandShowdownModal (Órdago + sello ¡Fuera!) en 5 viewports...");
  await guests[0].page.getByRole("button", { name: /^Órdago$/i }).click();
  await guests[1].page.getByRole("button", { name: /Quiero órdago/i }).click();
  const showdownModal = hostPage.getByTestId("hand-showdown-modal");
  await showdownModal.waitFor({ state: "visible", timeout: 12000 });
  if (!((await showdownModal.textContent()) ?? "").includes("¡Fuera!")) {
    throw new Error("HandShowdownModal no muestra el sello castizo '¡Fuera!'");
  }
  await auditAcrossAllViewports(hostPage, "HandShowdownModal", { screenshotPrefix: "showdown" });

  await hostPage.getByRole("button", { name: /Iniciar siguiente juego/i }).click();
  await showdownModal.waitFor({ state: "hidden" });
  await waitForRestingDeck(allPages, 2);

  console.log("9/12 Auditando SignalsBottomSheet + caducidad de active-signal-banner (Juego 2) en 5 viewports...");
  await hostPage.getByRole("button", { name: /Pasar seña al compañero/i }).click();
  await hostPage.getByTestId("emit-signal-DOS_REYES").waitFor({ state: "visible" });
  const disabledSignalCount = await hostPage.locator('[data-testid^="emit-signal-"][disabled]').count();
  if (disabledSignalCount === 0) {
    throw new Error("TactileSignalsDrawer debe bloquear las señas que no correspondan a la mano actual");
  }
  await auditAcrossAllViewports(hostPage, "SignalsBottomSheet", {
    requireNoVerticalScroll: true,
    screenshotPrefix: "signals-sheet",
  });
  const hostEnabledSignal = hostPage.locator('[data-testid^="emit-signal-"]:not([disabled])').first();
  if ((await hostEnabledSignal.count()) > 0) {
    await hostEnabledSignal.click();
  } else {
    await hostPage.getByRole("button", { name: /Cerrar panel de señas/i }).click();
    for (const p of allPages.slice(1)) {
      await p.getByRole("button", { name: /Pasar seña al compañero/i }).click();
      const enabledBtn = p.locator('[data-testid^="emit-signal-"]:not([disabled])').first();
      if ((await enabledBtn.count()) > 0) {
        await enabledBtn.click();
        break;
      }
      await p.getByRole("button", { name: /Cerrar panel de señas/i }).click();
    }
  }
  const signalBanner = hostPage.getByTestId("active-signal-banner");
  await signalBanner.waitFor({ state: "visible" });
  await signalBanner.waitFor({ state: "hidden", timeout: 6000 });
  console.log("  OK [BUG-022] active-signal-banner desaparece automáticamente tras enviar seña verdadera");

  console.log("10/12 Verificando BUG-012 (Mus por parejas), Postre Silla 1 y BUG-011 (Al Punto)...");
  await runMusPairsAndPuntoScenario({
    allPages,
    manoSeat: 2,
    screenshotsDir,
    auditAcrossAllViewports,
  });

  console.log("11/12 Auditando Matriz Multi-Postre restante (Sillas 2, 3 y 0 × 5 viewports)...");
  await setAnimationSpeedOnAllPages(allPages, "Apagadas");

  for (const manoSeat of [3, 0, 1]) {
    const postreSeat = (manoSeat + 3) % 4;
    await waitForRestingDeck(allPages, manoSeat);
    await verifyMusPairSpeakingOrder(allPages, manoSeat, { fullRound: false });
    await waitForNoticeClear(hostPage);
    await waitForRestingDeck(allPages, manoSeat);

    await auditAcrossAllViewports(hostPage, `GameTable-PostreSeat-${postreSeat}`, {
      requireNoVerticalScroll: true,
      checkTableCollisions: true,
      screenshotPrefix: `postre-seat-${postreSeat}`,
    });

    if (manoSeat !== 1) {
      await passRemainingLancesUntilShowdown(allPages);
      await showdownModal.getByRole("button", { name: /^Siguiente mano$/i }).click();
      await showdownModal.waitFor({ state: "hidden" });
    }
  }

  console.log("12/12 Auditando formaciones TableCoinCluster (17, 28 y 34 piedras BUG-013) en 5 viewports...");
  await runCoinClusterFormationsAudit(allPages, auditAcrossAllViewports);
  await setAnimationSpeedOnAllPages(allPages, "Normal (x1)");

  for (const g of guests) {
    await g.ctx.close();
  }
  await hostContext.close();

  console.log(
    "\nOK: Certificación Geométrica Multi-Postre (4 Sillas × 5 Viewports = 20 combinaciones < 1px), Mus por parejas (BUG-012), Al Punto (BUG-011), Ceremonia de Lance (T-GP-12.2) y TableCoinCluster (BUG-013) superadas al 100 %."
  );
} finally {
  await browser.close();
  server.close();
}
