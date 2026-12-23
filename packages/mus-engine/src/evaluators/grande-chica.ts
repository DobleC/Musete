import type { EffectiveRank, PlayerHand } from "../types/cards.types.js";
import type { DeckMode } from "../types/config.types.js";
import type { SeatIndex, SeatMap, TeamId } from "../types/state.types.js";
import { getSpeakingOrder, getTeamOfSeat } from "../core/turn-order.js";
import { getEffectiveRank } from "./card-ranks.js";

export function getGrandeSortedRanks(
  hand: PlayerHand,
  deckMode: DeckMode
): EffectiveRank[] {
  return hand.map((c) => getEffectiveRank(c, deckMode)).sort((a, b) => b - a);
}

export function getChicaSortedRanks(
  hand: PlayerHand,
  deckMode: DeckMode
): EffectiveRank[] {
  return hand.map((c) => getEffectiveRank(c, deckMode)).sort((a, b) => a - b);
}

/**
 * Returns > 0 if `handA` strictly beats `handB` at Grande, < 0 if worse, 0 if tie.
 */
export function compareGrandeHands(
  handA: PlayerHand,
  handB: PlayerHand,
  deckMode: DeckMode
): number {
  const ranksA = getGrandeSortedRanks(handA, deckMode);
  const ranksB = getGrandeSortedRanks(handB, deckMode);
  for (let i = 0; i < 4; i++) {
    const a = ranksA[i] ?? 0;
    const b = ranksB[i] ?? 0;
    if (a !== b) return a - b;
  }
  return 0;
}

/**
 * Returns > 0 if `handA` strictly beats `handB` at Chica (lower cards are better),
 * < 0 if worse, 0 if tie.
 */
export function compareChicaHands(
  handA: PlayerHand,
  handB: PlayerHand,
  deckMode: DeckMode
): number {
  const ranksA = getChicaSortedRanks(handA, deckMode);
  const ranksB = getChicaSortedRanks(handB, deckMode);
  for (let i = 0; i < 4; i++) {
    const a = ranksA[i] ?? 0;
    const b = ranksB[i] ?? 0;
    if (a !== b) return b - a;
  }
  return 0;
}

export function findGrandeWinner(
  hands: SeatMap<PlayerHand>,
  manoSeat: SeatIndex,
  deckMode: DeckMode
): { readonly winnerSeat: SeatIndex; readonly winnerTeam: TeamId } {
  const order = getSpeakingOrder(manoSeat);
  let bestSeat: SeatIndex = order[0];

  for (let i = 1; i < order.length; i++) {
    const candidate = order[i];
    if (
      candidate !== undefined &&
      compareGrandeHands(hands[candidate], hands[bestSeat], deckMode) > 0
    ) {
      bestSeat = candidate;
    }
  }

  return { winnerSeat: bestSeat, winnerTeam: getTeamOfSeat(bestSeat) };
}

export function findChicaWinner(
  hands: SeatMap<PlayerHand>,
  manoSeat: SeatIndex,
  deckMode: DeckMode
): { readonly winnerSeat: SeatIndex; readonly winnerTeam: TeamId } {
  const order = getSpeakingOrder(manoSeat);
  let bestSeat: SeatIndex = order[0];

  for (let i = 1; i < order.length; i++) {
    const candidate = order[i];
    if (
      candidate !== undefined &&
      compareChicaHands(hands[candidate], hands[bestSeat], deckMode) > 0
    ) {
      bestSeat = candidate;
    }
  }

  return { winnerSeat: bestSeat, winnerTeam: getTeamOfSeat(bestSeat) };
}
