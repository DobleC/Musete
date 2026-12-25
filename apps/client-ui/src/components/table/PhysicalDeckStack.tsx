import { motion } from "motion/react";
import type { SeatIndex } from "@musete/mus-engine";
import { resolveCardAssetUrl } from "../../presentation/card-asset-preloader.js";
import {
  CORRIDO_DECK_SLIDE_MS,
  CUT_AT_CUTTER_MS,
  CUT_MS,
  SHUFFLE_MS,
  scaleDurationMs,
} from "../../presentation/presentation-timing.js";
import type { TablePresentationState } from "../../presentation/useTablePresentation.js";
import type { AnimationSpeed } from "../../store/use-ui-preferences-store.js";
import type { AnchorPoint, ChoreographyDensity } from "./deck-choreography-anchors.js";

export interface PhysicalDeckStackProps {
  readonly deckStage: TablePresentationState["deckStage"];
  readonly deckLeftOfSeat: SeatIndex;
  readonly drawPileCount: number;
  readonly targetAnchor: AnchorPoint;
  readonly animationSpeed: AnimationSpeed;
  readonly density: ChoreographyDensity;
}

const DeckBackImg = () => (
  <img src={resolveCardAssetUrl("reverso")} alt="" aria-hidden="true" className="block h-full w-full object-contain" />
);

/**
 * Mazo físico persistente sobre el paño con barajado multi-pasada (SHUFFLING)
 * y corte en 4 fases sincronizadas (viaje al cortador, partición, montado y regreso).
 */
export function PhysicalDeckStack({
  deckStage,
  deckLeftOfSeat,
  drawPileCount,
  targetAnchor,
  animationSpeed,
  density,
}: PhysicalDeckStackProps) {
  const isOff = animationSpeed === "OFF";
  const shuffleSec = scaleDurationMs(SHUFFLE_MS, animationSpeed) / 1000;
  const totalCutMs = scaleDurationMs(CUT_MS, animationSpeed);
  const cutAtCutterMs = Math.min(totalCutMs, scaleDurationMs(CUT_AT_CUTTER_MS, animationSpeed));
  const cutReturnMs = Math.max(0, totalCutMs - cutAtCutterMs);
  const cutAtCutterSec = Math.max(0.12, cutAtCutterMs / 1000);
  const cutReturnSec = Math.max(0.08, cutReturnMs / 1000);

  const deckMoveSec = isOff
    ? 0
    : deckStage === "PASSING_CORRIDO"
      ? scaleDurationMs(CORRIDO_DECK_SLIDE_MS, animationSpeed) / 1000
      : deckStage === "CUTTING"
        ? Math.max(0.1, cutAtCutterSec * 0.32)
        : deckStage === "CUT_RETURNING"
          ? cutReturnSec
          : scaleDurationMs(260, animationSpeed) / 1000;

  const cardSizeClass = density === "desktop" ? "w-9" : "w-7";

  return (
    <motion.div
      data-testid="table-physical-deck"
      data-deck-stage={deckStage}
      data-deck-left-of-seat={String(deckLeftOfSeat)}
      initial={false}
      animate={{ left: targetAnchor.left, top: targetAnchor.top }}
      transition={isOff ? { duration: 0 } : { duration: deckMoveSec, ease: [0.16, 1, 0.3, 1] }}
      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5"
    >
      <div className={`relative aspect-[207/318] ${cardSizeClass}`}>
        {deckStage === "CUTTING" && !isOff ? (
          <>
            <motion.div
              data-testid="deck-cut-half-left"
              initial={{ x: 0, y: 0, rotate: 0 }}
              animate={{ x: [0, 0, -11, 2, 0], y: [0, 0, -3, 2, 0], rotate: [0, 0, -5, 0, 0] }}
              transition={{ duration: cutAtCutterSec, times: [0, 0.32, 0.62, 0.88, 1], ease: "easeInOut" }}
              className="absolute inset-0 overflow-hidden rounded-[3px] border border-wood-700 bg-wood-800 shadow-[var(--shadow-card)]"
            >
              <DeckBackImg />
            </motion.div>
            <motion.div
              data-testid="deck-cut-half-right"
              initial={{ x: 0, y: 0, rotate: 0 }}
              animate={{ x: [0, 0, 11, -1, 0], y: [0, 0, 2, -2.5, 0], rotate: [0, 0, 5, -1, 0] }}
              transition={{ duration: cutAtCutterSec, times: [0, 0.32, 0.62, 0.88, 1], ease: "easeInOut" }}
              className="absolute inset-0 overflow-hidden rounded-[3px] border border-brass-400/55 bg-wood-800 shadow-[var(--shadow-card)]"
            >
              <DeckBackImg />
            </motion.div>
          </>
        ) : (
          <>
            <div
              style={{ transform: "translate(2.5px, 2.5px)" }}
              className="absolute inset-0 rounded-[3px] border border-wood-700 bg-wood-900 shadow-[var(--shadow-card)]"
            />
            <motion.div
              animate={
                deckStage === "SHUFFLING" && !isOff
                  ? {
                      x: [0, -8, 2, -7, 2, -6, 2, -4, 1.5],
                      y: [1.5, -1, 1.5, -1, 1.5, -0.5, 1.5, 0.5, 1.5],
                      rotate: [0, -5.5, 1.5, -5, 1.2, -4, 1, -2, 0],
                    }
                  : { x: 1.5, y: 1.5, rotate: 0 }
              }
              transition={isOff ? { duration: 0 } : { duration: shuffleSec, ease: "easeInOut" }}
              className="absolute inset-0 overflow-hidden rounded-[3px] border border-wood-700 bg-wood-800"
            >
              <DeckBackImg />
            </motion.div>
            <motion.div
              animate={
                deckStage === "SHUFFLING" && !isOff
                  ? {
                      x: [0, 8, -2, 7, -2, 6, -2, 4, 0],
                      y: [0, 1, -0.5, 1, -0.5, 0.8, -0.5, 0, 0],
                      rotate: [0, 5.5, -1.5, 5, -1.2, 4, -1, 2, 0],
                    }
                  : { x: 0, y: 0, rotate: 0 }
              }
              transition={isOff ? { duration: 0 } : { duration: shuffleSec, ease: "easeInOut" }}
              className="absolute inset-0 overflow-hidden rounded-[3px] border border-brass-400/45 bg-wood-800 shadow-[var(--shadow-card)]"
            >
              <DeckBackImg />
            </motion.div>
          </>
        )}
      </div>

      <span
        className={`whitespace-nowrap rounded-[var(--radius-tight)] border border-wood-700/90 bg-wood-900/95 px-1.5 py-px font-bold leading-tight text-ivory-100 shadow-[var(--shadow-card)] tabular-nums ${
          density === "desktop" ? "text-[10.5px]" : "text-[9px]"
        }`}
      >
        Mazo {drawPileCount}
      </span>
    </motion.div>
  );
}
