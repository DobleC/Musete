import { motion } from "motion/react";
import { scaleDurationMs } from "../../presentation/presentation-timing.js";
import { useUiPreferencesStore } from "../../store/use-ui-preferences-store.js";
import type { SpeechDescriptor, VoiceBubbleTone } from "./table-helpers.js";

export type VoiceBubblePlacement =
  | "above"
  | "below"
  | "below-right"
  | "rim-bottom";

export interface SeatVoiceBubbleProps {
  readonly seat: number;
  readonly speech: SpeechDescriptor | null | undefined;
  readonly placement?: VoiceBubblePlacement;
  readonly compact?: boolean;
}

const TONE_CLASSES: Record<VoiceBubbleTone, string> = {
  ivory:
    "border border-ink-700/35 bg-ivory-100 font-bold text-ink-950 shadow-[var(--shadow-card)]",
  brass:
    "border border-ink-950/35 bg-brass-500 font-extrabold text-ink-950 shadow-[var(--shadow-card)]",
  terracotta:
    "border border-terracotta-400/75 bg-terracotta-600 font-extrabold text-ivory-100 shadow-[var(--shadow-card)]",
  ceremonial:
    "border-2 border-brass-400 bg-terracotta-600 font-[var(--font-display)] font-extrabold tracking-[0.01em] text-ivory-100 ring-1 ring-wood-950 shadow-[var(--shadow-card-lifted)]",
};

/**
 * Bocadillo de voz posicionado en absolute (pointer-events-none) para los 4 asientos
 * con 4 jerarquías materiales artesanales y cero impacto en el alto 100dvh.
 */
export function SeatVoiceBubble({
  seat,
  speech,
  placement = "above",
  compact = false,
}: SeatVoiceBubbleProps) {
  const animationSpeed = useUiPreferencesStore((s) => s.animationSpeed);
  if (!speech) return null;

  const isOff = animationSpeed === "OFF";
  const posClass =
    placement === "above"
      ? "-top-6 left-1/2 -translate-x-1/2"
      : placement === "below-right"
        ? "-bottom-3 right-2"
        : placement === "rim-bottom"
          ? "-bottom-3 left-1/2 -translate-x-1/2"
          : "-bottom-5 left-1/2 -translate-x-1/2";

  const sizeClass = compact
    ? "px-1.5 py-0.5 text-[10px] leading-tight"
    : "px-2.5 py-0.5 text-xs leading-tight";

  const yOffset = placement === "above" ? 5 : -5;

  return (
    <motion.div
      key={speech.key}
      data-testid={`seat-speech-${seat}`}
      data-voice-tone={speech.tone}
      initial={isOff ? false : { opacity: 0, scale: 0.85, y: yOffset }}
      animate={
        isOff
          ? { opacity: 1, scale: 1, y: 0 }
          : {
              opacity: 1,
              scale:
                speech.tone === "ceremonial" || speech.tone === "brass"
                  ? [0.85, 1.05, 1]
                  : 1,
              y: 0,
            }
      }
      transition={
        isOff
          ? { duration: 0 }
          : {
              duration: scaleDurationMs(210, animationSpeed) / 1000,
              ease: [0.16, 1, 0.3, 1],
            }
      }
      className={`pointer-events-none absolute z-30 whitespace-nowrap rounded-[var(--radius-tight)] tabular-nums ${posClass} ${sizeClass} ${TONE_CLASSES[speech.tone]}`}
    >
      {speech.text}
    </motion.div>
  );
}
