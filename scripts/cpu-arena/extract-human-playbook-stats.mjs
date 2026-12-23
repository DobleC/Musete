#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { ARTIFACTS_ARENA_DIR, loadMusEngine } from "./ts-loader-hook.mjs";
import { extractMusAndDiscardStats } from "./playbook-mus-and-discards.mjs";
import { extractLancesAndSignalsStats } from "./playbook-lances-and-signals.mjs";
import { extractEndgameAndArenaStats } from "./playbook-endgame-matrix.mjs";

function assertZeroNaNs(value, jsonPath = "$") {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(`Invalid non-finite number (${value}) at ${jsonPath}`);
    }
    return 1;
  }
  if (Array.isArray(value)) {
    let count = 0;
    for (let i = 0; i < value.length; i++) {
      count += assertZeroNaNs(value[i], `${jsonPath}[${i}]`);
    }
    return count;
  }
  if (value !== null && typeof value === "object") {
    let count = 0;
    for (const [k, v] of Object.entries(value)) {
      count += assertZeroNaNs(v, `${jsonPath}.${k}`);
    }
    return count;
  }
  return 0;
}

async function main() {
  const t0 = performance.now();
  const eng = await loadMusEngine();

  const tMus0 = performance.now();
  const musAndDiscards = await extractMusAndDiscardStats();
  const musMs = Math.round(performance.now() - tMus0);

  const tLan0 = performance.now();
  const lancesAndSignals = await extractLancesAndSignalsStats();
  const lanMs = Math.round(performance.now() - tLan0);

  const tEnd0 = performance.now();
  const endgameAndArena = await extractEndgameAndArenaStats();
  const endMs = Math.round(performance.now() - tEnd0);

  const totalMs = Math.round(performance.now() - t0);

  const payload = {
    schemaVersion: "1.0.0",
    generatedBy: "scripts/cpu-arena/extract-human-playbook-stats.mjs",
    runtimeMs: { total: totalMs, musAndDiscards: musMs, lancesAndSignals: lanMs, endgameAndArena: endMs },
    combinatorialConstants: {
      deckCards: 40,
      totalFourCardDeals: 91390,
      canonicalHands8ReyesWithLaReal: 331,
      canonicalHands4ReyesWithLaReal: 716,
      calibratedExtremeParams: eng.CALIBRATED_EXTREME_PARAMS,
    },
    ...musAndDiscards,
    ...lancesAndSignals,
    ...endgameAndArena,
  };

  const numericLeafCount = assertZeroNaNs(payload);
  fs.mkdirSync(ARTIFACTS_ARENA_DIR, { recursive: true });
  const outPath = path.join(ARTIFACTS_ARENA_DIR, "playbook-stats.json");
  const serialized = JSON.stringify(payload, null, 2);
  fs.writeFileSync(outPath, `${serialized}\n`, "utf8");

  const b1 = payload.block1_musAtlas;
  const b2 = payload.block2_surgicalDiscardsAndDepletion;
  const b5 = payload.block5_cardRemovalAndAdaptation;

  console.log("=== MUSETE HUMAN PLAYBOOK STATS EXTRACTED ===");
  console.log(`Output: ${outPath} (${(Buffer.byteLength(serialized) / 1024).toFixed(1)} KB)`);
  console.log(`Validated numeric leaves: ${numericLeafCount} (0 NaN / 0 Infinity)`);
  console.log(`Runtime: ${totalMs} ms (Mod1=${musMs}ms, Mod2=${lanMs}ms, Mod3=${endMs}ms)`);
  console.log(`8R Cut Rates (40): Mano=${(b1["8_REYES"].cutRates40.mano * 100).toFixed(2)}% | Postre=${(b1["8_REYES"].cutRates40.postre_allThreeMus * 100).toFixed(2)}% | CorridoR0=${(b1["8_REYES"].cutRates40.corrido_r0 * 100).toFixed(2)}%`);
  console.log(`4R Cut Rates (40): Mano=${(b1["4_REYES"].cutRates40.mano * 100).toFixed(2)}% | Postre=${(b1["4_REYES"].cutRates40.postre_allThreeMus * 100).toFixed(2)}% | CorridoR0=${(b1["4_REYES"].cutRates40.corrido_r0 * 100).toFixed(2)}%`);
  console.log(`8R Pile Cerdos%: R0=${b2.depletion["8_REYES"].drawPileByRound[0].cerdosPct}% -> R1=${b2.depletion["8_REYES"].drawPileByRound[1].cerdosPct}% -> R2=${b2.depletion["8_REYES"].drawPileByRound[2].cerdosPct}% -> R3(recycled)=${b2.depletion["8_REYES"].drawPileByRound[3].cerdosPct}%`);
  console.log(`8R P(Juego | Pares:No)=${b5.removal["8_REYES"].paresConditioning.givenParesNo.pJuegoPct}% vs P(Juego | Pares:Si)=${b5.removal["8_REYES"].paresConditioning.givenParesSi.pJuegoPct}%`);
  console.log(`Para salirse puzzles verified: ${payload.block8_paraSalirseTacticalPuzzles.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
