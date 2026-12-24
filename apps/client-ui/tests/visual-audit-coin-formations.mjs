import { auditPageScreen, REQUIRED_VIEWPORTS } from "./visual-audit-checks.mjs";
import { passRemainingLancesUntilShowdown } from "./visual-audit-postre-rotation.mjs";
import {
  placeCustomEnvido,
  waitForNoticeClear,
  waitForRestingDeck,
} from "./visual-audit-scenarios.mjs";

export async function readTeamScores(hostPage) {
  return hostPage.evaluate(() => {
    const root = globalThis.document.querySelector('[data-testid="game-table-screen"]');
    return {
      TEAM_A: Number(root?.getAttribute("data-team-a-score") ?? "0"),
      TEAM_B: Number(root?.getAttribute("data-team-b-score") ?? "0"),
    };
  });
}

async function waitForTeamScore(hostPage, team, expectedScore) {
  const attr = team === "TEAM_A" ? "data-team-a-score" : "data-team-b-score";
  await hostPage.waitForFunction(
    ({ attrName, expected }) => {
      const root = globalThis.document.querySelector('[data-testid="game-table-screen"]');
      return Number(root?.getAttribute(attrName) ?? "-1") === expected;
    },
    { attrName: attr, expected: expectedScore },
    { timeout: 8000 }
  );
}

export async function awardDejadaInOpenLance(allPages, starterSeat, targetTeam, delta) {
  await waitForNoticeClear(allPages[0]);
  const order = [0, 1, 2, 3].map((k) => (starterSeat + k) % 4);
  const isTeamSeat = (seat, team) => (team === "TEAM_A" ? seat % 2 === 0 : seat % 2 === 1);
  const targetSeats = order.filter((s) => isTeamSeat(s, targetTeam));
  const otherSeats = order.filter((s) => !isTeamSeat(s, targetTeam));
  const rightRivalOf = (actor) => [(actor + 1) % 4, (actor + 3) % 4];

  if (delta === 1) {
    if (!isTeamSeat(starterSeat, targetTeam)) {
      await allPages[starterSeat].getByRole("button", { name: /^Paso$/i }).click();
    }
    const bettor = targetSeats[0];
    await allPages[bettor].getByRole("button", { name: /^Envido 2$/i }).click();
    for (const defSeat of rightRivalOf(bettor)) {
      await allPages[defSeat].getByRole("button", { name: /^No quiero$/i }).click();
    }
    return;
  }

  if (isTeamSeat(starterSeat, targetTeam)) {
    await allPages[starterSeat].getByRole("button", { name: /^Paso$/i }).click();
  }
  const initialBettor = otherSeats[0];
  await placeCustomEnvido(allPages[initialBettor], delta);
  const raiser = rightRivalOf(initialBettor)[0];
  await allPages[raiser].getByRole("button", { name: /^Subir$/i }).click();
  await allPages[raiser].getByRole("button", { name: /^Subir \+3$/i }).click();
  for (const defSeat of rightRivalOf(raiser)) {
    await allPages[defSeat].getByRole("button", { name: /^No quiero$/i }).click();
  }
}

export async function assertSeatCoinRows(page, seat, expectedRows) {
  const actualRows = await page.evaluate((s) => {
    const cluster = globalThis.document.querySelector(`[data-testid="seat-amarracos-${s}"]`);
    if (!cluster) return null;
    return Array.from(cluster.querySelectorAll("[data-coin-row]")).map(
      (r) => r.querySelectorAll("svg[data-coin]").length
    );
  }, seat);

  if (
    !actualRows ||
    actualRows.length !== expectedRows.length ||
    actualRows.some((v, idx) => v !== expectedRows[idx])
  ) {
    throw new Error(
      `[BUG-013] seat-amarracos-${seat} filas reales ${JSON.stringify(actualRows)} !== esperadas ${JSON.stringify(expectedRows)}`
    );
  }
}

/**
 * BUG-013: Verifica en los 5 viewports las formaciones reales de TableCoinCluster
 * para 17 (3 plata [1,2] + 2 cobre [2]), 28 (5 plata [2,3] + 3 cobre [1,2])
 * y 34 (6 plata [3,3] + 4 cobre [2,2]).
 */
export async function runCoinClusterFormationsAudit(allPages, auditAcrossAllViewports) {
  const hostPage = allPages[0];
  const showdownModal = hostPage.getByTestId("hand-showdown-modal");

  let scores = await readTeamScores(hostPage);
  const team17 = scores.TEAM_A <= scores.TEAM_B ? "TEAM_A" : "TEAM_B";
  const team28 = team17 === "TEAM_A" ? "TEAM_B" : "TEAM_A";

  if (scores[team17] < 17) {
    await awardDejadaInOpenLance(allPages, 3, team17, 17 - scores[team17]);
    await waitForTeamScore(hostPage, team17, 17);
  }
  await assertSeatCoinRows(hostPage, team17 === "TEAM_A" ? 0 : 1, [1, 2]);
  await assertSeatCoinRows(hostPage, team17 === "TEAM_A" ? 2 : 3, [2]);
  await auditAcrossAllViewports(hostPage, "GameTable-Coins-17", {
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
    requirePhysicalCoins: true,
    screenshotPrefix: "game-table-coins-17",
  });

  await passRemainingLancesUntilShowdown(allPages);
  await showdownModal.getByRole("button", { name: /^Siguiente mano$/i }).click();
  await showdownModal.waitFor({ state: "hidden" });
  await waitForRestingDeck(allPages, 2);
  await allPages[2].getByRole("button", { name: /^Corto$/i }).click();

  scores = await readTeamScores(hostPage);
  if (scores[team28] < 28) {
    await awardDejadaInOpenLance(allPages, 2, team28, 28 - scores[team28]);
    await waitForTeamScore(hostPage, team28, 28);
  }
  await assertSeatCoinRows(hostPage, team28 === "TEAM_A" ? 0 : 1, [2, 3]);
  await assertSeatCoinRows(hostPage, team28 === "TEAM_A" ? 2 : 3, [1, 2]);
  await auditAcrossAllViewports(hostPage, "GameTable-Coins-28", {
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
    requirePhysicalCoins: true,
    screenshotPrefix: "game-table-coins-28",
  });

  await passRemainingLancesUntilShowdown(allPages);
  await showdownModal.getByRole("button", { name: /^Siguiente mano$/i }).click();
  await showdownModal.waitFor({ state: "hidden" });
  await waitForRestingDeck(allPages, 3);
  await allPages[3].getByRole("button", { name: /^Corto$/i }).click();

  scores = await readTeamScores(hostPage);
  const team34 = scores[team17] <= 34 ? team17 : team28;
  if (scores[team34] < 34) {
    await awardDejadaInOpenLance(allPages, 3, team34, 34 - scores[team34]);
    await waitForTeamScore(hostPage, team34, 34);
  }
  const silverSeat34 = team34 === "TEAM_A" ? 0 : 1;
  await assertSeatCoinRows(hostPage, silverSeat34, [3, 3]);
  await assertSeatCoinRows(hostPage, team34 === "TEAM_A" ? 2 : 3, [2, 2]);
  await auditAcrossAllViewports(hostPage, "GameTable-Coins-34", {
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
    requirePhysicalCoins: true,
    screenshotPrefix: "game-table-coins",
  });

  const silverHolderPage = allPages[silverSeat34];
  await silverHolderPage.setViewportSize({ width: 360, height: 780 });
  await silverHolderPage.evaluate(() => {
    globalThis.window.dispatchEvent(new globalThis.Event("resize"));
  });
  await silverHolderPage.waitForFunction(() => {
    if (globalThis.window.innerWidth !== 360 || globalThis.window.innerHeight !== 780) {
      return false;
    }
    const tableEl = globalThis.document.querySelector('[data-testid="game-table-screen"]');
    return !tableEl || tableEl.getAttribute("data-layout-mode") === "portrait-mobile";
  });
  await silverHolderPage.waitForTimeout(90);
  await auditPageScreen(silverHolderPage, {
    screenName: "GameTable-ViewerCoins-34",
    viewport: REQUIRED_VIEWPORTS[0],
    requireNoVerticalScroll: true,
    checkTableCollisions: true,
    requirePhysicalCoins: true,
  });
  console.log("  OK [GameTable-ViewerCoins-34] 360x780");
}
