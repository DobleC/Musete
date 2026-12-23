import { describe, expect, it } from "vitest";
import type { Card, MusFaceValue, PlayerHand } from "../src/types/cards.types.js";
import { DEFAULT_ROOM_RULES, type RoomRulesConfig } from "../src/types/config.types.js";
import { compareGrandeHands, compareChicaHands } from "../src/evaluators/grande-chica.js";
import { evaluatePares } from "../src/evaluators/pares.js";
import { evaluateHandPoints } from "../src/evaluators/juego-punto.js";

function hand(
  v1: MusFaceValue,
  v2: MusFaceValue,
  v3: MusFaceValue,
  v4: MusFaceValue
): PlayerHand {
  const mk = (v: MusFaceValue, s: "oros" | "copas" | "espadas" | "bastos"): Card => ({
    id: `${s}_${v}`,
    suit: s,
    faceValue: v,
  });
  return [mk(v1, "oros"), mk(v2, "copas"), mk(v3, "espadas"), mk(v4, "bastos")];
}

const FOUR_KINGS_RULES: RoomRulesConfig = {
  ...DEFAULT_ROOM_RULES,
  deckMode: "4_REYES",
};

describe("4 Reyes vs 8 Reyes / Cerdos & 8 Pitos", () => {
  it("treats 3s as Kings (12) and 2s as Pitos (1) in 8_REYES but not in 4_REYES", () => {
    const kingsViaThrees = hand(3, 3, 2, 2);
    const naturalCourt = hand(11, 11, 1, 4);

    // Grande: In 8_REYES, [12, 12, 1, 1] beats [11, 11, 4, 1]. In 4_REYES, [3, 3, 2, 2] loses!
    expect(compareGrandeHands(kingsViaThrees, naturalCourt, "8_REYES")).toBeGreaterThan(0);
    expect(compareGrandeHands(kingsViaThrees, naturalCourt, "4_REYES")).toBeLessThan(0);

    // Chica: In 8_REYES, [1, 1, 12, 12] beats [1, 4, 11, 11]. In 4_REYES, [2, 2, 3, 3] loses to single Ace [1, 4, 11, 11]!
    expect(compareChicaHands(kingsViaThrees, naturalCourt, "8_REYES")).toBeGreaterThan(0);
    expect(compareChicaHands(kingsViaThrees, naturalCourt, "4_REYES")).toBeLessThan(0);
  });

  it("forms mixed pairs (12+3 and 1+2) only in 8_REYES", () => {
    const mixedHand = hand(12, 3, 1, 2);

    expect(evaluatePares(mixedHand, "8_REYES")).toMatchObject({
      category: "DUPLES",
      primaryRank: 12,
      secondaryRank: 1,
      intrinsicPoints: 3,
    });

    expect(evaluatePares(mixedHand, "4_REYES")).toMatchObject({
      category: "NONE",
      intrinsicPoints: 0,
    });
  });

  it("scores 3s as 10 pts and 2s as 1 pt in Juego under 8_REYES", () => {
    const threeThreesAndTwo = hand(3, 3, 3, 2);

    // 8_REYES: 10 + 10 + 10 + 1 = 31 (Juego of 31 -> 3 intrinsic pts!)
    expect(evaluateHandPoints(threeThreesAndTwo, DEFAULT_ROOM_RULES)).toEqual({
      sum: 31,
      hasJuego: true,
      isLaReal: false,
      intrinsicJuegoPoints: 3,
    });

    // 4_REYES: 3 + 3 + 3 + 2 = 11 (Punto of 11 -> 0 intrinsic Juego pts!)
    expect(evaluateHandPoints(threeThreesAndTwo, FOUR_KINGS_RULES)).toEqual({
      sum: 11,
      hasJuego: false,
      isLaReal: false,
      intrinsicJuegoPoints: 0,
    });
  });
});
