import type {
  CompletedLanceRecord,
  LanceBettingState,
  LanceId,
  MatchPhase,
  SignalsMode,
  TeamId,
} from "@musete/mus-engine";
import type { CenterTransitionNotice } from "../../presentation/useTablePresentation.js";
import { useUiPreferencesStore } from "../../store/use-ui-preferences-store.js";
import { PiedraIcon } from "../icons/MusIcons.js";
import { LanceTransitionPlaque } from "./LanceTransitionPlaque.js";
import {
  formatLanceName,
  formatPhaseTitle,
  formatRelativeTeamLabel,
  formatTeamLabel,
} from "./table-helpers.js";

export interface TableCenterMatProps {
  readonly phase: MatchPhase;
  readonly gameNumber?: number | undefined;
  readonly handNumber: number;
  readonly drawPileCount?: number | undefined;
  readonly previousDiscardsCount: number;
  readonly tableSubmittedDiscardsCount?: number | undefined;
  readonly currentBetting: LanceBettingState | null;
  readonly completedLances: Partial<Readonly<Record<LanceId, CompletedLanceRecord>>>;
  readonly centerTransitionNotice?: CenterTransitionNotice | null | undefined;
  readonly viewerTeam?: TeamId | undefined;
  readonly musCorridoActive?: boolean | undefined;
  readonly signalsMode?: SignalsMode | undefined;
  readonly signalsProhibited?: boolean | undefined;
  readonly compact?: boolean;
  readonly landscapeRow?: boolean;
}

export function TableCenterMat({
  phase,
  currentBetting,
  centerTransitionNotice = null,
  viewerTeam,
  musCorridoActive = false,
  compact = false,
  landscapeRow = false,
}: TableCenterMatProps) {
  const animationSpeed = useUiPreferencesStore((s) => s.animationSpeed);
  const isMusCorridoPhase =
    musCorridoActive && (phase === "SPEAK_MUS" || phase === "DISCARD");
  const isAutoDeclarationRound =
    (phase === "LANCE_PARES" || phase === "LANCE_JUEGO") &&
    currentBetting === null;

  const attackingLabel =
    currentBetting?.attackingTeam
      ? viewerTeam
        ? formatRelativeTeamLabel(currentBetting.attackingTeam, viewerTeam)
        : formatTeamLabel(currentBetting.attackingTeam)
      : null;

  const phaseHeadline = isMusCorridoPhase
    ? "Mus corrido y sin señas"
    : formatPhaseTitle(phase);

  return (
    <div
      data-testid="table-center-mat"
      className={`felt-tailor-stitch flex w-full flex-col items-center justify-center rounded-[var(--radius-surface)] bg-felt-700/55 text-center tabular-nums ${
        landscapeRow
          ? "mx-auto max-w-[360px] gap-1 px-3 py-1.5"
          : compact
            ? "gap-1 px-2 py-1.5"
            : "gap-2 px-4 py-3"
      }`}
    >
      <LanceTransitionPlaque
        notice={centerTransitionNotice}
        animationSpeed={animationSpeed}
        landscapeRow={landscapeRow}
      />

      {!currentBetting && !centerTransitionNotice && (
        <div
          data-testid="center-phase-box"
          className={`flex flex-col items-center rounded-[var(--radius-inset)] border border-brass-400/50 bg-wood-900/92 text-ivory-100 shadow-[var(--shadow-card)] ${
            compact ? "px-2.5 py-1" : "px-4 py-2"
          }`}
        >
          <span
            className={`font-[var(--font-display)] font-bold text-brass-300 ${
              compact ? "text-xs" : "text-sm lg:text-base"
            }`}
          >
            {isAutoDeclarationRound
              ? phase === "LANCE_PARES"
                ? "Pares"
                : "Juego"
              : phaseHeadline}
          </span>
          {isAutoDeclarationRound && (
            <span
              className={`mt-0.5 font-semibold text-ivory-200 ${
                compact ? "text-[10px]" : "text-xs"
              }`}
            >
              Declarando de Mano a Postre
            </span>
          )}
        </div>
      )}

      {currentBetting && !centerTransitionNotice && (
        <div
          data-testid="center-active-bet"
          className={`flex flex-col items-center rounded-[var(--radius-inset)] border shadow-[var(--shadow-card)] ${
            compact ? "px-2.5 py-1" : "px-4 py-2"
          } ${
            currentBetting.currentOffer === "ORDAGO"
              ? "border-terracotta-400/75 bg-wood-900 text-ivory-100"
              : "border-brass-400/55 bg-wood-900/92 text-ivory-100"
          }`}
        >
          <span
            className={`font-[var(--font-display)] font-bold text-brass-300 ${
              compact ? "text-xs" : "text-sm lg:text-base"
            }`}
          >
            {formatLanceName(currentBetting.lance)}
          </span>

          {currentBetting.currentOffer === "ORDAGO" ? (
            <span
              className={`mt-0.5 font-[var(--font-display)] font-extrabold text-terracotta-400 ${
                compact ? "text-sm" : "text-base"
              }`}
            >
              Órdago en la mesa
            </span>
          ) : currentBetting.currentOffer !== null ? (
            <span
              className={`mt-0.5 inline-flex items-center gap-1 font-bold text-ivory-100 ${
                compact ? "text-xs" : "text-sm"
              }`}
            >
              <PiedraIcon size={compact ? 13 : 15} className="text-brass-400" />
              <span>
                Envite de{" "}
                <strong className="text-brass-300">
                  {currentBetting.currentOffer}
                </strong>
                {currentBetting.previousCommittedBet > 0 ? (
                  <>
                    {" "}
                    <span className="inline-block whitespace-nowrap">
                      {`(+${currentBetting.previousCommittedBet})`}
                    </span>
                  </>
                ) : (
                  ""
                )}
              </span>
            </span>
          ) : (
            <span
              className={`mt-0.5 font-medium text-ivory-200 ${
                compact ? "text-[11px]" : "text-xs"
              }`}
            >
              Sin envite todavía
            </span>
          )}

          {attackingLabel && (
            <span
              className={`mt-0.5 font-semibold text-ivory-300 ${
                compact ? "text-[10px]" : "text-xs"
              }`}
            >
              Envida: {attackingLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
