import type { PlayerHand } from "../types/cards.types.js";
import type { RoomRulesConfig } from "../types/config.types.js";
import {
  LA_REBONITA_CARD_IDS,
  getEffectiveRank,
  isLaRebonitaCards,
} from "./card-ranks.js";
import { evaluateHandPoints } from "./juego-punto.js";
import { evaluatePares } from "./pares.js";

export { LA_REBONITA_CARD_IDS, isLaRebonitaCards };

export type CastizoHandId =
  | "LA_REBONITA"
  | "LA_REAL_GITANA"
  | "BARCO"
  | "PERRERA"
  | "EL_BANCO_BILBAO"
  | "SOLOMILLO"
  | "BESUGO"
  | "CORDOBESES"
  | "DUPLES_GALLEGOS"
  | "DUPLES_CASTELLANOS"
  | "DUPLES_VASCOS"
  | "LA_LEY_DEL_MUS"
  | "JUEGO_JESUSIANO"
  | "LA_JUGADA_LADRONA"
  | "EL_PERETE"
  | "EQUIDISTANTE"
  | "LAS_DE_MADRID"
  | "DEL_SASTRE"
  | "ESCOPETA_PERRO_Y_GATO"
  | "ESCOPETA_Y_PERRO"
  | "BOTICARIAS"
  | "TORIBIO";

export interface CastizoHandBadge {
  readonly id: CastizoHandId;
  readonly label: string;
  readonly subtitle: string;
}

/**
 * Returns `true` iff the 4 face values of `hand` (in any suit) are `4, 5, 6, 7`.
 */
export function isPereteCards(hand: PlayerHand): boolean {
  let has4 = false;
  let has5 = false;
  let has6 = false;
  let has7 = false;

  for (const card of hand) {
    if (card.faceValue === 4) has4 = true;
    else if (card.faceValue === 5) has5 = true;
    else if (card.faceValue === 6) has6 = true;
    else if (card.faceValue === 7) has7 = true;
    else return false;
  }

  return has4 && has5 && has6 && has7;
}

/**
 * "Mus Negro": zero effective Kings (`12`), zero effective Pitos (`1`), no Pares, and no Juego.
 */
export function isMusNegroHand(
  hand: PlayerHand,
  config: RoomRulesConfig
): boolean {
  for (const card of hand) {
    const rank = getEffectiveRank(card, config.deckMode);
    if (rank === 12 || rank === 1) return false;
  }
  if (evaluatePares(hand, config.deckMode).category !== "NONE") return false;
  return !evaluateHandPoints(hand, config).hasJuego;
}

/**
 * Recognizes classic traditional Spanish Mus hand combinations,
 * strictly prioritizing plays that require more cards (4 -> 3 -> 2).
 */
export function detectCastizoHandBadge(
  hand: PlayerHand,
  config: RoomRulesConfig
): CastizoHandBadge | null {
  if (isLaRebonitaCards(hand)) {
    return { id: "LA_REBONITA", label: "Real verdadera", subtitle: "La Rebonita (31)" };
  }

  let cerdos = 0;
  let caballos = 0;
  let sotas = 0;
  let sietes = 0;
  let seises = 0;
  let cincos = 0;
  let cuatros = 0;
  let pitos = 0;

  for (const card of hand) {
    const rank = getEffectiveRank(card, config.deckMode);
    if (rank === 12) cerdos += 1;
    else if (rank === 11) caballos += 1;
    else if (rank === 10) sotas += 1;
    else if (rank === 7) sietes += 1;
    else if (rank === 6) seises += 1;
    else if (rank === 5) cincos += 1;
    else if (rank === 4) cuatros += 1;
    else if (rank === 1) pitos += 1;
  }

  // Jugadas de 4 cartas exactas
  if (sietes === 3 && (cerdos === 1 || caballos === 1 || sotas === 1)) {
    return { id: "LA_REAL_GITANA", label: "Real gitana", subtitle: "Tres sietes y una figura (31)" };
  }
  if (cerdos === 4) {
    return { id: "BARCO", label: "Piara", subtitle: "Cuatro cerdos" };
  }
  if (pitos === 4) {
    return { id: "PERRERA", label: "Perrera", subtitle: "Cuatro pitos" };
  }
  if (caballos === 4) {
    return { id: "EL_BANCO_BILBAO", label: "El Banco Bilbao", subtitle: "Cuatro caballos" };
  }
  if (cerdos === 3 && pitos === 1) {
    return { id: "SOLOMILLO", label: "Solomillo", subtitle: "Tres cerdos y un pito (31)" };
  }
  if (pitos === 3 && cerdos === 1) {
    return { id: "BESUGO", label: "Besugo", subtitle: "Tres pitos y un cerdo" };
  }
  if (sotas === 3 && pitos === 1) {
    return { id: "CORDOBESES", label: "Cordobeses", subtitle: "Tres sotas y un pito (31)" };
  }
  if (cerdos === 2 && pitos === 2) {
    return { id: "DUPLES_GALLEGOS", label: "Duples Gallegos", subtitle: "Dos cerdos y dos pitos" };
  }
  if (cerdos === 2 && caballos === 2) {
    return { id: "DUPLES_CASTELLANOS", label: "Duples Castellanos", subtitle: "Dos cerdos y dos caballos" };
  }
  if (cerdos === 2 && sotas === 2) {
    return { id: "DUPLES_VASCOS", label: "Duples Vascos", subtitle: "Dos cerdos y dos sotas" };
  }
  if (cerdos === 1 && caballos === 1 && sotas === 1 && pitos === 1) {
    return { id: "LA_LEY_DEL_MUS", label: "La Ley del Mus", subtitle: "Llegó la ley (31)" };
  }
  if (
    sotas === 1 &&
    caballos === 1 &&
    ((sietes === 1 && cuatros === 1) || (seises === 1 && cincos === 1))
  ) {
    return { id: "JUEGO_JESUSIANO", label: "Juego Jesusiano", subtitle: "31 con sota, caballo y 7-4 o 6-5" };
  }
  if (cerdos === 1 && caballos === 1 && pitos === 2) {
    return { id: "LA_JUGADA_LADRONA", label: "La jugada ladrona", subtitle: "Cerdo, caballo y dos pitos" };
  }
  if (isPereteCards(hand)) {
    return { id: "EL_PERETE", label: "El Perete", subtitle: "Cuatro, cinco, seis y siete" };
  }
  if (cerdos === 1 && caballos === 1 && cuatros === 1 && pitos === 1) {
    return { id: "EQUIDISTANTE", label: "Equidistante", subtitle: "Cerdo, caballo, cuatro y pito" };
  }
  if (evaluateHandPoints(hand, config).sum === 37) {
    return { id: "LAS_DE_MADRID", label: "Las de Madrid", subtitle: "Juego de 37" };
  }

  // Jugadas de 3 cartas
  if (caballos === 3) {
    return { id: "EL_BANCO_BILBAO", label: "El Banco Bilbao", subtitle: "Tres caballos" };
  }
  if (cuatros === 3) {
    return { id: "DEL_SASTRE", label: "Del sastre", subtitle: "Tres cuatros" };
  }
  if (cerdos === 1 && caballos === 1 && sotas === 1) {
    return { id: "ESCOPETA_PERRO_Y_GATO", label: "Escopeta, perro y gato", subtitle: "Cerdo, caballo y sota" };
  }

  // Jugadas de 2 cartas
  if (cerdos === 1 && caballos === 1) {
    return { id: "ESCOPETA_Y_PERRO", label: "Escopeta y perro", subtitle: "Cerdo y caballo" };
  }
  if (sotas === 2) {
    return { id: "BOTICARIAS", label: "Boticarias", subtitle: "Dos sotas" };
  }
  if (pitos === 2) {
    return { id: "TORIBIO", label: "Toribio", subtitle: "Dos pitos" };
  }

  return null;
}

export function detectCastizoHandLabel(
  hand: PlayerHand,
  config: RoomRulesConfig
): string | null {
  return detectCastizoHandBadge(hand, config)?.label ?? null;
}
