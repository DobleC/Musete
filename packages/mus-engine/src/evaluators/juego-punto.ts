import type { PlayerHand } from "../types/cards.types.js";
import type { RoomRulesConfig } from "../types/config.types.js";
import type { SeatIndex, SeatMap, TeamId } from "../types/state.types.js";
import {
  getSpeakingOrder,
  getTeamOfSeat,
  getTeamSeats,
} from "../core/turn-order.js";
import { getCardGamePoints, isLaRealHand } from "./card-ranks.js";

/**
 * Official Spanish Mus Juego hierarchy (best to worst).
 */
export const JUEGO_HIERARCHY = [31, 32, 40, 37, 36, 35, 34, 33] as const;

export interface HandPointsEvaluation {
  readonly sum: number;
  readonly hasJuego: boolean;
  readonly isLaReal: boolean;
  readonly intrinsicJuegoPoints: 0 | 2 | 3;
}

export function evaluateHandPoints(
  hand: PlayerHand,
  config: RoomRulesConfig
): HandPointsEvaluation {
  let sum = 0;
  for (const card of hand) {
    sum += getCardGamePoints(card, config.deckMode);
  }
  const hasJuego = sum >= 31;
  const isLaReal = hasJuego && sum === 31 && isLaRealHand(hand, config);
  const intrinsicJuegoPoints = !hasJuego ? 0 : sum === 31 ? 3 : 2;

  return { sum, hasJuego, isLaReal, intrinsicJuegoPoints };
}

function getJuegoStrength(sum: number): number {
  const idx = JUEGO_HIERARCHY.indexOf(sum as (typeof JUEGO_HIERARCHY)[number]);
  return idx === -1 ? -1 : JUEGO_HIERARCHY.length - idx;
}

/**
 * Compares two hands in the Juego lance. Returns > 0 if `handA` strictly beats `handB`.
 */
export function compareJuegoHands(
  handA: PlayerHand,
  handB: PlayerHand,
  config: RoomRulesConfig
): number {
  const evalA = evaluateHandPoints(handA, config);
  const evalB = evaluateHandPoints(handB, config);

  const strengthA = getJuegoStrength(evalA.sum);
  const strengthB = getJuegoStrength(evalB.sum);

  if (strengthA !== strengthB) {
    return strengthA - strengthB;
  }
  if (evalA.sum === 31 && config.enableLaReal && evalA.isLaReal !== evalB.isLaReal) {
    return evalA.isLaReal ? 1 : -1;
  }
  return 0;
}

export function findJuegoWinner(
  hands: SeatMap<PlayerHand>,
  manoSeat: SeatIndex,
  config: RoomRulesConfig
): { readonly winnerSeat: SeatIndex; readonly winnerTeam: TeamId } | null {
  const order = getSpeakingOrder(manoSeat);
  let bestSeat: SeatIndex | null = null;

  for (const seat of order) {
    const ev = evaluateHandPoints(hands[seat], config);
    if (!ev.hasJuego) continue;
    if (
      bestSeat === null ||
      compareJuegoHands(hands[seat], hands[bestSeat], config) > 0
    ) {
      bestSeat = seat;
    }
  }

  if (bestSeat === null) return null;
  return { winnerSeat: bestSeat, winnerTeam: getTeamOfSeat(bestSeat) };
}

/**
 * Sums the intrinsic Juego points (31 -> 3 pts, 32..40 -> 2 pts) of BOTH partners on `team`.
 */
export function calculateTeamJuegoBonus(
  hands: SeatMap<PlayerHand>,
  team: TeamId,
  config: RoomRulesConfig
): number {
  const [s1, s2] = getTeamSeats(team);
  return (
    evaluateHandPoints(hands[s1], config).intrinsicJuegoPoints +
    evaluateHandPoints(hands[s2], config).intrinsicJuegoPoints
  );
}

/**
 * Compares two hands in the Punto lance (when all 4 hands have sum <= 30).
 */
export function comparePuntoHands(
  handA: PlayerHand,
  handB: PlayerHand,
  config: RoomRulesConfig
): number {
  return (
    evaluateHandPoints(handA, config).sum -
    evaluateHandPoints(handB, config).sum
  );
}

export function findPuntoWinner(
  hands: SeatMap<PlayerHand>,
  manoSeat: SeatIndex,
  config: RoomRulesConfig
): { readonly winnerSeat: SeatIndex; readonly winnerTeam: TeamId } {
  const order = getSpeakingOrder(manoSeat);
  let bestSeat: SeatIndex = order[0];

  for (let i = 1; i < order.length; i++) {
    const candidate = order[i];
    if (
      candidate !== undefined &&
      comparePuntoHands(hands[candidate], hands[bestSeat], config) > 0
    ) {
      bestSeat = candidate;
    }
  }

  return { winnerSeat: bestSeat, winnerTeam: getTeamOfSeat(bestSeat) };
}
