import { useEffect, useState } from "react";
import type {
  CardId,
  GameAction,
  LanceBettingState,
  MatchPhase,
  SeatIndex,
} from "@musete/mus-engine";
import type { TableLayoutMode } from "../../hooks/useResponsiveTable.js";
import { BetStepper } from "../controls/BetStepper.js";
import { LanceBetControls } from "../controls/LanceBetControls.js";
import { TactileButton } from "../ui/SurfacePrimitives.js";
import { formatLanceName, formatPhaseTitle } from "./table-helpers.js";

export interface BettingActionBarProps {
  readonly phase: MatchPhase;
  readonly viewerSeat: SeatIndex;
  readonly activeSeat: SeatIndex | null;
  readonly activeSeatName: string;
  readonly currentBetting: LanceBettingState | null;
  readonly selectedDiscards: readonly CardId[];
  readonly hasSubmittedDiscards: boolean;
  readonly allowZeroDiscard?: boolean | undefined;
  readonly disabledByChoreography?: boolean;
  readonly onClearDiscards: () => void;
  readonly onDispatchAction: (action: GameAction) => void;
  readonly layoutMode?: TableLayoutMode;
}

/**
 * Barra inferior del pulgar compactada (-46% respecto a los 116px anteriores):
 * 62px fijos en Portrait, 60px en Landscape y 58px->84px fluidos en Desktop.
 */
export function BettingActionBar({
  phase,
  viewerSeat,
  activeSeat,
  activeSeatName,
  currentBetting,
  selectedDiscards,
  hasSubmittedDiscards,
  allowZeroDiscard = false,
  disabledByChoreography = false,
  onClearDiscards,
  onDispatchAction,
  layoutMode = "desktop-table",
}: BettingActionBarProps) {
  const [stepperMode, setStepperMode] = useState<"ENVIDO" | "REENVIDO" | null>(
    null
  );
  const isMyTurn =
    phase === "DISCARD" ? !hasSubmittedDiscards : activeSeat === viewerSeat;
  const isPortrait = layoutMode === "portrait-mobile";
  const isLandscape = layoutMode === "landscape-compact";
  const isDesktop = layoutMode === "desktop-table";

  useEffect(() => {
    setStepperMode(null);
  }, [phase, activeSeat, currentBetting?.status, currentBetting?.lance]);

  const containerSizeClass = isPortrait
    ? "h-[62px] shrink-0 px-2 py-1.5"
    : isLandscape
      ? "h-[60px] shrink-0 px-2 py-1.5"
      : "desktop-action-bar shrink-0";

  if (
    phase === "HAND_SHOWDOWN" ||
    phase === "ORDAGO_SHOWDOWN" ||
    phase === "GAME_FINISHED" ||
    phase === "MATCH_FINISHED"
  ) {
    return (
      <div
        data-testid="betting-action-bar"
        className={`flex items-center justify-between gap-2 rounded-[var(--radius-surface)] border border-brass-400/50 bg-wood-panel ${containerSizeClass}`}
      >
        <span className="truncate text-xs font-semibold text-ivory-200 lg:text-sm">
          {phase === "MATCH_FINISHED" ? "Vaca concluida." : "Mano liquidada."}
        </span>
        <TactileButton
          variant="brass"
          size="md"
          disabled={disabledByChoreography}
          onClick={() => onDispatchAction({ type: "CONTINUE_AFTER_SHOWDOWN" })}
          className="shrink-0 px-3.5 text-xs sm:text-sm"
        >
          {phase === "MATCH_FINISHED" ? "Iniciar siguiente vaca" : "Siguiente mano"}
        </TactileButton>
      </div>
    );
  }

  const isAutoDeclarationRound =
    (phase === "LANCE_PARES" || phase === "LANCE_JUEGO") &&
    currentBetting === null;

  if (!isMyTurn || isAutoDeclarationRound) {
    return (
      <div
        data-testid="betting-action-bar"
        className={`flex items-center justify-center rounded-[var(--radius-surface)] border border-wood-700/85 bg-wood-900/95 text-center text-xs font-semibold text-ivory-300 lg:text-sm ${containerSizeClass}`}
      >
        {phase === "DISCARD" ? (
          <span className="truncate">
            Esperando el descarte del resto de la mesa
          </span>
        ) : activeSeat === null ? (
          <span className="truncate text-brass-300">
            {formatPhaseTitle(phase)}
          </span>
        ) : (
          <span className="truncate">
            Habla <strong className="text-ivory-100">{activeSeatName}</strong> ·{" "}
            <span className="text-brass-300">{formatPhaseTitle(phase)}</span>
          </span>
        )}
      </div>
    );
  }

  if (stepperMode !== null && currentBetting && !disabledByChoreography) {
    return (
      <div
        data-testid="betting-action-bar"
        className={`flex items-center rounded-[var(--radius-surface)] border border-brass-400/65 bg-wood-panel ${containerSizeClass}`}
      >
        <BetStepper
          kind={stepperMode}
          initialAmount={3}
          onCancel={() => setStepperMode(null)}
          onConfirm={(amount) => {
            onDispatchAction(
              stepperMode === "REENVIDO"
                ? { type: "LANCE_REENVIDO", seat: viewerSeat, amount }
                : { type: "LANCE_ENVIDO", seat: viewerSeat, amount }
            );
            setStepperMode(null);
          }}
        />
      </div>
    );
  }

  const turnCaption = currentBetting
    ? `Tu turno · ${formatLanceName(currentBetting.lance)}`
    : `Tu turno · ${formatPhaseTitle(phase)}`;

  return (
    <div
      data-testid="betting-action-bar"
      className={`flex items-center justify-between gap-2 rounded-[var(--radius-surface)] border border-brass-400/65 bg-wood-panel tabular-nums ${containerSizeClass}`}
    >
      <div
        className={
          isDesktop
            ? "desktop-action-bar-caption flex items-center gap-2.5 text-sm font-bold leading-none text-brass-300"
            : "sr-only"
        }
      >
        <span>{turnCaption}</span>
        {currentBetting?.currentOffer && currentBetting.currentOffer !== "ORDAGO" && (
          <span className="text-ivory-200">
            Envite: {currentBetting.currentOffer}{" "}
            {currentBetting.currentOffer === 1 ? "piedra" : "piedras"}
          </span>
        )}
      </div>

      {phase === "SPEAK_MUS" && (
        <div className="grid w-full grid-cols-2 gap-2 lg:w-auto lg:flex lg:items-center">
          <TactileButton
            variant="felt"
            size="md"
            disabled={disabledByChoreography}
            onClick={() =>
              onDispatchAction({
                type: "SPEAK_MUS",
                seat: viewerSeat,
                decision: "MUS",
              })
            }
            className="lg:min-w-28"
          >
            Mus
          </TactileButton>
          <TactileButton
            variant="brass"
            size="md"
            disabled={disabledByChoreography}
            onClick={() =>
              onDispatchAction({
                type: "SPEAK_MUS",
                seat: viewerSeat,
                decision: "CORTAR_MUS",
              })
            }
            className="lg:min-w-36"
          >
            Corto
          </TactileButton>
        </div>
      )}

      {phase === "DISCARD" && !hasSubmittedDiscards && (
        <div className="flex w-full items-center gap-2 lg:w-auto">
          {selectedDiscards.length > 0 && (
            <TactileButton
              variant="wood"
              size="md"
              disabled={disabledByChoreography}
              onClick={onClearDiscards}
              className="px-3 text-xs"
            >
              Limpiar
            </TactileButton>
          )}
          <TactileButton
            variant="brass"
            size="md"
            disabled={
              disabledByChoreography ||
              (!allowZeroDiscard && selectedDiscards.length === 0)
            }
            onClick={() => {
              onDispatchAction({
                type: "SUBMIT_DISCARD",
                seat: viewerSeat,
                cardIds: selectedDiscards,
              });
              onClearDiscards();
            }}
            className="flex-1 lg:min-w-52"
          >
            Descartar ({selectedDiscards.length})
          </TactileButton>
        </div>
      )}

      {currentBetting && (
        <LanceBetControls
          viewerSeat={viewerSeat}
          currentBetting={currentBetting}
          btnSize="md"
          disabled={disabledByChoreography}
          onOpenStepper={setStepperMode}
          onDispatchAction={onDispatchAction}
        />
      )}
    </div>
  );
}
