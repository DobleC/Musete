import { describe, expect, it } from "vitest";
import {
  createMusDeck,
  drawCardsWithRecycle,
  shuffleCards,
  toPlayerHand,
} from "../src/core/deck.js";
import {
  compareSeatPrecedence,
  getOpposingTeam,
  getPartnerSeat,
  getSpeakingOrder,
  getTeamOfSeat,
  orderSeatsByMano,
} from "../src/core/turn-order.js";

describe("40-Card Deck & Non-Contaminating Recycle Invariant", () => {
  it("builds exactly 40 unique Spanish cards with zero 8s or 9s", () => {
    const deck = createMusDeck();
    expect(deck).toHaveLength(40);
    const ids = new Set(deck.map((c) => c.id));
    expect(ids.size).toBe(40);
    expect(deck.some((c) => (c.faceValue as number) === 8 || (c.faceValue as number) === 9)).toBe(false);
  });

  it("shuffles deterministically from the same integer seed", () => {
    const deck = createMusDeck();
    const s1 = shuffleCards(deck, 123456);
    const s2 = shuffleCards(deck, 123456);
    const s3 = shuffleCards(deck, 999999);

    expect(s1.shuffled.map((c) => c.id)).toEqual(s2.shuffled.map((c) => c.id));
    expect(s1.nextSeed).toBe(s2.nextSeed);
    expect(s1.shuffled.map((c) => c.id)).not.toEqual(s3.shuffled.map((c) => c.id));
  });

  it("recycles ONLY previousDiscards across multiple full-table 4-card discards", () => {
    const { shuffled, nextSeed } = shuffleCards(createMusDeck(), 42);
    // Initial deal: 16 cards in hands, 24 in drawPile
    const hands = [
      shuffled.slice(0, 4),
      shuffled.slice(4, 8),
      shuffled.slice(8, 12),
      shuffled.slice(12, 16),
    ];
    let drawPile = shuffled.slice(16);
    let previousDiscards = [] as typeof drawPile;
    let seed = nextSeed;

    expect(drawPile).toHaveLength(24);
    expect(toPlayerHand(hands[0] ?? [])).toHaveLength(4);

    // Round 1 of Mus: all 4 players discard all 4 cards (16 total)
    const round1Discards = hands.flat();
    const draw1 = drawCardsWithRecycle(drawPile, previousDiscards, 16, seed);
    expect(draw1.recycled).toBe(false);
    expect(draw1.drawn).toHaveLength(16);
    expect(draw1.nextDrawPile).toHaveLength(8);

    // Only AFTER replacement do round1Discards move into previousDiscards
    drawPile = draw1.nextDrawPile;
    previousDiscards = [...draw1.nextPreviousDiscards, ...round1Discards];
    seed = draw1.nextSeed;

    // Round 2 of Mus: all 4 players discard all 4 cards again (16 needed, only 8 in drawPile!)
    const round2Discards = draw1.drawn;
    const round2Ids = new Set(round2Discards.map((c) => c.id));

    const draw2 = drawCardsWithRecycle(drawPile, previousDiscards, 16, seed);
    expect(draw2.recycled).toBe(true);
    expect(draw2.drawn).toHaveLength(16);
    expect(draw2.nextDrawPile).toHaveLength(8);
    expect(draw2.nextPreviousDiscards).toHaveLength(0);

    // None of round2Discards could possibly appear in draw2.drawn!
    for (const card of draw2.drawn) {
      expect(round2Ids.has(card.id)).toBe(false);
    }
  });

  it("throws if toPlayerHand receives wrong card count or deck invariant breaks", () => {
    const deck = createMusDeck();
    expect(() => toPlayerHand(deck.slice(0, 3))).toThrow();
    expect(() => drawCardsWithRecycle(deck.slice(0, 2), deck.slice(2, 5), 10, 1)).toThrow();
  });

  it("computes table geometry and speaking order accurately", () => {
    expect(getTeamOfSeat(0)).toBe("TEAM_A");
    expect(getTeamOfSeat(2)).toBe("TEAM_A");
    expect(getTeamOfSeat(1)).toBe("TEAM_B");
    expect(getOpposingTeam("TEAM_A")).toBe("TEAM_B");
    expect(getPartnerSeat(1)).toBe(3);
    expect(getSpeakingOrder(2)).toEqual([2, 3, 0, 1]);
    expect(compareSeatPrecedence(2, 0, 2)).toBeLessThan(0);
    expect(orderSeatsByMano([1, 3, 2], 2)).toEqual([2, 3, 1]);
  });
});
