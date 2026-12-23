import { describe, expect, it } from "vitest";
import {
  SEATS,
  applyGameAction,
  createMatch,
  createMusDeck,
  generateCryptoSeed,
  shuffleCards,
  unbiasedRandomIndex,
  type CardId,
  type MatchState,
  type SeatIndex,
} from "../src/index.js";

function must(state: MatchState, action: Parameters<typeof applyGameAction>[1]): MatchState {
  const res = applyGameAction(state, action);
  if (!res.ok) {
    throw new Error(`${res.errorCode}: ${res.message}`);
  }
  return res.state;
}

const LEGACY_SEED_1337_SIGNATURE = "bastos_10,bastos_2,bastos_3,espadas_3";

describe("Cryptographic Entropy & Unbiased Fisher-Yates Uniformity (BUG-006 / T-GP-1.1)", () => {
  it("generates non-static initial hands across 150 real matches started without rngSeed", () => {
    const uniqueSeat0HandSets = new Set<string>();
    const uniqueSeeds = new Set<number>();
    let legacyHandOccurrences = 0;

    for (let i = 0; i < 150; i++) {
      const lobby = createMatch();
      uniqueSeeds.add(lobby.rngSeed);

      const started = must(lobby, { type: "START_MATCH" });
      const seat0Hand = started.hand!.hands[0];
      const unorderedSignature = seat0Hand
        .map((c) => c.id)
        .sort()
        .join(",");

      if (unorderedSignature === LEGACY_SEED_1337_SIGNATURE) {
        legacyHandOccurrences++;
      }
      uniqueSeat0HandSets.add(unorderedSignature);
    }

    // 150 fresh 32-bit Web Crypto seeds should produce overwhelming uniqueness (>> 100)
    expect(uniqueSeeds.size).toBeGreaterThan(140);
    expect(uniqueSeat0HandSets.size).toBeGreaterThan(130);
    expect(legacyHandOccurrences).toBeLessThanOrEqual(1);
  });

  it("advances PRNG state across consecutive hands within a single live match", () => {
    let state = must(createMatch(), { type: "START_MATCH" });
    const seenSeeds = new Set<number>([state.rngSeed]);
    const seenSeat0Hands = new Set<string>([
      state.hand!.hands[0].map((c) => c.id).sort().join(","),
    ]);

    for (let handIdx = 0; handIdx < 8; handIdx++) {
      const cutter = state.hand!.activeSeat!;
      state = must(state, { type: "SPEAK_MUS", seat: cutter, decision: "CORTAR_MUS" });

      let guard = 0;
      while (
        state.phase !== "HAND_SHOWDOWN" &&
        state.phase !== "GAME_FINISHED" &&
        state.phase !== "MATCH_FINISHED" &&
        guard < 25
      ) {
        guard++;
        const active = state.hand?.activeSeat;
        if (active === null || active === undefined) break;
        state = must(state, { type: "LANCE_PASO", seat: active });
      }

      if (state.matchWinnerTeam !== null) break;
      state = must(state, { type: "CONTINUE_AFTER_SHOWDOWN" });
      seenSeeds.add(state.rngSeed);
      seenSeat0Hands.add(state.hand!.hands[0].map((c) => c.id).sort().join(","));
    }

    expect(seenSeeds.size).toBeGreaterThanOrEqual(6);
    expect(seenSeat0Hands.size).toBeGreaterThanOrEqual(6);
  });

  it("handles power-of-two and arbitrary bounds in unbiasedRandomIndex and rejects invalid bounds", () => {
    const cryptoSeed = generateCryptoSeed();
    expect(Number.isInteger(cryptoSeed)).toBe(true);

    for (const bound of [1, 2, 3, 4, 8, 16, 32, 40]) {
      const step = unbiasedRandomIndex(bound, 20261220);
      expect(step.index).toBeGreaterThanOrEqual(0);
      expect(step.index).toBeLessThan(bound);
    }

    expect(() => unbiasedRandomIndex(0, 1)).toThrow(RangeError);
    expect(() => unbiasedRandomIndex(-5, 1)).toThrow(RangeError);
  });

  it("maintains uniform card distribution across all 4 seats over 2,000 shuffles (chi-squared fit)", () => {
    const deck = createMusDeck();
    const totalShuffles = 2000;
    // Each seat gets 4 of 40 cards per shuffle -> expected count per card per seat = 2000 * (4/40) = 200
    const expectedCount = (totalShuffles * 4) / 40;

    const countsBySeat: Record<SeatIndex, Map<CardId, number>> = {
      0: new Map(),
      1: new Map(),
      2: new Map(),
      3: new Map(),
    };
    for (const seat of SEATS) {
      for (const card of deck) {
        countsBySeat[seat].set(card.id, 0);
      }
    }

    let seed = 0x5eedcafe | 0;
    for (let round = 0; round < totalShuffles; round++) {
      const res = shuffleCards(deck, seed);
      seed = res.nextSeed;

      for (const seat of SEATS) {
        const start = seat * 4;
        for (let k = start; k < start + 4; k++) {
          const dealtCard = res.shuffled[k]!;
          countsBySeat[seat].set(
            dealtCard.id,
            (countsBySeat[seat].get(dealtCard.id) ?? 0) + 1
          );
        }
      }
    }

    // Degrees of freedom = 39; critical chi-square at alpha = 0.001 is ~72.06
    for (const seat of SEATS) {
      let chiSquare = 0;
      for (const [, observed] of countsBySeat[seat]) {
        const diff = observed - expectedCount;
        chiSquare += (diff * diff) / expectedCount;
        expect(observed).toBeGreaterThan(140);
        expect(observed).toBeLessThan(260);
      }
      expect(chiSquare).toBeLessThan(72);
    }
  });
});
