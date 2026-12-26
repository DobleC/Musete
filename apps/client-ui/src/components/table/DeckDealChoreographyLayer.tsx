import { AnimatePresence, motion } from "motion/react";
import type { SeatIndex } from "@musete/mus-engine";
import { resolveCardAssetUrl } from "../../presentation/card-asset-preloader.js";
import type { TablePresentationState } from "../../presentation/useTablePresentation.js";
import type { AnimationSpeed } from "../../store/use-ui-preferences-store.js";
import {
  getCardFlightTargetAnchor,
  getDeckDealerOrCutterAnchor,
  getDeckLeftOfSeatAnchor,
  resolveSeatSlot,
  type AnchorPoint,
  type ChoreographyDensity,
} from "./deck-choreography-anchors.js";
import { PhysicalDeckStack } from "./PhysicalDeckStack.js";

export type { ChoreographyDensity } from "./deck-choreography-anchors.js";

export interface DeckDealChoreographyLayerProps {
  readonly viewerSeat: SeatIndex;
  readonly drawPileCount: number;
  readonly presentation: TablePresentationState;
  readonly animationSpeed: AnimationSpeed;
  readonly density: ChoreographyDensity;
}

export function DeckDealChoreographyLayer({
  viewerSeat,
  drawPileCount,
  presentation,
  animationSpeed,
  density,
}: DeckDealChoreographyLayerProps) {
  const {
    deckStage,
    dealerSeat,
    cutterSeat,
    deckLeftOfSeat,
    flyingDealCard,
    flyingDiscards,
  } = presentation;

  const flightTargetFor = (seat: SeatIndex): AnchorPoint =>
    getCardFlightTargetAnchor(resolveSeatSlot(viewerSeat, seat), density);

  const actionPocketFor = (seat: SeatIndex): AnchorPoint =>
    getDeckDealerOrCutterAnchor(resolveSeatSlot(viewerSeat, seat), density);

  const dealerAnchor = actionPocketFor(dealerSeat);
  const cutterAnchor = actionPocketFor(cutterSeat);
  const restingAnchor = getDeckLeftOfSeatAnchor(
    resolveSeatSlot(viewerSeat, deckLeftOfSeat),
    density
  );

  const deckTarget: AnchorPoint =
    deckStage === "SHUFFLING" ||
    deckStage === "CUT_RETURNING" ||
    deckStage === "DEALING"
      ? dealerAnchor
      : deckStage === "CUTTING"
        ? cutterAnchor
        : restingAnchor;

  const isOff = animationSpeed === "OFF";
  const flyingSizeClass = density === "desktop" ? "w-10" : "w-7";

  return (
    <div
      data-testid="deck-choreography-layer"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <PhysicalDeckStack
        key={density}
        deckStage={deckStage}
        deckLeftOfSeat={deckLeftOfSeat}
        drawPileCount={drawPileCount}
        targetAnchor={deckTarget}
        animationSpeed={animationSpeed}
        density={density}
      />

      <AnimatePresence>
        {flyingDealCard && !isOff && (
          <motion.div
            key={flyingDealCard.id}
            initial={{
              x: actionPocketFor(flyingDealCard.fromSeat).left,
              y: actionPocketFor(flyingDealCard.fromSeat).top,
              opacity: 0.95,
            }}
            animate={{
              x: flightTargetFor(flyingDealCard.toSeat).left,
              y: flightTargetFor(flyingDealCard.toSeat).top,
              opacity: 1,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: flyingDealCard.durationMs / 1000,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            <motion.div
              data-testid="flying-deal-card"
              initial={{ scale: 0.86, rotate: -10 }}
              animate={{ scale: 1, rotate: 3 }}
              transition={{
                duration: flyingDealCard.durationMs / 1000,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 aspect-[207/318] ${flyingSizeClass} overflow-hidden rounded-[4px] bg-wood-800 shadow-[var(--shadow-card)]`}
            >
              <img
                src={resolveCardAssetUrl("reverso")}
                alt=""
                aria-hidden="true"
                className="block h-full w-full object-contain"
              />
            </motion.div>
          </motion.div>
        )}

        {!isOff &&
          flyingDiscards.flatMap((batch) => {
            const origin = flightTargetFor(batch.fromSeat);
            return Array.from({ length: batch.count }, (_, idx) => (
              <motion.div
                key={`${batch.id}-${idx}`}
                initial={{
                  x: origin.left,
                  y: origin.top,
                  opacity: 0.96,
                }}
                animate={{
                  x: "50%",
                  y: "48%",
                  opacity: 0.25,
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: batch.durationMs / 1000,
                  delay: idx * 0.025,
                  ease: [0.25, 1, 0.5, 1],
                }}
                className="pointer-events-none absolute inset-0 will-change-transform"
              >
                <motion.div
                  data-testid={`flying-discard-card-${batch.fromSeat}-${idx}`}
                  initial={{
                    scale: 0.92,
                    rotate: (idx - (batch.count - 1) / 2) * 7,
                  }}
                  animate={{
                    scale: 0.78,
                    rotate: (idx - 1) * 11,
                  }}
                  transition={{
                    duration: batch.durationMs / 1000,
                    delay: idx * 0.025,
                    ease: [0.25, 1, 0.5, 1],
                  }}
                  className={`absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 aspect-[207/318] ${flyingSizeClass} overflow-hidden rounded-[4px] bg-wood-800 shadow-[var(--shadow-card)]`}
                >
                  <img
                    src={resolveCardAssetUrl("reverso")}
                    alt=""
                    aria-hidden="true"
                    className="block h-full w-full object-contain"
                  />
                </motion.div>
              </motion.div>
            ));
          })}
      </AnimatePresence>
    </div>
  );
}
