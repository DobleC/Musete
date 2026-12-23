/**
 * Spanish deck suits used in Mus (no hierarchy exists among suits).
 */
export const SUITS = ["oros", "copas", "espadas", "bastos"] as const;
export type Suit = (typeof SUITS)[number];

/**
 * The 10 official face values per suit in the 40-card Mus deck (8s and 9s excluded).
 */
export const MUS_FACE_VALUES = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] as const;
export type MusFaceValue = (typeof MUS_FACE_VALUES)[number];

/**
 * Canonical identifier matching `/cards/{suit}_{faceValue}.svg`.
 */
export type CardId = `${Suit}_${MusFaceValue}`;

/**
 * Normalized rank after applying 4-Kings or 8-Kings equivalence rules.
 */
export type EffectiveRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 10 | 11 | 12;

export interface Card {
  readonly id: CardId;
  readonly suit: Suit;
  readonly faceValue: MusFaceValue;
}

/**
 * Every seated player holds exactly 4 cards at rest.
 */
export type PlayerHand = readonly [Card, Card, Card, Card];
