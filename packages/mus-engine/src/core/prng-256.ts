import type { Card } from "../types/cards.types.js";

/**
 * 256-bit cryptographic PRNG state (8 signed 32-bit integers).
 * Covers 2^256 >> 40! (~2^159.16) permutations with ChaCha8 fast-key-erasure,
 * preventing seed brute-forcing and guaranteeing forward secrecy across hands.
 */
export type RngState256 = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

interface WebCryptoHost {
  readonly crypto?: {
    getRandomValues(array: Uint32Array): Uint32Array;
  };
}

function rotl32(v: number, shift: number): number {
  return ((v << shift) | (v >>> (32 - shift))) | 0;
}

function quarterRound(x: Int32Array, a: number, b: number, c: number, d: number): void {
  let xa = x[a]!;
  let xb = x[b]!;
  let xc = x[c]!;
  let xd = x[d]!;

  xa = (xa + xb) | 0;
  xd = rotl32(xd ^ xa, 16);
  xc = (xc + xd) | 0;
  xb = rotl32(xb ^ xc, 12);
  xa = (xa + xb) | 0;
  xd = rotl32(xd ^ xa, 8);
  xc = (xc + xd) | 0;
  xb = rotl32(xb ^ xc, 7);

  x[a] = xa;
  x[b] = xb;
  x[c] = xc;
  x[d] = xd;
}

/**
 * Generates 256 bits of cryptographic entropy from Web Crypto CSPRNG.
 */
export function generateCryptoState256(): RngState256 {
  const webCrypto = (globalThis as WebCryptoHost).crypto;
  if (!webCrypto || typeof webCrypto.getRandomValues !== "function") {
    throw new Error("Web Crypto API (globalThis.crypto.getRandomValues) is unavailable.");
  }
  const buf = new Uint32Array(8);
  webCrypto.getRandomValues(buf);
  return [
    buf[0]! | 0,
    buf[1]! | 0,
    buf[2]! | 0,
    buf[3]! | 0,
    buf[4]! | 0,
    buf[5]! | 0,
    buf[6]! | 0,
    buf[7]! | 0,
  ];
}

/**
 * Deterministically expands a 32-bit integer seed into a 256-bit state via SplitMix32
 * so unit tests and Monte-Carlo arenas passing `rngSeed: number` remain 100% reproducible.
 */
export function expandSeedToState256(seed32: number): RngState256 {
  let s = seed32 | 0;
  const nextWord = (): number => {
    s = (s + 0x9e3779b9) | 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) | 0;
  };
  return [
    s,
    nextWord(),
    nextWord(),
    nextWord(),
    nextWord(),
    nextWord(),
    nextWord(),
    nextWord(),
  ];
}

/**
 * Executes one ChaCha8 fast-key-erasure block:
 * returns 8 output unsigned 32-bit integers and a ratcheted 256-bit `nextState`.
 */
export function nextChaCha8Block(state: RngState256): {
  readonly words: readonly number[];
  readonly nextState: RngState256;
} {
  const init = new Int32Array([
    0x61707865,
    0x3320646e,
    0x79622d32,
    0x6b206574,
    state[0],
    state[1],
    state[2],
    state[3],
    state[4],
    state[5],
    state[6],
    state[7],
    0x9e3779b9,
    0x243f6a88,
    0xb7e15162,
    0x6a09e667,
  ]);
  const x = new Int32Array(init);

  for (let round = 0; round < 4; round += 1) {
    quarterRound(x, 0, 4, 8, 12);
    quarterRound(x, 1, 5, 9, 13);
    quarterRound(x, 2, 6, 10, 14);
    quarterRound(x, 3, 7, 11, 15);
    quarterRound(x, 0, 5, 10, 15);
    quarterRound(x, 1, 6, 11, 12);
    quarterRound(x, 2, 7, 8, 13);
    quarterRound(x, 3, 4, 9, 14);
  }

  for (let i = 0; i < 16; i += 1) {
    x[i] = (x[i]! + init[i]!) | 0;
  }

  return {
    words: [
      x[0]! >>> 0,
      x[1]! >>> 0,
      x[2]! >>> 0,
      x[3]! >>> 0,
      x[4]! >>> 0,
      x[5]! >>> 0,
      x[6]! >>> 0,
      x[7]! >>> 0,
    ],
    nextState: [x[8]!, x[9]!, x[10]!, x[11]!, x[12]!, x[13]!, x[14]!, x[15]!],
  };
}

/**
 * Unbiased Fisher-Yates shuffle backed by 256-bit ChaCha8 fast-key-erasure state.
 */
export function shuffleCards256(
  cards: readonly Card[],
  state: RngState256
): {
  readonly shuffled: Card[];
  readonly nextState: RngState256;
} {
  const result = [...cards];
  let currentState = state;
  let pool: readonly number[] = [];
  let poolIdx = 0;

  const drawUint32 = (): number => {
    if (poolIdx >= pool.length) {
      const blk = nextChaCha8Block(currentState);
      pool = blk.words;
      currentState = blk.nextState;
      poolIdx = 0;
    }
    const val = pool[poolIdx]!;
    poolIdx += 1;
    return val;
  };

  for (let i = result.length - 1; i > 0; i -= 1) {
    const bound = i + 1;
    const remainder = 0x100000000 % bound;
    const threshold = remainder === 0 ? 0x100000000 : (0x100000000 - remainder) >>> 0;

    let uint32 = drawUint32();
    while (uint32 >= threshold) {
      uint32 = drawUint32();
    }
    const j = uint32 % bound;
    const itemI = result[i];
    const itemJ = result[j];
    if (itemI !== undefined && itemJ !== undefined) {
      result[i] = itemJ;
      result[j] = itemI;
    }
  }

  if (poolIdx === 0 && result.length <= 1) {
    currentState = nextChaCha8Block(currentState).nextState;
  }

  return { shuffled: result, nextState: currentState };
}

export function resolveMatchRngState(
  rngSeed: number,
  rngState?: RngState256
): RngState256 {
  if (rngState && (rngState[0] | 0) === (rngSeed | 0)) {
    return rngState;
  }
  return expandSeedToState256(rngSeed);
}
