import {
  MUS_FACE_VALUES,
  SUITS,
  type Card,
  type CardId,
  type PlayerHand,
} from "../types/cards.types.js";
import { shuffleCards256, type RngState256 } from "./prng-256.js";

/**
 * Generates the canonical 40-card Spanish deck for Mus (excluding 8s and 9s).
 */
export function createMusDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const faceValue of MUS_FACE_VALUES) {
      const id: CardId = `${suit}_${faceValue}`;
      deck.push({ id, suit, faceValue });
    }
  }
  return deck;
}

interface WebCryptoHost {
  readonly crypto?: {
    getRandomValues(array: Uint32Array): Uint32Array;
  };
}

/**
 * Generates a fresh 32-bit signed integer seed from standard Web Crypto entropy.
 */
export function generateCryptoSeed(): number {
  const webCrypto = (globalThis as WebCryptoHost).crypto;
  if (!webCrypto || typeof webCrypto.getRandomValues !== "function") {
    throw new Error("Web Crypto API (globalThis.crypto.getRandomValues) is unavailable.");
  }
  const buffer = new Uint32Array(1);
  webCrypto.getRandomValues(buffer);
  return (buffer[0] ?? 0) | 0;
}

/**
 * Pure deterministic Mulberry32 step returning an unsigned 32-bit integer and next seed.
 */
export function nextUint32Step(seed: number): {
  readonly uint32: number;
  readonly nextSeed: number;
} {
  const nextSeed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(nextSeed ^ (nextSeed >>> 15), 1 | nextSeed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const uint32 = (t ^ (t >>> 14)) >>> 0;
  return { uint32, nextSeed };
}

/**
 * Pure deterministic Mulberry32 step returning a float in [0, 1) and the next integer seed.
 */
export function nextRandomStep(seed: number): {
  readonly unitFloat: number;
  readonly nextSeed: number;
} {
  const { uint32, nextSeed } = nextUint32Step(seed);
  return { unitFloat: uint32 / 4294967296, nextSeed };
}

/**
 * Draws an unbiased integer in [0, bound) via strict rejection sampling over 2^32.
 */
export function unbiasedRandomIndex(
  bound: number,
  seed: number
): {
  readonly index: number;
  readonly nextSeed: number;
} {
  if (!Number.isInteger(bound) || bound <= 0 || bound > 0x100000000) {
    throw new RangeError(`Invalid random bound: ${bound}`);
  }
  // Exact 53-bit integer threshold in [bound, 2^32] avoiding 32-bit wrap-around on powers of 2
  const remainder = 0x100000000 % bound;
  const threshold = remainder === 0 ? 0x100000000 : (0x100000000 - remainder) >>> 0;
  let currentSeed = seed | 0;

  for (;;) {
    const step = nextUint32Step(currentSeed);
    currentSeed = step.nextSeed;
    if (step.uint32 < threshold) {
      return { index: step.uint32 % bound, nextSeed: currentSeed };
    }
  }
}

/**
 * Pure deterministic Fisher-Yates shuffle with zero modulo bias.
 */
export function shuffleCards(
  cards: readonly Card[],
  seed: number
): {
  readonly shuffled: Card[];
  readonly nextSeed: number;
} {
  const result = [...cards];
  let currentSeed = seed | 0;

  for (let i = result.length - 1; i > 0; i--) {
    const step = unbiasedRandomIndex(i + 1, currentSeed);
    currentSeed = step.nextSeed;
    const j = step.index;
    const itemI = result[i];
    const itemJ = result[j];
    if (itemI !== undefined && itemJ !== undefined) {
      result[i] = itemJ;
      result[j] = itemI;
    }
  }

  return { shuffled: result, nextSeed: currentSeed };
}

/**
 * Safely converts an array of 4 cards into a typed 4-card tuple.
 */
export function toPlayerHand(cards: readonly Card[]): PlayerHand {
  const [c0, c1, c2, c3] = cards;
  if (!c0 || !c1 || !c2 || !c3 || cards.length !== 4) {
    throw new Error(`Expected exactly 4 cards for PlayerHand, received ${cards.length}`);
  }
  return [c0, c1, c2, c3];
}

/**
 * Draws `count` cards from `drawPile`. If `drawPile` is exhausted mid-draw,
 * shuffles ONLY `previousDiscards` (never the current round's discards) to complete the draw.
 */
export function drawCardsWithRecycle(
  drawPile: readonly Card[],
  previousDiscards: readonly Card[],
  count: number,
  seed: number
): {
  readonly drawn: Card[];
  readonly nextDrawPile: Card[];
  readonly nextPreviousDiscards: Card[];
  readonly nextSeed: number;
  readonly recycled: boolean;
} {
  if (drawPile.length >= count) {
    return {
      drawn: drawPile.slice(0, count),
      nextDrawPile: drawPile.slice(count),
      nextPreviousDiscards: [...previousDiscards],
      nextSeed: seed,
      recycled: false,
    };
  }

  const missing = count - drawPile.length;
  if (previousDiscards.length < missing) {
    throw new Error(
      `Deck invariant violated: needed ${count}, had ${drawPile.length} in drawPile and ${previousDiscards.length} in previousDiscards.`
    );
  }

  const { shuffled, nextSeed } = shuffleCards(previousDiscards, seed);
  return {
    drawn: [...drawPile, ...shuffled.slice(0, missing)],
    nextDrawPile: shuffled.slice(missing),
    nextPreviousDiscards: [],
    nextSeed,
    recycled: true,
  };
}

export function drawCardsWithRecycle256(
  drawPile: readonly Card[],
  previousDiscards: readonly Card[],
  count: number,
  rngState: RngState256
): {
  readonly drawn: Card[];
  readonly nextDrawPile: Card[];
  readonly nextPreviousDiscards: Card[];
  readonly nextState: RngState256;
  readonly recycled: boolean;
} {
  if (drawPile.length >= count) {
    return {
      drawn: drawPile.slice(0, count),
      nextDrawPile: drawPile.slice(count),
      nextPreviousDiscards: [...previousDiscards],
      nextState: rngState,
      recycled: false,
    };
  }

  const missing = count - drawPile.length;
  if (previousDiscards.length < missing) {
    throw new Error(
      `Deck invariant violated: needed ${count}, had ${drawPile.length} in drawPile and ${previousDiscards.length} in previousDiscards.`
    );
  }

  const { shuffled, nextState } = shuffleCards256(previousDiscards, rngState);
  return {
    drawn: [...drawPile, ...shuffled.slice(0, missing)],
    nextDrawPile: shuffled.slice(missing),
    nextPreviousDiscards: [],
    nextState,
    recycled: true,
  };
}
