import path from "node:path";
import {
  setAnimationSpeedOnAllPages,
  verifyLanceTransitionPlaque,
  waitForNoticeClear,
  waitForRestingDeck,
} from "./visual-audit-scenarios.mjs";

function cardPoints8Reyes(rank) {
  if (rank === 12 || rank === 11 || rank === 10 || rank === 3) return 10;
  return rank === 1 || rank === 2 ? 1 : rank;
}

async function readSeatHand(page) {
  const ids = await page.evaluate(() =>
    Array.from(globalThis.document.querySelectorAll('[data-testid^="my-hand-card-"]')).map((el) =>
      (el.getAttribute("data-testid") ?? "").replace("my-hand-card-", "")
    )
  );
  const cards = ids.map((id) => {
    const rank = Number(id.split("_")[1] ?? "1");
    return { id, rank, pts: cardPoints8Reyes(rank) };
  });
  const sum = cards.reduce((acc, c) => acc + c.pts, 0);
  return { cards, sum, hasJuego: sum >= 31 };
}

function chooseDiscardsAgainstJuego(cards) {
  const tenCards = cards.filter((c) => c.pts === 10);
  const sevens = cards.filter((c) => c.rank === 7);
  if (tenCards.length > 0) {
    const selected = tenCards.map((c) => c.id);
    if (tenCards.length === 1 && sevens.length === 3) selected.push(sevens[0].id);
    return selected;
  }
  if (sevens.length >= 3) return [sevens[0].id, sevens[1].id];
  const sortedDesc = [...cards].sort((a, b) => b.pts - a.pts);
  return [sortedDesc[0].id];
}

/**
 * BUG-012: Verifica que en manos con Mano fijada el Mus se consulta por parejas
 * [manoSeat, (manoSeat + 2) % 4, (manoSeat + 1) % 4, (manoSeat + 3) % 4].
 */
export async function verifyMusPairSpeakingOrder(allPages, manoSeat, { fullRound = false } = {}) {
  const partnerSeat = (manoSeat + 2) % 4;
  const rivalRightSeat = (manoSeat + 1) % 4;
  const postreSeat = (manoSeat + 3) % 4;

  await allPages[manoSeat].getByRole("button", { name: /^Mus$/i }).waitFor({ state: "visible" });
  await allPages[partnerSeat].getByRole("button", { name: /^Mus$/i }).waitFor({ state: "visible" });
  if ((await allPages[rivalRightSeat].getByRole("button", { name: /^Mus$/i }).count()) > 0) {
    throw new Error(`[BUG-012] Asiento ${rivalRightSeat} tenía botón Mus antes que la pareja de la Mano`);
  }

  await allPages[manoSeat].getByRole("button", { name: /^Mus$/i }).click();
  await allPages[partnerSeat].getByRole("button", { name: /^Mus$/i }).waitFor({ state: "visible" });

  if ((await allPages[rivalRightSeat].getByRole("button", { name: /^Mus$/i }).count()) > 0) {
    throw new Error(
      `[BUG-012] Tras hablar Mus solo uno de la pareja de la Mano (${manoSeat}), se habilitó la otra pareja (${rivalRightSeat}) antes de que hablase el compañero (${partnerSeat})`
    );
  }

  if (!fullRound) {
    await allPages[partnerSeat].getByRole("button", { name: /^Corto$/i }).click();
    return;
  }

  await allPages[partnerSeat].getByRole("button", { name: /^Mus$/i }).click();
  await allPages[rivalRightSeat].getByRole("button", { name: /^Mus$/i }).waitFor({ state: "visible" });
  await allPages[postreSeat].getByRole("button", { name: /^Mus$/i }).waitFor({ state: "visible" });

  await allPages[rivalRightSeat].getByRole("button", { name: /^Mus$/i }).click();
  await allPages[postreSeat].getByRole("button", { name: /^Mus$/i }).waitFor({ state: "visible" });
}

export async function passCurrentLanceFourSeats(allPages, manoSeat) {
  await waitForNoticeClear(allPages[0]);
  for (let offset = 0; offset < 4; offset += 1) {
    const seat = (manoSeat + offset) % 4;
    await allPages[seat].getByRole("button", { name: /^Paso$/i }).click();
  }
}

export async function passRemainingLancesUntilShowdown(allPages) {
  const showdown = allPages[0].getByTestId("hand-showdown-modal");
  for (let guard = 0; guard < 160; guard += 1) {
    if (await showdown.isVisible()) return;
    let clickedAny = false;
    for (let s = 0; s < 4; s += 1) {
      const pasoBtn = allPages[s].getByRole("button", { name: /^Paso$/i });
      if ((await pasoBtn.count()) > 0 && (await pasoBtn.isEnabled())) {
        await pasoBtn.click();
        clickedAny = true;
        break;
      }
    }
    if (!clickedAny) await allPages[0].waitForTimeout(80);
  }
  await showdown.waitFor({ state: "visible", timeout: 10000 });
}

export async function runMusPairsAndPuntoScenario({
  allPages,
  manoSeat,
  screenshotsDir,
  auditAcrossAllViewports,
}) {
  const hostPage = allPages[0];
  const postreSeat = (manoSeat + 3) % 4;

  await verifyMusPairSpeakingOrder(allPages, manoSeat, { fullRound: true });
  console.log(
    `  OK [BUG-012] Hablar Mus por parejas verificado (${manoSeat} -> ${(manoSeat + 2) % 4} -> ${(manoSeat + 1) % 4} -> ${postreSeat})`
  );

  let grandeStarter = manoSeat;
  let handsInfo = await Promise.all(allPages.map((p) => readSeatHand(p)));
  if (!handsInfo.some((h) => h.hasJuego)) {
    grandeStarter = postreSeat;
    await allPages[postreSeat].getByRole("button", { name: /^Corto$/i }).click();
  } else {
    await setAnimationSpeedOnAllPages(allPages, "Apagadas");
    await allPages[postreSeat].getByRole("button", { name: /^Mus$/i }).click();

    for (let round = 0; round < 10; round += 1) {
      for (let s = 0; s < 4; s += 1) {
        for (const cardId of chooseDiscardsAgainstJuego(handsInfo[s].cards)) {
          await allPages[s].getByTestId(`my-hand-card-${cardId}`).click();
        }
        await allPages[s].getByRole("button", { name: /^Descartar \(/i }).click();
      }
      await waitForRestingDeck(allPages, manoSeat);
      await allPages[manoSeat].getByRole("button", { name: /^Mus$/i }).waitFor({ state: "visible" });
      handsInfo = await Promise.all(allPages.map((p) => readSeatHand(p)));

      if (!handsInfo.some((h) => h.hasJuego)) {
        await setAnimationSpeedOnAllPages(allPages, "Normal (x1)");
        grandeStarter = manoSeat;
        await allPages[manoSeat].getByRole("button", { name: /^Corto$/i }).click();
        break;
      }
      for (const speaker of [manoSeat, (manoSeat + 2) % 4, (manoSeat + 1) % 4, postreSeat]) {
        await allPages[speaker].getByRole("button", { name: /^Mus$/i }).click();
      }
    }
  }

  await waitForNoticeClear(hostPage);
  await waitForRestingDeck(allPages, manoSeat);

  console.log(`  Auditando Postre Silla ${postreSeat} (deckLeftOfSeat=${manoSeat}) en 5 viewports...`);
  await auditAcrossAllViewports(hostPage, `GameTable-PostreSeat-${postreSeat}`, {
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
    screenshotPrefix: `postre-seat-${postreSeat}`,
  });

  await passCurrentLanceFourSeats(allPages, grandeStarter);
  await verifyLanceTransitionPlaque(hostPage, "CHICA", "La Chica");
  await passCurrentLanceFourSeats(allPages, manoSeat);

  const puntoPlaque = hostPage.locator('[data-testid="lance-transition-plaque"][data-lance-herald="PUNTO"]');
  for (let guard = 0; guard < 120; guard += 1) {
    if (await puntoPlaque.isVisible()) break;
    let clickedParesPaso = false;
    for (let s = 0; s < 4; s += 1) {
      const cap = (await allPages[s].getByTestId("betting-action-bar").textContent()) ?? "";
      const pasoBtn = allPages[s].getByRole("button", { name: /^Paso$/i });
      if (cap.includes("Pares") && (await pasoBtn.count()) > 0 && (await pasoBtn.isEnabled())) {
        await pasoBtn.click();
        clickedParesPaso = true;
        break;
      }
    }
    if (!clickedParesPaso) await hostPage.waitForTimeout(80);
  }

  await verifyLanceTransitionPlaque(
    hostPage,
    "PUNTO",
    "Al Punto",
    path.join(screenshotsDir, "lance-plaque-punto-1280x800.png")
  );

  await allPages[manoSeat].getByRole("button", { name: /^Envido 2$/i }).click();
  const activeBetText = (await hostPage.getByTestId("center-active-bet").textContent()) ?? "";
  if (!activeBetText.includes("Punto") || !activeBetText.includes("2")) {
    throw new Error(`[BUG-011] Envite en Al Punto no reflejado en centro: "${activeBetText}"`);
  }
  await auditAcrossAllViewports(hostPage, "GameTable-AlPunto-Bet", {
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
    screenshotPrefix: "game-table-al-punto",
  });

  await allPages[(manoSeat + 1) % 4].getByRole("button", { name: /Quiero \(2\)/i }).click();
  const showdown = hostPage.getByTestId("hand-showdown-modal");
  await showdown.waitFor({ state: "visible", timeout: 12000 });
  const puntoStepText = (await hostPage.getByTestId("settlement-step-PUNTO").textContent()) ?? "";
  if (!puntoStepText.includes("Apuesta (2) + Punto (1)") || !puntoStepText.includes("+3")) {
    throw new Error(`[BUG-011] Liquidación de Al Punto inesperada: "${puntoStepText}"`);
  }
  console.log("  OK [BUG-011] Ceremonia y envite querido en Al Punto (+3) verificados");

  await showdown.getByRole("button", { name: /^Siguiente mano$/i }).click();
  await showdown.waitFor({ state: "hidden" });
}
