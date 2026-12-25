import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  isCardAssetDecoded,
  resolveCardAssetUrl,
} from "../../presentation/card-asset-preloader.js";
import { useUiPreferencesStore } from "../../store/use-ui-preferences-store.js";

export type SpanishCardSize =
  | "2xs"
  | "xs"
  | "sm"
  | "showdown"
  | "md"
  | "hand-landscape"
  | "hand-mobile"
  | "lg";

export interface SpanishCardProps {
  readonly cardId: string | "reverso";
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly concealed?: boolean;
  readonly faceDown?: boolean;
  readonly flipDelaySec?: number;
  readonly onSelect?: () => void;
  readonly layoutId?: string;
  readonly size?: SpanishCardSize;
  readonly rotationDeg?: number;
  readonly testId?: string;
}

const SIZE_CLASSES: Record<SpanishCardSize, string> = {
  "2xs": "w-[22px] rounded-[3px]",
  xs: "w-11 sm:w-[54px] lg:w-[60px] rounded-[6px]",
  sm: "w-16 rounded-[6px]",
  showdown: "w-16 sm:w-20 lg:w-24 rounded-[var(--radius-control)]",
  md: "w-20 sm:w-24 rounded-[var(--radius-control)]",
  "hand-landscape": "w-[68px] rounded-[6px]",
  "hand-mobile":
    "w-[clamp(72px,min(22.5vw,11.8dvh),98px)] rounded-[var(--radius-control)]",
  lg: "w-[clamp(116px,min(11.4vw,18.2dvh),146px)] rounded-[var(--radius-control)]",
};

export function SpanishCard({
  cardId,
  selected = false,
  disabled = false,
  concealed = false,
  faceDown = false,
  flipDelaySec = 0,
  onSelect,
  layoutId,
  size = "md",
  rotationDeg = 0,
  testId,
}: SpanishCardProps) {
  const animationSpeed = useUiPreferencesStore((s) => s.animationSpeed);
  const displayedCardId = faceDown ? "reverso" : cardId;
  const [imgLoaded, setImgLoaded] = useState<boolean>(() =>
    isCardAssetDecoded(displayedCardId)
  );
  const [wasFaceDown, setWasFaceDown] = useState<boolean>(faceDown);

  useEffect(() => {
    setImgLoaded(isCardAssetDecoded(displayedCardId));
  }, [displayedCardId]);

  useEffect(() => {
    if (faceDown) {
      setWasFaceDown(true);
    }
  }, [faceDown]);

  const sizeClass = SIZE_CLASSES[size];
  const resolvedTestId = testId ?? `spanish-card-${cardId}`;
  const altText =
    displayedCardId === "reverso" ? "Carta oculta" : `Naipe ${displayedCardId}`;
  const cardImageUrl = resolveCardAssetUrl(displayedCardId);
  const faceReady =
    displayedCardId !== "reverso" &&
    (imgLoaded || isCardAssetDecoded(displayedCardId));
  const innerSurfaceClass = faceReady ? "bg-ivory-100" : "bg-wood-800";
  const isOff = animationSpeed === "OFF";
  const flipSec = animationSpeed === "FAST" ? 0.17 : 0.34;

  if (!onSelect) {
    const animateFlipOnMount = !isOff && !faceDown && flipDelaySec > 0;
    return (
      <div
        data-testid={resolvedTestId}
        data-card-facedown={faceDown ? "true" : "false"}
        aria-hidden={concealed ? "true" : undefined}
        style={rotationDeg !== 0 ? { transform: `rotate(${rotationDeg}deg)` } : undefined}
        className={`relative aspect-[207/318] ${sizeClass} select-none bg-wood-800 ${
          concealed
            ? "pointer-events-none opacity-0 shadow-none"
            : "shadow-[var(--shadow-card)]"
        }`}
      >
        <motion.span
          key={faceDown ? "back" : "face"}
          initial={animateFlipOnMount ? { scaleX: 0.08, y: -3 } : false}
          animate={{ scaleX: 1, y: 0 }}
          transition={
            animateFlipOnMount
              ? {
                  duration: flipSec,
                  delay: flipDelaySec,
                  ease: [0.16, 1, 0.3, 1],
                }
              : { duration: 0 }
          }
          className={`block h-full w-full origin-center rounded-[inherit] ${innerSurfaceClass}`}
        >
          <img
            src={cardImageUrl}
            alt={altText}
            draggable={false}
            onLoad={() => setImgLoaded(true)}
            className="pointer-events-none block h-full w-full rounded-[inherit] object-contain"
          />
        </motion.span>
      </div>
    );
  }

  const liftOffset = size === "hand-landscape" ? -9 : -13;
  const isInteractive = !disabled && !concealed && !faceDown;

  return (
    <motion.button
      type="button"
      data-testid={resolvedTestId}
      data-card-facedown={faceDown ? "true" : "false"}
      aria-pressed={selected}
      aria-hidden={concealed ? "true" : undefined}
      tabIndex={concealed ? -1 : undefined}
      {...(layoutId ? { layoutId } : {})}
      disabled={disabled || concealed || faceDown}
      onClick={isInteractive ? onSelect : undefined}
      initial={
        isOff
          ? false
          : {
              opacity: concealed ? 0 : 0.25,
              scale: concealed ? 0.9 : 0.94,
              y: concealed ? -12 : -8,
              rotate: rotationDeg,
            }
      }
      animate={{
        opacity: concealed ? 0 : 1,
        scale: concealed ? 0.9 : 1,
        y: concealed ? -8 : selected && !faceDown ? liftOffset : 0,
        rotate: rotationDeg,
      }}
      whileHover={isInteractive && !isOff ? { y: selected ? liftOffset - 3 : -4 } : {}}
      whileTap={isInteractive && !isOff ? { scale: 0.97 } : {}}
      transition={
        isOff
          ? { duration: 0 }
          : {
              type: "spring",
              stiffness: animationSpeed === "FAST" ? 560 : 400,
              damping: 30,
            }
      }
      className={`relative aspect-[207/318] ${sizeClass} select-none bg-wood-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-400 ${
        concealed
          ? "pointer-events-none opacity-0 shadow-none"
          : isInteractive
            ? "cursor-pointer"
            : "cursor-default"
      } ${
        !concealed && selected && !faceDown
          ? "z-10 ring-2 ring-brass-400 shadow-[var(--shadow-card-lifted)]"
          : !concealed
            ? "shadow-[var(--shadow-card)]"
            : ""
      }`}
    >
      <motion.span
        key={faceDown ? "back" : "face"}
        initial={
          isOff || faceDown || !wasFaceDown
            ? false
            : { scaleX: 0.08, y: -4 }
        }
        animate={{ scaleX: 1, y: 0 }}
        transition={
          isOff || faceDown || !wasFaceDown
            ? { duration: 0 }
            : {
                duration: flipSec,
                delay: flipDelaySec,
                ease: [0.16, 1, 0.3, 1],
              }
        }
        className={`block h-full w-full origin-center rounded-[inherit] ${innerSurfaceClass}`}
      >
        <img
          src={cardImageUrl}
          alt={altText}
          draggable={false}
          onLoad={() => setImgLoaded(true)}
          className="pointer-events-none block h-full w-full rounded-[inherit] object-contain"
        />
      </motion.span>
    </motion.button>
  );
}
