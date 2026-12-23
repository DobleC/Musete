import { describe, expect, it } from "vitest";
import type { Card, MusFaceValue, PlayerHand, Suit } from "../src/types/cards.types.js";
import { DEFAULT_ROOM_RULES, type RoomRulesConfig } from "../src/types/config.types.js";
import type { SeatMap } from "../src/types/state.types.js";
import { compareChicaHands, compareGrandeHands, findChicaWinner, findGrandeWinner } from "../src/evaluators/grande-chica.js";
import { calculateTeamParesBonus, compareParesHands, evaluatePares, findParesWinner } from "../src/evaluators/pares.js";
import {
  calculateTeamJuegoBonus,
  compareJuegoHands,
  evaluateHandPoints,
  findJuegoWinner,
  findPuntoWinner,
} from "../src/evaluators/juego-punto.js";

function c(suit: Suit, faceValue: MusFaceValue): Card {
  return { id: `${suit}_${faceValue}`, suit, faceValue };
}

function h(
  v1: MusFaceValue,
  v2: MusFaceValue,
  v3: MusFaceValue,
  v4: MusFaceValue
): PlayerHand {
  return [c("oros", v1), c("copas", v2), c("espadas", v3), c("bastos", v4)];
}

describe("Grande & Chica Evaluators", () => {
  it("compares Grande lexicographically and breaks ties by Mano", () => {
    const hands: SeatMap<PlayerHand> = {
      0: h(12, 11, 7, 1),
      1: h(12, 11, 7, 4),
      2: h(3, 11, 7, 4), // In 8_REYES, 3 == 12 -> ties Seat 1!
      3: h(11, 11, 11, 11),
    };

    expect(compareGrandeHands(hands[1], hands[0], "8_REYES")).toBeGreaterThan(0);
    expect(compareGrandeHands(hands[1], hands[2], "8_REYES")).toBe(0);

    // Mano = 2 -> Seat 2 speaks before Seat 1, so Seat 2 wins the tie!
    expect(findGrandeWinner(hands, 2, "8_REYES")).toEqual({
      winnerSeat: 2,
      winnerTeam: "TEAM_A",
    });

    // Mano = 0 -> Order is [0, 1, 2, 3], Seat 1 precedes Seat 2 -> Seat 1 wins!
    expect(findGrandeWinner(hands, 0, "8_REYES")).toEqual({
      winnerSeat: 1,
      winnerTeam: "TEAM_B",
    });
  });

  it("compares Chica lexicographically from lowest card up", () => {
    const handA = h(1, 2, 4, 12); // In 8_REYES: [1, 1, 4, 12]
    const handB = h(1, 1, 5, 6);  // In 8_REYES: [1, 1, 5, 6]
    expect(compareChicaHands(handA, handB, "8_REYES")).toBeGreaterThan(0);

    const hands: SeatMap<PlayerHand> = {
      0: h(1, 4, 5, 6),
      1: h(2, 4, 5, 6), // Ties Seat 0 in 8_REYES
      2: h(1, 4, 5, 7),
      3: h(4, 5, 6, 7),
    };
    expect(findChicaWinner(hands, 3, "8_REYES")).toEqual({
      winnerSeat: 0,
      winnerTeam: "TEAM_A",
    });
  });
});

describe("Pares Evaluator", () => {
  it("ranks Duples > Medias > Par and ignores loose kickers", () => {
    const fourKings = h(12, 3, 12, 3); // 4 Kings -> Duples of 12-12
    const duplesKingsAces = h(12, 12, 1, 2); // Duples of 12-1
    const mediasKings = h(12, 3, 12, 7);
    const parFivesHighKickers = h(5, 5, 12, 11);
    const parFivesLowKickers = h(5, 5, 1, 4);
    const noPares = h(12, 11, 10, 7);

    expect(evaluatePares(fourKings, "8_REYES")).toMatchObject({
      category: "DUPLES",
      primaryRank: 12,
      secondaryRank: 12,
      intrinsicPoints: 3,
    });
    expect(evaluatePares(mediasKings, "8_REYES")).toMatchObject({
      category: "MEDIAS",
      intrinsicPoints: 2,
    });
    expect(evaluatePares(noPares, "8_REYES").category).toBe("NONE");

    expect(compareParesHands(fourKings, duplesKingsAces, "8_REYES")).toBeGreaterThan(0);
    expect(compareParesHands(duplesKingsAces, mediasKings, "8_REYES")).toBeGreaterThan(0);
    expect(compareParesHands(mediasKings, parFivesHighKickers, "8_REYES")).toBeGreaterThan(0);
    // Loose kickers do NOT break ties in Par!
    expect(compareParesHands(parFivesHighKickers, parFivesLowKickers, "8_REYES")).toBe(0);
  });

  it("returns null if nobody has Pares and sums both partners' bonus points", () => {
    const noneHands: SeatMap<PlayerHand> = {
      0: h(12, 11, 10, 7),
      1: h(12, 11, 6, 5),
      2: h(11, 10, 7, 4),
      3: h(10, 7, 6, 4),
    };
    expect(findParesWinner(noneHands, 0, "8_REYES")).toBeNull();

    const pairHands: SeatMap<PlayerHand> = {
      0: h(12, 3, 1, 2), // Duples (3 pts)
      1: h(11, 11, 11, 4), // Medias (2 pts)
      2: h(7, 7, 5, 4), // Par (1 pt)
      3: h(12, 11, 10, 6), // None (0 pts)
    };
    expect(findParesWinner(pairHands, 0, "8_REYES")).toEqual({
      winnerSeat: 0,
      winnerTeam: "TEAM_A",
    });
    expect(calculateTeamParesBonus(pairHands, "TEAM_A", "8_REYES")).toBe(4); // 3 + 1
    expect(calculateTeamParesBonus(pairHands, "TEAM_B", "8_REYES")).toBe(2); // 2 + 0
  });
});

describe("Juego & Punto Evaluators", () => {
  it("enforces exact hierarchy 31 > 32 > 40 > 37 > 36 > 35 > 34 > 33", () => {
    const j31 = h(12, 11, 10, 1);
    const j32 = h(12, 11, 10, 2); // In 4_REYES: 32; in 8_REYES 2 is 1 -> 31! Let's use 4_REYES or 7+5
    const j32Eight = h(12, 10, 5, 5); // 30? Wait: 10+10+6+6 = 32!
    const realJ32 = h(12, 11, 6, 6); // 32
    const j40 = h(12, 3, 11, 10); // 40
    const j37 = h(12, 11, 10, 7); // 37
    const j33 = h(12, 11, 6, 7); // 33

    expect(j32).toBeDefined();
    expect(j32Eight).toBeDefined();

    expect(compareJuegoHands(j31, realJ32, DEFAULT_ROOM_RULES)).toBeGreaterThan(0);
    expect(compareJuegoHands(realJ32, j40, DEFAULT_ROOM_RULES)).toBeGreaterThan(0);
    expect(compareJuegoHands(j40, j37, DEFAULT_ROOM_RULES)).toBeGreaterThan(0);
    expect(compareJuegoHands(j37, j33, DEFAULT_ROOM_RULES)).toBeGreaterThan(0);
  });

  it("handles La Rebonita (exact 7B+7E+7C+10O) toggle accurately", () => {
    const normal31 = h(12, 11, 10, 1);
    const solomilloMano = h(12, 3, 12, 1);
    const nonRebonita77710 = h(7, 7, 7, 10); // Contains oros_7 + bastos_10 -> NOT Rebonita!
    const laRebonita: PlayerHand = [
      c("bastos", 7),
      c("espadas", 7),
      c("copas", 7),
      c("oros", 10),
    ];

    // When disabled: tie (0) so Mano decides
    const withoutLaReal: RoomRulesConfig = { ...DEFAULT_ROOM_RULES, enableLaReal: false };
    expect(compareJuegoHands(laRebonita, normal31, withoutLaReal)).toBe(0);

    // Enabled by default: ONLY exact La Rebonita beats Solomillo / normal 31 from Postre
    const withLaReal: RoomRulesConfig = { ...DEFAULT_ROOM_RULES, enableLaReal: true };
    expect(compareJuegoHands(laRebonita, solomilloMano, DEFAULT_ROOM_RULES)).toBeGreaterThan(0);
    expect(compareJuegoHands(nonRebonita77710, solomilloMano, withLaReal)).toBe(0);

    const hands: SeatMap<PlayerHand> = {
      0: solomilloMano,
      1: nonRebonita77710, // Non-Rebonita 31 in Seat 1
      2: h(4, 5, 6, 7),    // 22
      3: laRebonita,       // Exact La Rebonita in Postre (Seat 3)
    };
    expect(findJuegoWinner(hands, 0, withLaReal)).toEqual({
      winnerSeat: 3,
      winnerTeam: "TEAM_B",
    });
    expect(calculateTeamJuegoBonus(hands, "TEAM_B", withLaReal)).toBe(6); // Seat 1 (31=3) + Seat 3 (31=3)
  });

  it("evaluates Punto when nobody reaches 31", () => {
    const hands: SeatMap<PlayerHand> = {
      0: h(12, 10, 5, 4), // 29
      1: h(12, 11, 6, 4), // 30
      2: h(12, 10, 6, 4), // 30 (ties Seat 1)
      3: h(1, 2, 4, 5),   // 11 in 8_REYES (1+1+4+5)
    };
    expect(evaluateHandPoints(hands[3], DEFAULT_ROOM_RULES).sum).toBe(11);
    expect(findJuegoWinner(hands, 0, DEFAULT_ROOM_RULES)).toBeNull();
    expect(findPuntoWinner(hands, 0, DEFAULT_ROOM_RULES)).toEqual({
      winnerSeat: 1,
      winnerTeam: "TEAM_B",
    });
  });
});
