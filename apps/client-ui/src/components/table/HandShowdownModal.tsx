import { motion } from "motion/react";
import {
   DEFAULT_ROOM_RULES,
  type HandShowdownSummary,
  type LanceId,
  type MatchPhase,
  type RoomRulesConfig,
  type SeatIndex,
  type TeamId,
  type TeamMap,
} from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import { scaleDurationMs } from "../../presentation/presentation-timing.js";
import { useUiPreferencesStore } from "../../store/use-ui-preferences-store.js";
import {
  JuegoMarkIcon,
  PiedraIcon,
  VacaMarkIcon,
} from "../icons/MusIcons.js";
import { TactileButton } from "../ui/SurfacePrimitives.js";
import { ShowdownRevealedHandsGrid } from "./ShowdownRevealedHandsGrid.js";
import { formatLanceName, formatTeamLabel } from "./table-helpers.js";

export interface HandShowdownModalProps {
  readonly phase: MatchPhase;
  readonly showdown: HandShowdownSummary;
  readonly scores: TeamMap<number>;
  readonly gamesWon: TeamMap<number>;
  readonly vacasWon?: TeamMap<number> | undefined;
  readonly matchWinnerTeam: TeamId | null;
  readonly lobby: LobbyState | null;
  readonly manoSeat: SeatIndex;
  readonly config?: RoomRulesConfig | undefined;
  readonly onContinue: () => void;
  readonly onLeaveMatch?: (() => void) | undefined;
}

/**
 * Acta de liquidación de mano y cierre de juego/vaca sobre nogal y papel naipe.
 * Entrada controlada sobre velo oscuro (#16110E) sin frames blancos (BUG-010).
 */
export function HandShowdownModal({
  phase,
  showdown,
  scores,
  gamesWon,
  vacasWon,
  matchWinnerTeam,
  lobby,
  manoSeat,
  config = DEFAULT_ROOM_RULES,
  onContinue,
  onLeaveMatch,
}: HandShowdownModalProps) {
  const animationSpeed = useUiPreferencesStore((s) => s.animationSpeed);
  const isOff = animationSpeed === "OFF";
  const isOrdago = showdown.kind === "ORDAGO_RESOLVED";
  const isMatchOver = phase === "MATCH_FINISHED" || matchWinnerTeam !== null;
  const resolvedVacasWon: TeamMap<number> =
    vacasWon ??
    (matchWinnerTeam
      ? {
          TEAM_A: matchWinnerTeam === "TEAM_A" ? 1 : 0,
          TEAM_B: matchWinnerTeam === "TEAM_B" ? 1 : 0,
        }
      : { TEAM_A: 0, TEAM_B: 0 });

  const headingText = isMatchOver
    ? `${formatTeamLabel(matchWinnerTeam ?? "TEAM_A")} gana la vaca`
    : showdown.gameWinnerTeam
      ? `${formatTeamLabel(showdown.gameWinnerTeam)} gana el juego`
      : "Acta de recuento de la mano";

  const subheadingText = isOrdago
    ? `Órdago resuelto en ${showdown.ordagoLance ? formatLanceName(showdown.ordagoLance) : "la mesa"}`
    : "Liquidación reglamentaria por orden de lances";

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Recuento de la mano"
      data-testid="hand-showdown-modal"
      initial={isOff ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={
        isOff
          ? { duration: 0 }
          : { duration: scaleDurationMs(180, animationSpeed) / 1000 }
      }
      className="fixed inset-0 z-50 flex items-center justify-center bg-wood-950/92 p-3 sm:p-4 lg:p-6"
    >
      <motion.div
        initial={isOff ? false : { opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={
          isOff
            ? { duration: 0 }
            : {
                duration: scaleDurationMs(220, animationSpeed) / 1000,
                ease: [0.16, 1, 0.3, 1],
              }
        }
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[var(--radius-shell)] border border-wood-700 bg-wood-panel text-ivory-100 shadow-[var(--shadow-card-lifted)] tabular-nums lg:max-h-[88dvh] lg:w-[88vw] lg:max-w-5xl"
      >
        <header className="shrink-0 border-b border-wood-700/80 px-4 py-3.5 sm:px-5 lg:px-6 lg:py-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-brass-300 lg:text-sm">
                {subheadingText}
              </p>
              <h2 className="mt-0.5 font-[var(--font-display)] text-[clamp(1.25rem,3vw,1.6rem)] font-bold leading-tight text-ivory-100 lg:text-2xl">
                {headingText}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-[var(--radius-inset)] border border-wood-700/75 bg-wood-800 px-3 py-1.5 text-xs lg:gap-4 lg:px-4 lg:py-2 lg:text-sm">
              <div>
                <div className="font-bold text-brass-300">Pareja A</div>
                <div className="mt-0.5 flex items-center gap-2 font-semibold text-ivory-100">
                  <span className="inline-flex items-center gap-1" title="Piedras en el juego">
                    <span>{scores.TEAM_A}</span>
                    <PiedraIcon size={12} className="text-brass-300" />
                  </span>
                  <span
                    data-testid="showdown-games-won-TEAM_A"
                    className="inline-flex items-center gap-1 text-[11px] text-brass-300 lg:text-xs"
                    title="Juegos ganados"
                  >
                    <span>{gamesWon.TEAM_A}</span>
                    <JuegoMarkIcon size={12} />
                  </span>
                  <span
                    data-testid="showdown-vacas-won-TEAM_A"
                    className="inline-flex items-center gap-1 text-[11px] text-brass-300 lg:text-xs"
                    title="Vacas ganadas"
                  >
                    <span>{resolvedVacasWon.TEAM_A}</span>
                    <VacaMarkIcon size={12} />
                  </span>
                </div>
              </div>
              <div className="border-l border-wood-700/70 pl-2.5 lg:pl-3.5">
                <div className="font-bold text-silver-300">Pareja B</div>
                <div className="mt-0.5 flex items-center gap-2 font-semibold text-ivory-100">
                  <span className="inline-flex items-center gap-1" title="Piedras en el juego">
                    <span>{scores.TEAM_B}</span>
                    <PiedraIcon size={12} className="text-silver-300" />
                  </span>
                  <span
                    data-testid="showdown-games-won-TEAM_B"
                    className="inline-flex items-center gap-1 text-[11px] text-silver-300 lg:text-xs"
                    title="Juegos ganados"
                  >
                    <span>{gamesWon.TEAM_B}</span>
                    <JuegoMarkIcon size={12} />
                  </span>
                  <span
                    data-testid="showdown-vacas-won-TEAM_B"
                    className="inline-flex items-center gap-1 text-[11px] text-silver-300 lg:text-xs"
                    title="Vacas ganadas"
                  >
                    <span>{resolvedVacasWon.TEAM_B}</span>
                    <VacaMarkIcon size={12} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-3 sm:px-5 lg:space-y-4 lg:px-6 lg:py-4">
          <section aria-label="Desglose de lances">
            <div className="mb-1.5 text-xs font-semibold text-ivory-300 lg:text-sm">
              Desglose por lance
            </div>

            <div className="divide-y divide-ink-700/15 rounded-[var(--radius-surface)] border border-ink-700/25 bg-ivory-100 text-ink-950 shadow-[var(--shadow-card)]">
              {showdown.steps.map((step, idx) => (
                <div
                  key={`${step.lance}-${idx}`}
                  data-testid={`settlement-step-${step.lance}`}
                  className="grid grid-cols-[4.25rem_minmax(0,1fr)_auto] items-center gap-2.5 px-3.5 py-2.5 text-xs sm:grid-cols-[5rem_minmax(0,1fr)_auto] lg:px-4 lg:py-3 lg:text-sm"
                >
                  <div className="font-[var(--font-display)] text-sm font-bold text-ink-950 lg:text-base">
                    {formatLanceName(step.lance)}
                  </div>

                  <div className="min-w-0 leading-snug text-ink-700">
                    <span>
                      {step.reason.replace(
                        /\b(GRANDE|CHICA|PARES|JUEGO|PUNTO)\b/g,
                        (m) => formatLanceName(m as LanceId)
                      )}
                    </span>
                    {step.gameClosedHere && (
                      <span
                        title="Se salen · Están fuera"
                        className="ml-1.5 inline-flex items-center rounded-[var(--radius-tight)] border border-ink-950/20 bg-brass-500 px-1.5 py-0.5 text-[10px] font-extrabold text-ink-950 lg:text-xs"
                      >
                        ¡Fuera!
                      </span>
                    )}
                  </div>

                  <div className="shrink-0 justify-self-end font-bold">
                    {step.winningTeam ? (
                      <span className="inline-flex items-center gap-1 rounded-[var(--radius-tight)] bg-wood-900 px-2 py-0.5 text-[11px] text-ivory-100 lg:px-2.5 lg:py-1 lg:text-xs">
                        <PiedraIcon
                          size={12}
                          className={
                            step.winningTeam === "TEAM_A"
                              ? "text-brass-400"
                              : "text-silver-300"
                          }
                        />
                        +{step.pointsAwarded} ·{" "}
                        <span
                          className={
                            step.winningTeam === "TEAM_A"
                              ? "text-brass-300"
                              : "text-silver-300"
                          }
                        >
                          {step.winningTeam === "TEAM_A" ? "Pareja A" : "Pareja B"}
                        </span>
                      </span>
                    ) : (
                      <span className="text-ink-700">0 tantos</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {showdown.revealedHands && (
            <ShowdownRevealedHandsGrid
              revealedHands={showdown.revealedHands}
              lobby={lobby}
              manoSeat={manoSeat}
              config={config}
            />
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-wood-700/80 bg-wood-900 px-4 py-3 sm:px-5 lg:px-6 lg:py-3.5">
          {isMatchOver ? (
            onLeaveMatch ? (
              <TactileButton
                variant="brass"
                size="lg"
                onClick={onLeaveMatch}
                className="w-full sm:w-auto"
              >
                <VacaMarkIcon size={18} />
                <span>Volver al inicio</span>
              </TactileButton>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brass-300">
                <VacaMarkIcon size={16} />
                <span>Vaca finalizada</span>
              </span>
            )
          ) : (
            <TactileButton
              variant="brass"
              size="lg"
              onClick={onContinue}
              className="w-full sm:w-auto"
            >
              {phase === "GAME_FINISHED" || showdown.gameWinnerTeam !== null
                ? "Iniciar siguiente juego"
                : "Siguiente mano"}
            </TactileButton>
          )}
        </footer>
      </motion.div>
    </motion.div>
  );
}
