/**
 * '8_REYES': 3s act as Kings (12) and 2s act as Aces/Pitos (1).
 * '4_REYES': Natural face values (3 is 3, 2 is 2).
 */
export type DeckMode = "8_REYES" | "4_REYES";

export type TargetScore = 40 | 30;
export type GamesPerVaca = 3 | 5;

/**
 * 'PRESENCIAL_FISICO': Players sit face-to-face; no in-app signal buttons shown.
 * 'DIGITAL_TACTIL': Optional tactile partner signals enabled in room or with Bots.
 */
export type SignalsMode = "PRESENCIAL_FISICO" | "DIGITAL_TACTIL";

export interface RoomRulesConfig {
  readonly deckMode: DeckMode;
  readonly targetScore: TargetScore;
  readonly gamesPerVaca: GamesPerVaca;
  /**
   * "La Rebonita / La Real Verdadera": exact `bastos_7` + `espadas_7` + `copas_7` + `oros_10`
   * beats any other 31 in Juego regardless of Mano precedence.
   */
  readonly enableLaReal: boolean;
  readonly enableMusCorridoFirstHand: boolean;
  /**
   * "El Perete": if a player holding `4, 5, 6, 7` speaks `MUS`, it immediately
   * forces a discard round (`DISCARD`) where other players may discard `0..4` cards.
   */
  readonly enablePerete: boolean;
  readonly signalsMode: SignalsMode;
}

/**
 * Default Musete room rules:
 * 8 Kings/Cerdos (12 & 3), 8 Pitos (1 & 2), 40 tantos/amarracos,
 * mandatory Mus Corrido without signals on first hand of vaca,
 * La Rebonita and El Perete enabled by default, physical signals.
 */
export const DEFAULT_ROOM_RULES: RoomRulesConfig = {
  deckMode: "8_REYES",
  targetScore: 40,
  gamesPerVaca: 3,
  enableLaReal: true,
  enableMusCorridoFirstHand: true,
  enablePerete: true,
  signalsMode: "PRESENCIAL_FISICO",
};
