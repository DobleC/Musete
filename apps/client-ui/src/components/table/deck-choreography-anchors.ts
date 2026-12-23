import type { SeatIndex } from "@musete/mus-engine";
import type { TablePresentationState } from "../../presentation/useTablePresentation.js";
import { getRelativeTableSeats } from "./table-helpers.js";

export type ChoreographyDensity = "portrait" | "landscape" | "desktop";
export type RelativeSlot = "bottom" | "right" | "top" | "left";

export interface AnchorPoint {
  readonly left: string;
  readonly top: string;
}

export function resolveSeatSlot(
  viewerSeat: SeatIndex,
  targetSeat: SeatIndex
): RelativeSlot {
  const rel = getRelativeTableSeats(viewerSeat);
  if (targetSeat === rel.bottom) return "bottom";
  if (targetSeat === rel.right) return "right";
  if (targetSeat === rel.top) return "top";
  return "left";
}

/**
 * Centro del abanico de cada asiento para el aterrizaje de naipes repartidos
 * (`flying-deal-card`) y origen de descartes arrojados (`flying-discard-card-*`).
 */
export function getCardFlightTargetAnchor(
  slot: RelativeSlot,
  density: ChoreographyDensity
): AnchorPoint {
  switch (slot) {
    case "bottom":
      return density === "landscape"
        ? { left: "20%", top: "82%" }
        : { left: "50%", top: "82%" };
    case "right":
      return density === "portrait"
        ? { left: "86%", top: "42%" }
        : { left: "86%", top: "46%" };
    case "top":
      return density === "portrait"
        ? { left: "50%", top: "13%" }
        : { left: "50%", top: "11%" };
    case "left":
      return density === "portrait"
        ? { left: "14%", top: "42%" }
        : { left: "14%", top: "46%" };
  }
}

export const getSeatAnchor = getCardFlightTargetAnchor;

/**
 * Bolsillo interior del paño físicamente a la IZQUIERDA de `slot` (mirando al centro),
 * garantizado libre de colisión con abanicos, avatares, monedas y tapete central.
 */
export function getDeckLeftOfSeatAnchor(
  slot: RelativeSlot,
  density: ChoreographyDensity
): AnchorPoint {
  if (density === "portrait") {
    switch (slot) {
      case "bottom":
        return { left: "13.5%", top: "61%" };
      case "right":
        return { left: "86.5%", top: "61%" };
      case "top":
        return { left: "86.5%", top: "21%" };
      case "left":
        return { left: "13.5%", top: "21%" };
    }
  }

  if (density === "landscape") {
    switch (slot) {
      case "bottom":
        return { left: "21.5%", top: "46%" };
      case "right":
        return { left: "78.5%", top: "46%" };
      case "top":
        return { left: "78.5%", top: "21.5%" };
      case "left":
        return { left: "21.5%", top: "21.5%" };
    }
  }

  switch (slot) {
    case "bottom":
      return { left: "11.5%", top: "77%" };
    case "right":
      return { left: "88.5%", top: "77%" };
    case "top":
      return { left: "77%", top: "20%" };
    case "left":
      return { left: "23%", top: "20%" };
  }
}

/**
 * Bolsillo interior del paño frente al repartidor o cortador (`SHUFFLING`,
 * `CUTTING`, `DEALING`), libre de colisión en los 3 layouts.
 */
export function getDeckDealerOrCutterAnchor(
  slot: RelativeSlot,
  density: ChoreographyDensity
): AnchorPoint {
  if (density === "portrait") {
    switch (slot) {
      case "bottom":
        return { left: "85%", top: "61%" };
      case "right":
        return { left: "86.5%", top: "21%" };
      case "top":
        return { left: "15%", top: "21%" };
      case "left":
        return { left: "13.5%", top: "60.5%" };
    }
  }

  if (density === "landscape") {
    switch (slot) {
      case "bottom":
        return { left: "78.5%", top: "44%" };
      case "right":
        return { left: "78.5%", top: "22.5%" };
      case "top":
        return { left: "21.5%", top: "22.5%" };
      case "left":
        return { left: "21.5%", top: "44%" };
    }
  }

  switch (slot) {
    case "bottom":
      return { left: "88.5%", top: "76%" };
    case "right":
      return { left: "77%", top: "21%" };
    case "top":
      return { left: "23%", top: "21%" };
    case "left":
      return { left: "11.5%", top: "76%" };
  }
}

export function getDeckFeltAnchor(
  slot: RelativeSlot,
  stage: TablePresentationState["deckStage"],
  density: ChoreographyDensity
): AnchorPoint {
  if (stage === "SHUFFLING" || stage === "CUTTING" || stage === "DEALING") {
    return getDeckDealerOrCutterAnchor(slot, density);
  }
  return getDeckLeftOfSeatAnchor(slot, density);
}
