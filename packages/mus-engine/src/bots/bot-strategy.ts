import type { CardId, EffectiveRank, PlayerHand } from "../types/cards.types.js";
import type { RoomRulesConfig } from "../types/config.types.js";
import type { LanceId } from "../types/state.types.js";
import { getEffectiveRank } from "../evaluators/card-ranks.js";
import { evaluatePares } from "../evaluators/pares.js";
import { evaluateHandPoints } from "../evaluators/juego-punto.js";
import type { BotProfile } from "./bot-types.js";
import {
  selectExtremeCpuDiscards,
  shouldExtremeCpuCutMus,
} from "./extreme-mus-discard.js";
import {
  selectOptimalCpuDiscards,
  shouldOptimalCpuCutMus,
} from "./optimal-mus-discard.js";

export type { BotProfile } from "./bot-types.js";

/**
 * Estimates normalized hand strength in [0, 1] for a specific lance using ONLY own 4 cards.
 */
export function evaluateBotLanceStrength(
  hand: PlayerHand,
  lance: LanceId,
  config: RoomRulesConfig
): number {
  const ranks = hand.map((c) => getEffectiveRank(c, config.deckMode));

  switch (lance) {
    case "GRANDE": {
      const kings = ranks.filter((r) => r === 12).length;
      const caballos = ranks.filter((r) => r === 11).length;
      if (kings >= 3) return 0.95;
      if (kings === 2) return caballos >= 1 ? 0.8 : 0.7;
      if (kings === 1 && caballos >= 2) return 0.55;
      return kings === 1 ? 0.35 : 0.1;
    }
    case "CHICA": {
      const pitos = ranks.filter((r) => r === 1).length;
      const low = ranks.filter((r) => r <= 4).length;
      if (pitos >= 3) return 0.95;
      if (pitos === 2) return low >= 3 ? 0.8 : 0.68;
      if (pitos === 1 && low >= 3) return 0.5;
      return pitos === 1 ? 0.3 : 0.1;
    }
    case "PARES": {
      const p = evaluatePares(hand, config.deckMode);
      if (p.category === "DUPLES") return p.primaryRank === 12 ? 0.96 : 0.85;
      if (p.category === "MEDIAS") return p.primaryRank >= 10 ? 0.78 : 0.65;
      if (p.category === "PAR") return p.primaryRank === 12 ? 0.52 : 0.3;
      return 0;
    }
    case "JUEGO": {
      const j = evaluateHandPoints(hand, config);
      if (!j.hasJuego) return 0;
      if (j.sum === 31) return 0.95;
      if (j.sum === 32) return 0.8;
      if (j.sum === 40) return 0.68;
      return 0.42;
    }
    case "PUNTO": {
      const pts = evaluateHandPoints(hand, config).sum;
      if (pts === 30) return 0.94;
      if (pts === 29) return 0.82;
      if (pts === 28) return 0.70;
      if (pts === 27) return 0.54;
      if (pts >= 25) return 0.36;
      return 0.16;
    }
  }
}

export function shouldBotCutMus(
  hand: PlayerHand,
  config: RoomRulesConfig,
  profile: BotProfile,
  unitFloat = 0.5
): boolean {
  if (profile === "EXTREMA") {
    return shouldExtremeCpuCutMus(
      {
        config,
        phase: "SPEAK_MUS",
        scores: { TEAM_A: 0, TEAM_B: 0 },
        seat: 0,
        myHand: hand,
        currentBetting: null,
        decisionSeed: 1,
      },
      undefined,
      unitFloat
    );
  }

  if (profile === "OPTIMA") {
    return shouldOptimalCpuCutMus(
      {
        config,
        phase: "SPEAK_MUS",
        scores: { TEAM_A: 0, TEAM_B: 0 },
        seat: 0,
        myHand: hand,
        currentBetting: null,
        decisionSeed: 1,
      },
      undefined,
      unitFloat
    );
  }

  const pares = evaluatePares(hand, config.deckMode);
  const pts = evaluateHandPoints(hand, config);
  const ranks = hand.map((c) => getEffectiveRank(c, config.deckMode));
  const kings = ranks.filter((r) => r === 12).length;
  const pitos = ranks.filter((r) => r === 1).length;

  if (pts.sum === 31 || pts.sum === 32 || pares.category === "DUPLES") return true;
  if (pares.category === "MEDIAS") return true;
  if (pts.hasJuego && pares.category !== "NONE") return true;
  if (kings >= 2 && (pitos >= 2 || pares.category !== "NONE" || pts.hasJuego)) return true;

  if (profile === "FAROLERO" && (pts.hasJuego || kings >= 2 || pitos >= 2)) {
    return unitFloat > 0.35;
  }

  // Natural human cadence: occasionally cut with playable Juego, top Par, or Punto 29-30
  if (pts.hasJuego || pares.primaryRank >= 11 || pts.sum >= 29) {
    return unitFloat > 0.45;
  }
  if (pares.category === "PAR" || kings >= 2 || pitos >= 2) {
    return unitFloat > 0.72;
  }
  return unitFloat > 0.92;
}

/**
 * Selects 1..4 card IDs to discard, preserving Kings (12), Pitos (1) or existing pairs
 * for baseline profiles, or maximizing combinatorial post-draw EV for "OPTIMA".
 */
export function selectBotDiscards(
  hand: PlayerHand,
  config: RoomRulesConfig,
  profile: BotProfile = "ESTANDAR"
): readonly CardId[] {
  if (profile === "EXTREMA") {
    return selectExtremeCpuDiscards({
      config,
      phase: "DISCARD",
      scores: { TEAM_A: 0, TEAM_B: 0 },
      seat: 0,
      myHand: hand,
      currentBetting: null,
      decisionSeed: 1,
    });
  }

  if (profile === "OPTIMA") {
    return selectOptimalCpuDiscards({
      config,
      phase: "DISCARD",
      scores: { TEAM_A: 0, TEAM_B: 0 },
      seat: 0,
      myHand: hand,
      currentBetting: null,
      decisionSeed: 1,
    });
  }

  const rankCounts = new Map<EffectiveRank, number>();
  for (const card of hand) {
    const r = getEffectiveRank(card, config.deckMode);
    rankCounts.set(r, (rankCounts.get(r) ?? 0) + 1);
  }

  const discardCandidates = hand.filter((card) => {
    const r = getEffectiveRank(card, config.deckMode);
    const count = rankCounts.get(r) ?? 0;
    if (count >= 2) return false;
    if (r === 12) return false;
    return true;
  });

  if (discardCandidates.length >= 1) {
    return discardCandidates.map((c) => c.id);
  }

  // Mandatory minimum of 1 discard in Mus: drop the lowest non-12 or last card
  const sortedByWeakest = [...hand].sort(
    (a, b) =>
      getEffectiveRank(a, config.deckMode) - getEffectiveRank(b, config.deckMode)
  );
  const weakest = sortedByWeakest[0];
  if (!weakest) {
    return [hand[0].id];
  }
  return [weakest.id];
}
