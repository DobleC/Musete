import { auditPageScreen, REQUIRED_VIEWPORTS } from "./visual-audit-checks.mjs";

const REQUIRED_GLOSSARY_TERMS = [
  "Solomillo",
  "La Rebonita",
  "El Perete",
  "Piara",
  "Besugo",
  "Duples Gallegos",
];

export async function waitForRestingDeck(pages, expectedLeftOfSeat, timeout = 20000) {
  const selector =
    expectedLeftOfSeat === undefined
      ? '[data-testid="table-physical-deck"][data-deck-stage="RESTING"]'
      : `[data-testid="table-physical-deck"][data-deck-stage="RESTING"][data-deck-left-of-seat="${expectedLeftOfSeat}"]`;

  for (const p of pages) {
    await p.locator(selector).waitFor({ state: "visible", timeout });
  }
}

export async function waitForNoticeClear(page, timeout = 15000) {
  await page
    .locator('[data-testid="center-transition-notice"]')
    .waitFor({ state: "hidden", timeout });
}

export async function verifyLanceTransitionPlaque(
  page,
  expectedLance,
  expectedTitle,
  screenshotPath
) {
  const plaque = page.locator(
    `[data-testid="lance-transition-plaque"][data-lance-herald="${expectedLance}"]`
  );
  await plaque.waitFor({ state: "visible", timeout: 12000 });
  const text = (await plaque.textContent()) ?? "";
  if (!text.includes(expectedTitle)) {
    throw new Error(
      `lance-transition-plaque (${expectedLance}) no contiene "${expectedTitle}": "${text}"`
    );
  }
  if (screenshotPath) {
    await page.waitForTimeout(180);
    await page.screenshot({ path: screenshotPath });
  }
  await waitForNoticeClear(page);
}

export async function placeCustomEnvido(page, targetAmount) {
  if (targetAmount === 2) {
    await page.getByRole("button", { name: /^Envido 2$/i }).click();
    return;
  }

  await page.getByRole("button", { name: /Elegir piedras de envite/i }).click();
  const plusOneBtn = page.getByRole("button", { name: /Sumar una piedra/i });

  let base = 3;
  if (targetAmount >= 10) {
    await page.getByRole("button", { name: /Fijar 10 piedras/i }).click();
    base = 10;
  } else if (targetAmount >= 5) {
    await page.getByRole("button", { name: /Fijar 5 piedras/i }).click();
    base = 5;
  }

  for (let i = base; i < targetAmount; i += 1) {
    await plusOneBtn.click();
  }

  await page
    .getByRole("button", { name: new RegExp(`^Envidar ${targetAmount}$`, "i") })
    .click();
}

export async function setAnimationSpeedOnAllPages(allPages, targetLabel) {
  const hostPage = allPages[0];
  if (!hostPage) return;
  const resolvedTarget =
    targetLabel === "Apagadas" ? "Rápida (x2)" : targetLabel;
  const menuBtn = hostPage.getByTestId("table-options-menu-button");
  await menuBtn.waitFor({ state: "visible" });
  if ((await menuBtn.getAttribute("aria-expanded")) !== "true") {
    await menuBtn.click();
  }
  const toggle = hostPage.getByTestId("animation-speed-toggle");
  await toggle.waitFor({ state: "visible" });
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const txt = (await toggle.textContent()) ?? "";
    if (txt.includes(resolvedTarget)) break;
    await toggle.click();
  }
  await menuBtn.click();
  await hostPage.getByRole("menu").waitFor({ state: "hidden" });
}

export async function auditRulesManualScenario(hostPage, auditAcrossAllViewports) {
  await hostPage.getByRole("button", { name: /^Reglamento$/i }).click();
  const modal = hostPage.getByTestId("rules-manual-modal");
  await modal.waitFor({ state: "visible" });

  await hostPage.getByTestId("rules-chapter-tab-amarracos-salirse").click();
  await hostPage.getByText(/Estado «Para salirse»/i).waitFor({ state: "visible" });
  const salirseText = (await modal.textContent()) ?? "";
  if (!salirseText.includes("¡Fuera!") || /\bAdentro\b/i.test(salirseText)) {
    throw new Error(
      "Capítulo amarracos-salirse no muestra '¡Fuera!' o conserva 'Adentro'"
    );
  }

  await hostPage.getByTestId("rules-chapter-tab-vocabulario-castizo").click();
  const glossaryText = (await modal.textContent()) ?? "";
  for (const term of REQUIRED_GLOSSARY_TERMS) {
    if (!glossaryText.includes(term)) {
      throw new Error(
        `Falta el término castizo "${term}" en el capítulo vocabulario-castizo`
      );
    }
  }

  await hostPage.waitForFunction(() => {
    const imgs = Array.from(
      globalThis.document.querySelectorAll('[data-testid^="rules-card-"] img')
    );
    return (
      imgs.length === 4 &&
      imgs.every((img) => img.complete && img.naturalWidth > 0)
    );
  });

  await auditAcrossAllViewports(hostPage, "RulesManualModal", {
    screenshotPrefix: "rules-manual",
  });

  await hostPage.getByRole("button", { name: /Cerrar reglamento/i }).click();
  await modal.waitFor({ state: "hidden" });
}

export async function openLobbyWithCastizoVariants(
  hostPage,
  auditAcrossAllViewports
) {
  await hostPage.fill("#player-name-input", "Carlos");
  await hostPage.getByRole("button", { name: /Abrir mesa local/i }).click();
  await hostPage.waitForSelector('[data-testid="room-pin-badge"]');
  await hostPage.getByRole("button", { name: /^Táctiles$/i }).click();

  const optionalSection = hostPage.getByTestId("optional-castizo-rules");
  await optionalSection.waitFor({ state: "visible" });
  const rulesText = (await optionalSection.textContent()) ?? "";
  for (const variantName of [
    "Mus corrido y sin señas",
    "La Rebonita",
    "El Perete",
  ]) {
    if (!rulesText.includes(variantName)) {
      throw new Error(`Selector opcional ausente en sala: "${variantName}"`);
    }
  }

  await hostPage.getByTestId("toggle-el-perete-off").click();
  await hostPage.getByTestId("toggle-el-perete-on").click();
  await auditAcrossAllViewports(hostPage, "LobbyScreen", {
    screenshotPrefix: "lobby",
  });
  await hostPage.getByTestId("toggle-el-perete-off").click();
}

export async function verifyAnimationSpeedControls(hostPage, screenshotsDir) {
  for (const vp of [
    { width: 1280, height: 800, slug: "1280x800", auditMobileMenu: false },
    { width: REQUIRED_VIEWPORTS[0].width, height: REQUIRED_VIEWPORTS[0].height, slug: REQUIRED_VIEWPORTS[0].slug, auditMobileMenu: true },
  ]) {
    await hostPage.setViewportSize({ width: vp.width, height: vp.height });
    await hostPage.evaluate(() => {
      globalThis.window.dispatchEvent(new globalThis.Event("resize"));
    });
    await hostPage.waitForTimeout(100);

    const menuBtn = hostPage.getByTestId("table-options-menu-button");
    await menuBtn.waitFor({ state: "visible" });
    const box = await menuBtn.boundingBox();
    if (!box || box.width < 43.5 || box.height < 43.5) {
      throw new Error(
        `Botón flotante table-options-menu-button < 44x44px en ${vp.width}x${vp.height}: ${JSON.stringify(box)}`
      );
    }

    await menuBtn.click();
    const speedToggle = hostPage.getByTestId("animation-speed-toggle");
    await speedToggle.waitFor({ state: "visible" });
    const pointsToggle = hostPage.getByTestId("hand-points-toggle");
    await pointsToggle.waitFor({ state: "visible" });

    const menuItems = await hostPage.getByRole("menuitem").allTextContents();
    if (
      !menuItems[0]?.includes("Reglamento del Mus") ||
      !menuItems[1]?.includes("Silenciar sonido") ||
      !menuItems[2]?.includes("Velocidad:") ||
      !menuItems[3]?.includes("Puntuaciones:")
    ) {
      throw new Error(
        `Orden inesperado en FloatingTableMenu: ${JSON.stringify(menuItems)}`
      );
    }

    if (screenshotsDir) {
      await hostPage.screenshot({
        path: `${screenshotsDir}/floating-menu-${vp.slug}.png`,
      });
    }

    await pointsToggle.click();
    if (!((await pointsToggle.textContent()) ?? "").includes("Desactivadas")) {
      throw new Error("hand-points-toggle no cambió a Desactivadas");
    }
    await pointsToggle.click();
    if (!((await pointsToggle.textContent()) ?? "").includes("Activadas")) {
      throw new Error("hand-points-toggle no volvió a Activadas");
    }

    if (vp.auditMobileMenu) {
      await auditPageScreen(hostPage, {
        screenName: "GameTable-MobileSpeedMenu",
        viewport: REQUIRED_VIEWPORTS[0],
        requireNoVerticalScroll: true,
        checkTableCollisions: true,
      });
    }

    for (const expectedLabel of ["Rápido", "Lento", "Normal"]) {
      await speedToggle.click();
      const txt = (await speedToggle.textContent()) ?? "";
      if (!txt.includes(expectedLabel)) {
        throw new Error(
          `Etiqueta inesperada en animation-speed-toggle (${vp.width}x${vp.height}): "${txt}" !== "${expectedLabel}"`
        );
      }
    }

    await menuBtn.click();
    await hostPage.getByRole("menu").waitFor({ state: "hidden" });
  }

  for (const compactVp of [
    REQUIRED_VIEWPORTS[0],
    { slug: "360x670", width: 360, height: 670, isMobile: true },
  ]) {
    await hostPage.setViewportSize({ width: compactVp.width, height: compactVp.height });
    await hostPage.evaluate(() => {
      globalThis.window.dispatchEvent(new globalThis.Event("resize"));
    });
    await hostPage.waitForTimeout(90);
    await hostPage.getByRole("button", { name: /^Subir$/i }).click();
    await hostPage.getByTestId("bet-stepper").waitFor({ state: "visible" });
    await auditPageScreen(hostPage, {
      screenName: "GameTable-BetStepper",
      viewport: compactVp,
      requireNoVerticalScroll: true,
      checkTableCollisions: true,
    });
    await hostPage.getByRole("button", { name: /^Volver$/i }).click();
    await hostPage.getByTestId("bet-stepper").waitFor({ state: "hidden" });
  }

  await hostPage.setViewportSize({ width: 844, height: 390 });
  await hostPage.evaluate(() => {
    globalThis.window.dispatchEvent(new globalThis.Event("resize"));
  });
  await hostPage.waitForTimeout(90);
  await hostPage.getByRole("button", { name: /^Subir$/i }).click();
  await hostPage.getByTestId("bet-stepper").waitFor({ state: "visible" });
  await auditPageScreen(hostPage, {
    screenName: "GameTable-BetStepper-Landscape",
    viewport: REQUIRED_VIEWPORTS[3],
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
  });
  await hostPage.getByRole("button", { name: /^Volver$/i }).click();
  await hostPage.getByTestId("bet-stepper").waitFor({ state: "hidden" });

  console.log("  OK [GameTable-FloatingMenu + BetStepper] 1280x800 + 360x780 + 360x670 + 844x390");
}
