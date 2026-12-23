import type { EffectiveRank, PlayerHand } from "../types/cards.types.js";
import type { DeckMode, RoomRulesConfig } from "../types/config.types.js";
import type { LanceId } from "../types/state.types.js";
import { getEffectiveRank, isLaRealHand } from "../evaluators/card-ranks.js";
import { JUEGO_HIERARCHY } from "../evaluators/juego-punto.js";

export type EndgameDiscardMode = "NORMAL" | "STOPPER" | "CLOSE_FAST";

export const DISTINCT_RANKS_8: readonly EffectiveRank[] = [12, 11, 10, 7, 6, 5, 4, 1];
export const DISTINCT_RANKS_4: readonly EffectiveRank[] = [12, 11, 10, 7, 6, 5, 4, 3, 2, 1];

export interface EncodedLanceKeys {
  readonly grandeKey: number;
  readonly chicaKey: number;
  readonly hasPares: boolean;
  readonly paresKey: number;
  readonly hasJuego: boolean;
  readonly juegoKey: number;
  readonly puntoKey: number;
  readonly kings: number;
  readonly pitos: number;
}

export interface CanonicalHand extends EncodedLanceKeys {
  readonly counts: readonly (readonly [EffectiveRank, number])[];
  readonly wayScale: number;
  readonly quality: number;
  readonly lanceStrength: Readonly<Record<LanceId, number>>;
}

const UNIVERSE_CACHE = new Map<string, readonly CanonicalHand[]>();

export function baseDeckCount(rank: EffectiveRank, deckMode: DeckMode): number {
  if (deckMode === "8_REYES") {
    return rank === 12 || rank === 1 ? 8 : rank === 2 || rank === 3 ? 0 : 4;
  }
  return 4;
}

export function combSmall(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 1) return n;
  if (k === 2) return (n * (n - 1)) / 2;
  if (k === 3) return (n * (n - 1) * (n - 2)) / 6;
  return k === 0 || k === n ? 1 : (n * (n - 1) * (n - 2) * (n - 3)) / 24;
}

export function encodeSortedRanks(
  a: EffectiveRank,
  b: EffectiveRank,
  c: EffectiveRank,
  d: EffectiveRank,
  isLaReal: boolean
): EncodedLanceKeys {
  const grandeKey = (a << 12) | (b << 8) | (c << 4) | d;
  const chicaKey = ((15 - d) << 12) | ((15 - c) << 8) | ((15 - b) << 4) | (15 - a);

  let cat = 0;
  let pri = 0;
  let sec = 0;
  if (a === d) { cat = 3; pri = a; sec = a; }
  else if (a === b && c === d) { cat = 3; pri = a; sec = c; }
  else if (a === c || b === d) { cat = 2; pri = b; }
  else if (a === b || b === c || c === d) { cat = 1; pri = a === b ? a : b === c ? b : c; }

  const sum = (a >= 10 ? 10 : a) + (b >= 10 ? 10 : b) + (c >= 10 ? 10 : c) + (d >= 10 ? 10 : d);
  const hasJuego = sum >= 31;
  const jIdx = hasJuego ? JUEGO_HIERARCHY.indexOf(sum as (typeof JUEGO_HIERARCHY)[number]) : -1;
  const jStrength = jIdx === -1 ? 0 : JUEGO_HIERARCHY.length - jIdx;
  const isReal = isLaReal && a === 10 && b === 7 && c === 7 && d === 7;
  const kings = (a === 12 ? 1 : 0) + (b === 12 ? 1 : 0) + (c === 12 ? 1 : 0) + (d === 12 ? 1 : 0);
  const pitos = (a === 1 ? 1 : 0) + (b === 1 ? 1 : 0) + (c === 1 ? 1 : 0) + (d === 1 ? 1 : 0);

  return {
    grandeKey,
    chicaKey,
    hasPares: cat > 0,
    paresKey: (cat << 8) | (pri << 4) | sec,
    hasJuego,
    juegoKey: (jStrength << 1) | (isReal ? 1 : 0),
    puntoKey: hasJuego ? 0 : sum,
    kings,
    pitos,
  };
}

export function encodePlayerHand(hand: PlayerHand, config: RoomRulesConfig): EncodedLanceKeys {
  let a = getEffectiveRank(hand[0], config.deckMode);
  let b = getEffectiveRank(hand[1], config.deckMode);
  let c = getEffectiveRank(hand[2], config.deckMode);
  let d = getEffectiveRank(hand[3], config.deckMode);
  if (a < b) { const t = a; a = b; b = t; }
  if (c < d) { const t = c; c = d; d = t; }
  if (a < c) { const t = a; a = c; c = t; }
  if (b < d) { const t = b; b = d; d = t; }
  if (b < c) { const t = b; b = c; c = t; }
  return encodeSortedRanks(a, b, c, d, isLaRealHand(hand, config));
}

export function getLanceKey(enc: EncodedLanceKeys, lance: LanceId): number {
  switch (lance) {
    case "GRANDE": return enc.grandeKey;
    case "CHICA": return enc.chicaKey;
    case "PARES": return enc.paresKey;
    case "JUEGO": return enc.juegoKey;
    case "PUNTO": return enc.puntoKey;
  }
}

function buildCanonicalEntry(
  a: EffectiveRank,
  b: EffectiveRank,
  c: EffectiveRank,
  d: EffectiveRank,
  counts: readonly (readonly [EffectiveRank, number])[],
  isReal: boolean,
  wayScale: number
): CanonicalHand {
  const enc = encodeSortedRanks(a, b, c, d, isReal);
  const gStr = enc.kings >= 3 ? 0.96 : enc.kings === 2 ? 0.76 : enc.kings === 1 ? 0.36 : 0.08;
  const cStr = enc.pitos >= 3 ? 0.96 : enc.pitos === 2 ? 0.74 : enc.pitos === 1 ? 0.34 : 0.08;
  const pCat = enc.paresKey >> 8;
  const pPri = (enc.paresKey >> 4) & 15;
  const pStr = pCat === 3 ? 0.92 : pCat === 2 ? 0.75 : pCat === 1 ? (pPri === 12 ? 0.54 : 0.30) : 0;
  const jRank = enc.juegoKey >> 1;
  const jStr = !enc.hasJuego ? 0 : isReal ? 0.99 : jRank === 8 ? 0.96 : jRank === 7 ? 0.82 : jRank === 6 ? 0.68 : 0.44;
  const ptStr = enc.hasJuego ? 0 : enc.puntoKey === 30 ? 0.94 : enc.puntoKey === 29 ? 0.82 : enc.puntoKey === 28 ? 0.70 : enc.puntoKey === 27 ? 0.54 : enc.puntoKey >= 25 ? 0.36 : 0.16;
  const quality = Math.min(1, (gStr + cStr + pStr + (enc.hasJuego ? jStr * 1.3 : ptStr * 0.5)) / 2.6);
  return {
    ...enc,
    counts,
    wayScale,
    quality,
    lanceStrength: { GRANDE: gStr, CHICA: cStr, PARES: pStr, JUEGO: jStr, PUNTO: ptStr },
  };
}

export function getHandUniverse(config: RoomRulesConfig): readonly CanonicalHand[] {
  const cacheKey = `${config.deckMode}:${config.enableLaReal ? 1 : 0}`;
  const existing = UNIVERSE_CACHE.get(cacheKey);
  if (existing) return existing;

  const ranks = config.deckMode === "8_REYES" ? DISTINCT_RANKS_8 : DISTINCT_RANKS_4;
  const list: CanonicalHand[] = [];

  for (let i = 0; i < ranks.length; i++) {
    for (let j = i; j < ranks.length; j++) {
      for (let k = j; k < ranks.length; k++) {
        for (let l = k; l < ranks.length; l++) {
          const a = ranks[i]!;
          const b = ranks[j]!;
          const c = ranks[k]!;
          const d = ranks[l]!;
          const map = new Map<EffectiveRank, number>();
          for (const r of [a, b, c, d]) map.set(r, (map.get(r) ?? 0) + 1);
          const counts = Array.from(map.entries());

          if (config.enableLaReal && a === 10 && b === 7 && c === 7 && d === 7) {
            // Only 1 of the 16 (Sota + three 7s) suit combinations is La Rebonita
            list.push(buildCanonicalEntry(a, b, c, d, counts, false, 15 / 16));
            list.push(buildCanonicalEntry(a, b, c, d, counts, true, 1 / 16));
          } else {
            list.push(buildCanonicalEntry(a, b, c, d, counts, false, 1));
          }
        }
      }
    }
  }

  UNIVERSE_CACHE.set(cacheKey, list);
  return list;
}

export function evaluateRankTupleEv(
  r0: EffectiveRank,
  r1: EffectiveRank,
  r2: EffectiveRank,
  r3: EffectiveRank,
  config: RoomRulesConfig,
  precIndex: number,
  mode: EndgameDiscardMode = "NORMAL",
  exactLaReal?: boolean
): number {
  let a: number = r0, b: number = r1, c: number = r2, d: number = r3;
  if (a < b) { const t = a; a = b; b = t; }
  if (c < d) { const t = c; c = d; d = t; }
  if (a < c) { const t = a; a = c; c = t; }
  if (b < d) { const t = b; b = d; d = t; }
  if (b < c) { const t = b; b = c; c = t; }

  if (config.enablePerete && a === 7 && b === 6 && c === 5 && d === 4) {
    return 0.35;
  }

  const is4R = config.deckMode === "4_REYES";
  const pos = precIndex === 0 ? 1 : precIndex === 3 ? -1 : 0;
  const kings = (a === 12 ? 1 : 0) + (b === 12 ? 1 : 0) + (c === 12 ? 1 : 0) + (d === 12 ? 1 : 0);
  const pitos = (a === 1 ? 1 : 0) + (b === 1 ? 1 : 0) + (c === 1 ? 1 : 0) + (d === 1 ? 1 : 0);

  const grandeEv = !is4R
    ? (kings === 4 ? 2.65 + 0.25 * pos : kings === 3 ? 1.85 + (d >= 10 ? 0.25 : 0) + 0.22 * pos : kings === 2 ? 0.72 + (c >= 10 ? 0.22 : 0) + 0.20 * pos : kings === 1 ? (b >= 11 ? 0.05 : -0.22) : -0.55)
    : (kings >= 3 ? 2.85 + 0.15 * pos : kings === 2 ? 1.85 + (c >= 10 ? 0.20 : 0) + 0.18 * pos : kings === 1 ? 0.58 + (b === 11 ? 0.28 : b === 10 ? 0.14 : 0) + 0.16 * pos : a === 11 && b === 11 ? 0.15 : -0.48);

  const chicaEv = !is4R
    ? (pitos === 4 ? 2.55 + 0.22 * pos : pitos === 3 ? 1.65 + (a <= 5 ? 0.25 : 0) + 0.20 * pos : pitos === 2 ? 0.62 + (b <= 5 ? 0.22 : 0) + 0.18 * pos : pitos === 1 ? (c <= 4 && b <= 6 ? 0.12 : -0.20) : -0.50)
    : (pitos >= 3 ? 2.70 + 0.15 * pos : pitos === 2 ? 1.70 + (b <= 4 ? 0.20 : 0) + 0.16 * pos : pitos === 1 ? 0.55 + (c === 2 ? 0.32 : c <= 4 ? 0.15 : 0) + 0.15 * pos : d === 2 && c <= 3 ? 0.22 : -0.45);

  let paresEv = 0;
  if (a === d) paresEv = a === 12 ? 4.4 : 3.6 + 0.2 * pos;
  else if (a === b && c === d) paresEv = (a === 12 ? 3.8 : a >= 10 ? 3.25 : 2.85) + (is4R ? 0.35 : 0) + 0.22 * pos;
  else if (a === c || b === d) paresEv = (b === 12 ? 2.55 : b >= 10 ? 1.85 : 1.35) + (is4R ? 0.45 : 0) + 0.18 * pos;
  else if (a === b || b === c || c === d) {
    const pr = a === b ? a : b === c ? b : c;
    paresEv = !is4R
      ? (pr === 12 ? 0.85 + 0.25 * pos : pr === 11 ? 0.32 + 0.1 * pos : pr === 10 ? 0.16 : 0.04)
      : (pr === 12 ? 1.35 + 0.20 * pos : pr === 11 ? 0.78 + 0.15 * pos : pr === 10 ? 0.52 : 0.28);
  }

  const sum = (a >= 10 ? 10 : a) + (b >= 10 ? 10 : b) + (c >= 10 ? 10 : c) + (d >= 10 ? 10 : d);
  const normal31Ev = !is4R
    ? (precIndex === 0 ? 4.30 : precIndex === 3 ? 2.40 : 3.25)
    : (precIndex === 0 ? 4.50 : precIndex === 3 ? 3.45 : 3.95);
  const is10777 = a === 10 && b === 7 && c === 7 && d === 7;
  const ev31 =
    exactLaReal === true
      ? 4.75
      : exactLaReal === false || !config.enableLaReal || !is10777
        ? normal31Ev
        : (4.75 + 15 * normal31Ev) / 16;

  const juegoEv =
    sum === 31 ? ev31 :
    sum === 32 ? (is4R ? 3.15 : 2.45) + 0.28 * pos :
    sum === 40 ? (is4R ? 2.05 : 1.45) + 0.18 * pos :
    sum >= 35 ? (is4R ? 1.45 : 0.85) :
    sum >= 33 ? (is4R ? 1.15 : 0.55) :
    sum === 30 ? (is4R ? 0.95 : 0.52) + 0.20 * pos :
    sum >= 28 ? (is4R ? 0.55 : 0.22) + 0.10 * pos : -0.22;

  if (mode === "STOPPER") {
    const bonus = sum === 31 || a === d || (a === b && c === d) ? 0.75 : 0;
    return (grandeEv > 0 ? grandeEv * 1.5 : grandeEv) + (chicaEv > 0 ? chicaEv * 1.3 : chicaEv) + paresEv * 0.8 + juegoEv * 0.85 + bonus;
  }
  if (mode === "CLOSE_FAST") {
    return (grandeEv > 0 ? grandeEv * 1.65 : grandeEv) + (chicaEv > 0 ? chicaEv * 1.4 : chicaEv) + paresEv * 0.9 + juegoEv * 0.9;
  }
  return grandeEv + chicaEv + paresEv + juegoEv;
}
