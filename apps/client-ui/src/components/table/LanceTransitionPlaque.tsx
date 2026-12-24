import { motion } from "motion/react";
import type {
  CompletedLanceRecord,
  LanceBettingState,
  LanceId,
  MatchPhase,
} from "@musete/mus-engine";
import { scaleDurationMs } from "../../presentation/presentation-timing.js";
import type {
  CenterTransitionNotice,
  CenterTransitionTone,
} from "../../presentation/useTablePresentation.js";
import type { AnimationSpeed } from "../../store/use-ui-preferences-store.js";
import { formatLanceName } from "./table-helpers.js";

const NOTICE_TONE_CLASSES: Record<CenterTransitionTone, string> = {
  ivory: "border-ink-700/35 bg-ivory-100 text-ink-950",
  brass: "border-brass-400/80 bg-wood-900 text-ivory-100",
  terracotta: "border-terracotta-400/85 bg-wood-900 text-ivory-100",
};

function renderUnbreakableParens(text: string) {
  return text.split(/(\([^)]+\))/g).map((part, i) =>
    part.startsWith("(") && part.endsWith(")") ? (
      <span key={i} className="inline-block whitespace-nowrap">{part}</span>
    ) : (
      part
    )
  );
}

export interface LanceTransitionPlaqueProps {
  readonly notice: CenterTransitionNotice | null;
  readonly animationSpeed: AnimationSpeed;
  readonly landscapeRow?: boolean | undefined;
}

export function LanceTransitionPlaque({
  notice,
  animationSpeed,
  landscapeRow = false,
}: LanceTransitionPlaqueProps) {
  if (!notice) return null;
  const isOff = animationSpeed === "OFF";
  const enterSec = scaleDurationMs(220, animationSpeed) / 1000;
  const flashSec = scaleDurationMs(920, animationSpeed) / 1000;

  if (notice.heraldLance) {
    return (
      <motion.div
        key={notice.key}
        data-testid="center-transition-notice"
        data-lance-herald={notice.heraldLance}
        role="status"
        aria-live="polite"
        initial={isOff ? false : { opacity: 0, scale: 0.97 }}
        animate={isOff ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1 }}
        transition={isOff ? { duration: 0 } : { duration: enterSec, ease: [0.16, 1, 0.3, 1] }}
        className="inline-flex items-center justify-center"
      >
        <motion.div
          data-testid="lance-transition-plaque"
          data-lance-herald={notice.heraldLance}
          animate={
            isOff
              ? {}
              : {
                  borderColor: [
                    "rgba(227, 176, 84, 0.75)",
                    "rgba(246, 240, 226, 1)",
                    "rgba(246, 240, 226, 0.95)",
                    "rgba(227, 176, 84, 0.75)",
                  ],
                  backgroundColor: [
                    "rgba(33, 25, 20, 0.95)",
                    "rgba(246, 240, 226, 0.18)",
                    "rgba(33, 25, 20, 0.95)",
                  ],
                }
          }
          transition={
            isOff
              ? { duration: 0 }
              : { duration: flashSec, times: [0, 0.28, 0.55, 1], ease: "easeInOut" }
          }
          className={`relative overflow-hidden rounded-[var(--radius-inset)] border border-brass-400/75 bg-wood-900/95 text-brass-300 shadow-[var(--shadow-card)] ${
            landscapeRow ? "px-2.5 py-0.5" : "px-3 py-1"
          }`}
        >
          <div className="relative flex items-center justify-center gap-1.5">
            <span aria-hidden="true" className="h-px w-2.5 bg-brass-400/70" />
            <motion.span
              animate={isOff ? {} : { color: ["#ECC478", "#FFFFFF", "#F6F0E2", "#ECC478"] }}
              transition={
                isOff
                  ? { duration: 0 }
                  : { duration: flashSec, times: [0, 0.25, 0.55, 1], ease: "easeInOut" }
              }
              className={`font-[var(--font-display)] font-bold leading-tight tracking-[-0.01em] text-brass-300 ${
                landscapeRow ? "text-xs" : "text-sm lg:text-base"
              }`}
            >
              {renderUnbreakableParens(notice.title)}
            </motion.span>
            <span aria-hidden="true" className="h-px w-2.5 bg-brass-400/70" />
          </div>
          {notice.subtitle ? (
            <div className="relative mt-0.5 text-[10px] font-semibold leading-snug text-ivory-200 lg:text-xs">
              {renderUnbreakableParens(notice.subtitle)}
            </div>
          ) : null}
        </motion.div>
      </motion.div>
    );
  }

  const titleColor =
    notice.tone === "terracotta"
      ? "text-terracotta-400"
      : notice.tone === "brass"
        ? "text-brass-300"
        : "text-ink-950";
  const subColor = notice.tone === "ivory" ? "text-ink-700" : "text-ivory-200";

  return (
    <motion.div
      key={notice.key}
      data-testid="center-transition-notice"
      role="status"
      aria-live="polite"
      initial={isOff ? false : { opacity: 0, y: 4, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={isOff ? { duration: 0 } : { duration: enterSec, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full max-w-xs rounded-[var(--radius-inset)] border px-2.5 py-1.5 shadow-[var(--shadow-card)] ${NOTICE_TONE_CLASSES[notice.tone]}`}
    >
      <motion.div
        animate={
          isOff || notice.tone !== "brass"
            ? {}
            : { color: ["#ECC478", "#FFFFFF", "#F6F0E2", "#ECC478"] }
        }
        transition={
          isOff || notice.tone !== "brass"
            ? { duration: 0 }
            : { duration: flashSec, times: [0, 0.25, 0.55, 1], ease: "easeInOut" }
        }
        className={`font-[var(--font-display)] text-xs font-extrabold leading-tight lg:text-sm ${titleColor}`}
      >
        {renderUnbreakableParens(notice.title)}
      </motion.div>
      {notice.subtitle ? (
        <div className={`mt-0.5 text-[10px] font-semibold leading-snug lg:text-xs ${subColor}`}>
          {renderUnbreakableParens(notice.subtitle)}
        </div>
      ) : null}
    </motion.div>
  );
}

export interface LanceProgressStripProps {
  readonly phase?: MatchPhase | undefined;
  readonly currentBetting: LanceBettingState | null;
  readonly completedLances: Partial<Readonly<Record<LanceId, CompletedLanceRecord>>>;
  readonly heraldLance?: LanceId | undefined;
  readonly animationSpeed: AnimationSpeed;
  readonly compact?: boolean | undefined;
}

export function LanceProgressStrip({
  phase,
  currentBetting,
  completedLances,
  heraldLance,
  animationSpeed,
  compact = false,
}: LanceProgressStripProps) {
  const puntoRelevant =
    phase === "LANCE_PUNTO" ||
    completedLances.PUNTO !== undefined ||
    currentBetting?.lance === "PUNTO" ||
    heraldLance === "PUNTO";

  const gridLances: readonly LanceId[] = [
    "GRANDE",
    "CHICA",
    "PARES",
    puntoRelevant ? "PUNTO" : "JUEGO",
  ];

  const activeLance: LanceId | null =
    heraldLance ??
    currentBetting?.lance ??
    (phase === "LANCE_GRANDE"
      ? "GRANDE"
      : phase === "LANCE_CHICA"
        ? "CHICA"
        : phase === "LANCE_PARES"
          ? "PARES"
          : phase === "LANCE_JUEGO"
            ? "JUEGO"
            : phase === "LANCE_PUNTO"
              ? "PUNTO"
              : null);

  const isOff = animationSpeed === "OFF";
  const sweepSec = scaleDurationMs(680, animationSpeed) / 1000;

  return (
    <div
      data-testid="lance-progress-strip"
      className={`grid shrink-0 grid-cols-2 rounded-[var(--radius-control)] border border-wood-700/80 bg-wood-900/90 text-center tabular-nums ${
        compact ? "gap-px p-px" : "gap-1 p-1"
      }`}
    >
      {gridLances.map((lance) => {
        const done = completedLances[lance];
        const isCurrent = activeLance === lance;
        const tagClass = isCurrent
          ? "border-brass-300/80 bg-brass-500 font-bold text-ink-950"
          : done
            ? "border-wood-700/75 bg-wood-800/90 text-ivory-200"
            : "border-wood-700/45 bg-wood-950/55 text-ivory-300/80";

        return (
          <span
            key={lance}
            data-lance-step={lance}
            data-lance-active={isCurrent ? "true" : "false"}
            className={`relative overflow-hidden rounded-[var(--radius-tight)] border font-semibold ${
              compact
                ? "px-1.5 py-px text-[8.5px] leading-[10px]"
                : "px-2.5 py-1 text-[11px] leading-none lg:text-xs"
            } ${tagClass}`}
          >
            {heraldLance === lance && !isOff && (
              <motion.span
                aria-hidden="true"
                initial={{ left: "-45%" }}
                animate={{ left: "120%" }}
                transition={{ duration: sweepSec, ease: [0.25, 1, 0.5, 1] }}
                className="pointer-events-none absolute inset-y-0 w-5 -skew-x-12 bg-ivory-100/45"
              />
            )}
            <span className="relative">{formatLanceName(lance)}</span>
          </span>
        );
      })}
    </div>
  );
}

export interface HandTurnCounterBadgeProps {
  readonly vacaNumber?: number | undefined;
  readonly gameNumber?: number | undefined;
  readonly handNumber: number;
  readonly compact?: boolean | undefined;
}

export function HandTurnCounterBadge({
  vacaNumber = 1,
  gameNumber = 1,
  handNumber,
  compact = false,
}: HandTurnCounterBadgeProps) {
  const secondaryText = compact
    ? "text-[8.5px] text-ivory-300"
    : "text-[10.5px] text-ivory-300";

  return (
    <div
      data-testid="hand-turn-counter"
      className={`inline-grid shrink-0 grid-cols-[auto_auto] items-baseline rounded-[var(--radius-tight)] border border-wood-700/80 bg-wood-900/90 font-semibold text-ivory-200 tabular-nums ${
        compact
          ? "gap-x-1.5 gap-y-0.5 px-2 py-0.5 text-[9.5px] leading-none"
          : "gap-x-2 gap-y-0.5 px-2.5 py-1 text-xs leading-tight"
      }`}
    >
      <span className="text-left">Mano</span>
      <strong className="text-right font-[var(--font-display)] font-bold text-brass-300">
        {handNumber}
      </strong>
      <span className={`text-left ${secondaryText}`}>Juego</span>
      <strong className={`text-right font-[var(--font-display)] font-bold text-ivory-100 ${secondaryText}`}>
        {gameNumber}
      </strong>
      <span className={`text-left ${secondaryText}`}>Vaca</span>
      <strong className={`text-right font-[var(--font-display)] font-bold text-ivory-100 ${secondaryText}`}>
        {vacaNumber}
      </strong>
    </div>
  );
}
