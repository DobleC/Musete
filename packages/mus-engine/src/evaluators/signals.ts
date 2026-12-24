import type { PlayerHand } from "../types/cards.types.js";
import type { RoomRulesConfig } from "../types/config.types.js";
import type { SignalCode } from "../types/state.types.js";
import { getEffectiveRank } from "./card-ranks.js";
import { evaluateHandPoints } from "./juego-punto.js";
import { evaluatePares } from "./pares.js";

export const ALL_SIGNAL_CODES: readonly SignalCode[] = [
  "DOS_REYES",
  "TRES_REYES",
  "DOS_ASES",
  "TRES_ASES",
  "DUPLES",
  "MEDIAS",
  "TREINTA_Y_UNA",
  "TREINTA_PUNTO",
  "CIEGO",
];

/**
 * Regla de veracidad de señas: en el Mus está prohibido pasar señas falsas.
 * - `DOS_REYES` / `DOS_ASES` exigen exactamente 2 reyes / 2 pitos (quedan excluidas con 3 o 4).
 * - `TRES_REYES` / `TRES_ASES` admiten 3 o 4 reyes / pitos (ya que `DUPLES` no especifica de qué rango son).
 * - `MEDIAS` exige exactamente trío (`category === "MEDIAS"`), y `DUPLES` doble pareja o 4 iguales.
 * - `TREINTA_Y_UNA` exige 31 al Juego; `TREINTA_PUNTO` exige 30 al Punto; `CIEGO` exige no llevar Pares ni Juego.
 */
export function isSignalValidForHand(
  hand: PlayerHand,
  config: RoomRulesConfig,
  signal: SignalCode
): boolean {
  let kings = 0;
  let pitos = 0;
  for (const card of hand) {
    const rank = getEffectiveRank(card, config.deckMode);
    if (rank === 12) kings += 1;
    else if (rank === 1) pitos += 1;
  }

  const pares = evaluatePares(hand, config.deckMode);
  const points = evaluateHandPoints(hand, config);

  switch (signal) {
    case "DOS_REYES":
      return kings === 2;
    case "TRES_REYES":
      return kings >= 3;
    case "DOS_ASES":
      return pitos === 2;
    case "TRES_ASES":
      return pitos >= 3;
    case "DUPLES":
      return pares.category === "DUPLES";
    case "MEDIAS":
      return pares.category === "MEDIAS";
    case "TREINTA_Y_UNA":
      return points.hasJuego && points.sum === 31;
    case "TREINTA_PUNTO":
      return !points.hasJuego && points.sum === 30;
    case "CIEGO":
      return pares.category === "NONE" && !points.hasJuego;
  }
}

export function getValidSignalsForHand(
  hand: PlayerHand,
  config: RoomRulesConfig
): readonly SignalCode[] {
  return ALL_SIGNAL_CODES.filter((signal) =>
    isSignalValidForHand(hand, config, signal)
  );
}
