import type { Card, CardId, EffectiveRank, PlayerHand } from "../types/cards.types.js";
import type { DeckMode, RoomRulesConfig } from "../types/config.types.js";

export const LA_REBONITA_CARD_IDS: ReadonlySet<CardId> = new Set<CardId>([
  "bastos_7",
  "espadas_7",
  "copas_7",
  "oros_10",
]);

/**
 * Maps a card's face value to its effective rank in Grande, Chica, and Pares.
 * In '8_REYES', 3 becomes 12 (Rey/Cerdo) and 2 becomes 1 (As/Pito).
 */
export function getEffectiveRank(card: Card, deckMode: DeckMode): EffectiveRank {
  if (deckMode === "8_REYES") {
    if (card.faceValue === 3) return 12;
    if (card.faceValue === 2) return 1;
  }
  return card.faceValue;
}

/**
 * Maps a card to its point value in Juego/Punto.
 * Court cards (10, 11, 12 — including 3 in '8_REYES') are worth 10 points.
 */
export function getCardGamePoints(card: Card, deckMode: DeckMode): number {
  const rank = getEffectiveRank(card, deckMode);
  return rank >= 10 ? 10 : rank;
}

/**
 * Checks whether the 4 cards in `hand` are the exact "La Rebonita / La Real Verdadera":
 * `bastos_7`, `espadas_7`, `copas_7`, and `oros_10` (three specific 7s + Sota de Oros = 31).
 */
export function isLaRebonitaCards(hand: PlayerHand): boolean {
  const seen = new Set<CardId>();
  for (const card of hand) {
    if (!LA_REBONITA_CARD_IDS.has(card.id) || seen.has(card.id)) {
      return false;
    }
    seen.add(card.id);
  }
  return seen.size === 4;
}

/**
 * Checks whether a hand is "La Rebonita / La Real Verdadera" (`bastos_7` + `espadas_7` + `copas_7` + `oros_10`),
 * active only when `config.enableLaReal` is explicitly enabled.
 */
export function isLaRealHand(
  hand: PlayerHand,
  config: RoomRulesConfig
): boolean {
  return config.enableLaReal && isLaRebonitaCards(hand);
}
