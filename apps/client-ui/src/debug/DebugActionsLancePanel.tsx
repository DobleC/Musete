import { useState } from "react";
import type { GameAction, MatchState, SeatIndex } from "@musete/mus-engine";
import {
  TactileButton,
  WoodInsetWell,
} from "../components/ui/SurfacePrimitives.js";

export interface DebugActionsLancePanelProps {
  readonly matchState: MatchState;
  readonly selectedSeat: SeatIndex;
  readonly onForceAction: (action: GameAction) => void;
}

export function DebugActionsLancePanel({
  matchState,
  selectedSeat,
  onForceAction,
}: DebugActionsLancePanelProps) {
  const [betAmount, setBetAmount] = useState<number>(2);

  return (
    <WoodInsetWell className="space-y-2.5 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-brass-300">
          Lances y apuestas
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-ivory-300">Envite:</span>
          <TactileButton
            variant="wood"
            size="icon"
            onClick={() => setBetAmount((n) => Math.max(2, n - 1))}
            aria-label="Restar tantos de envite"
          >
            -
          </TactileButton>
          <span className="min-w-[2.25rem] text-center text-sm font-bold text-ivory-100 tabular-nums">
            {betAmount}
          </span>
          <TactileButton
            variant="wood"
            size="icon"
            onClick={() =>
              setBetAmount((n) => Math.min(matchState.config.targetScore, n + 1))
            }
            aria-label="Sumar tantos de envite"
          >
            +
          </TactileButton>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <TactileButton
          variant="wood"
          onClick={() =>
            onForceAction({ type: "LANCE_PASO", seat: selectedSeat })
          }
        >
          Paso
        </TactileButton>
        <TactileButton
          variant="brass"
          onClick={() =>
            onForceAction({
              type: "LANCE_ENVIDO",
              seat: selectedSeat,
              amount: betAmount,
            })
          }
        >
          Envido {betAmount}
        </TactileButton>
        <TactileButton
          variant="brass"
          onClick={() =>
            onForceAction({
              type: "LANCE_REENVIDO",
              seat: selectedSeat,
              amount: betAmount,
            })
          }
        >
          Reenvido +{betAmount}
        </TactileButton>
        <TactileButton
          variant="terracotta"
          onClick={() =>
            onForceAction({ type: "LANCE_ORDAGO", seat: selectedSeat })
          }
        >
          Órdago
        </TactileButton>
        <TactileButton
          variant="felt"
          onClick={() =>
            onForceAction({ type: "LANCE_QUIERO", seat: selectedSeat })
          }
        >
          Quiero
        </TactileButton>
        <TactileButton
          variant="wood"
          onClick={() =>
            onForceAction({ type: "LANCE_NO_QUIERO", seat: selectedSeat })
          }
        >
          No quiero
        </TactileButton>
      </div>

      <TactileButton
        variant="felt"
        className="w-full"
        onClick={() => onForceAction({ type: "CONTINUE_AFTER_SHOWDOWN" })}
      >
        Continuar tras recuento / fin de juego
      </TactileButton>
    </WoodInsetWell>
  );
}
