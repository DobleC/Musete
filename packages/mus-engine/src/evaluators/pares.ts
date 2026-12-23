import type { EffectiveRank, PlayerHand } from "../types/cards.types.js";
import type { DeckMode } from "../types/config.types.js";
import type { SeatIndex, SeatMap, TeamId } from "../types/state.types.js";
import {
  getSpeakingOrder,
  getTeamOfSeat,
  getTeamSeats,
} from "../core/turn-order.js";
import { getEffectiveRank } from "./card-ranks.js";

export type ParesCategory = "NONE" | "PAR" | "MEDIAS" | "DUPLES";

export interface ParesEvaluation {
  readonly category: ParesCategory;
  readonly categoryStrength: 0 | 1 | 2 | 3;
  readonly primaryRank: EffectiveRank | 0;
  readonly secondaryRank: EffectiveRank | 0;
  readonly intrinsicPoints: 0 | 1 | 2 | 3;
}

export function evaluatePares(
  hand: PlayerHand,
  deckMode: DeckMode
): ParesEvaluation {
  const counts = new Map<EffectiveRank, number>();
  for (const card of hand) {
    const r = getEffectiveRank(card, deckMode);
    counts.set(r, (counts.get(r) ?? 0) + 1);
  }

  const groups = Array.from(counts.entries()).sort((a, b) =>
    b[1] !== a[1] ? b[1] - a[1] : b[0] - a[0]
  );

  const first = groups[0];
  const second = groups[1];

  if (!first || first[1] === 1) {
    return {
      category: "NONE",
      categoryStrength: 0,
      primaryRank: 0,
      secondaryRank: 0,
      intrinsicPoints: 0,
    };
  }

  if (first[1] === 4) {
    return {
      category: "DUPLES",
      categoryStrength: 3,
      primaryRank: first[0],
      secondaryRank: first[0],
      intrinsicPoints: 3,
    };
  }

  if (first[1] === 3) {
    return {
      category: "MEDIAS",
      categoryStrength: 2,
      primaryRank: first[0],
      secondaryRank: 0,
      intrinsicPoints: 2,
    };
  }

  if (first[1] === 2 && second && second[1] === 2) {
    return {
      category: "DUPLES",
      categoryStrength: 3,
      primaryRank: first[0],
      secondaryRank: second[0],
      intrinsicPoints: 3,
    };
  }

  return {
    category: "PAR",
    categoryStrength: 1,
    primaryRank: first[0],
    secondaryRank: 0,
    intrinsicPoints: 1,
  };
}

/**
 * Returns > 0 if `handA` strictly beats `handB` at Pares, < 0 if worse, 0 if tie.
 */
export function compareParesHands(
  handA: PlayerHand,
  handB: PlayerHand,
  deckMode: DeckMode
): number {
  const evalA = evaluatePares(handA, deckMode);
  const evalB = evaluatePares(handB, deckMode);

  if (evalA.categoryStrength !== evalB.categoryStrength) {
    return evalA.categoryStrength - evalB.categoryStrength;
  }
  if (evalA.primaryRank !== evalB.primaryRank) {
    return evalA.primaryRank - evalB.primaryRank;
  }
  return evalA.secondaryRank - evalB.secondaryRank;
}

export function findParesWinner(
  hands: SeatMap<PlayerHand>,
  manoSeat: SeatIndex,
  deckMode: DeckMode
): { readonly winnerSeat: SeatIndex; readonly winnerTeam: TeamId } | null {
  const order = getSpeakingOrder(manoSeat);
  let bestSeat: SeatIndex | null = null;

  for (const seat of order) {
    const ev = evaluatePares(hands[seat], deckMode);
    if (ev.category === "NONE") continue;
    if (
      bestSeat === null ||
      compareParesHands(hands[seat], hands[bestSeat], deckMode) > 0
    ) {
      bestSeat = seat;
    }
  }

  if (bestSeat === null) return null;
  return { winnerSeat: bestSeat, winnerTeam: getTeamOfSeat(bestSeat) };
}

/**
 * Sums the intrinsic Pares points (Par=1, Medias=2, Duples=3) of BOTH partners on `team`.
 */
export function calculateTeamParesBonus(
  hands: SeatMap<PlayerHand>,
  team: TeamId,
  deckMode: DeckMode
): number {
  const [s1, s2] = getTeamSeats(team);
  return (
    evaluatePares(hands[s1], deckMode).intrinsicPoints +
    evaluatePares(hands[s2], deckMode).intrinsicPoints
  );
}
