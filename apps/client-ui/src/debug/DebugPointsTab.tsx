import { useState } from "react";
import {
  SEATS,
  computePhysicalAmarracos,
  type MatchState,
  type SeatIndex,
} from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import { getSeatDisplayName } from "../components/table/table-helpers.js";
import {
  StatusPlate,
  TactileButton,
  WoodInsetWell,
} from "../components/ui/SurfacePrimitives.js";

const PRESET_POINTS = [1, 2, 3, 5, 10] as const;

const PORTRAIT_PAIR_ORDER_CLASS: Readonly<Record<SeatIndex, string>> = {
  0: "order-1 sm:order-none",
  2: "order-2 sm:order-none",
  1: "order-3 sm:order-none",
  3: "order-4 sm:order-none",
};

export interface DebugPointsTabProps {
  readonly matchState: MatchState;
  readonly lobby: LobbyState | null;
  readonly onAddPointsToSeat: (seat: SeatIndex, deltaPoints: number) => void;
}

export function DebugPointsTab({
  matchState,
  lobby,
  onAddPointsToSeat,
}: DebugPointsTabProps) {
  const [selectedAmount, setSelectedAmount] = useState<number>(1);
  const targetScore = matchState.config.targetScore;
  const physical = computePhysicalAmarracos(matchState.scores, targetScore);

  return (
    <div className="space-y-4">
      <WoodInsetWell className="space-y-2.5 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-ivory-100">
              Puntos preseleccionados para dar
            </div>
            <div className="text-[11px] text-ivory-300">
              En sillas de piedras, cada 5 tantos se transforman automáticamente en 1 amarraco.
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <TactileButton
              variant="wood"
              size="icon"
              onClick={() => setSelectedAmount((n) => Math.max(1, n - 1))}
              aria-label="Disminuir puntos preseleccionados"
            >
              -
            </TactileButton>
            <span className="min-w-[2.5rem] text-center text-base font-bold text-brass-300 tabular-nums">
              {selectedAmount}
            </span>
            <TactileButton
              variant="wood"
              size="icon"
              onClick={() =>
                setSelectedAmount((n) => Math.min(targetScore, n + 1))
              }
              aria-label="Aumentar puntos preseleccionados"
            >
              +
            </TactileButton>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESET_POINTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setSelectedAmount(preset)}
              className={`min-h-[38px] min-w-[44px] rounded-[var(--radius-control)] border px-3 text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                selectedAmount === preset
                  ? "border-brass-400 bg-brass-500 text-ink-950"
                  : "border-wood-700 bg-wood-900 text-ivory-200 hover:border-brass-400/60"
              }`}
            >
              +{preset}
            </button>
          ))}
        </div>
      </WoodInsetWell>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {SEATS.map((seat) => {
          const seatCustody = physical.seats[seat];
          const teamCustody = physical.teams[seatCustody.team];
          const isPiedrasSeat = seatCustody.role === "PIEDRAS_1";
          const roleLabel = isPiedrasSeat ? "Piedras (1 tanto)" : "Amarracos (5 tantos)";

          return (
            <WoodInsetWell
              key={seat}
              className={`space-y-2.5 p-3 ${PORTRAIT_PAIR_ORDER_CLASS[seat]}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-ivory-100">
                    {getSeatDisplayName(lobby, seat)}
                  </div>
                  <div className="text-[11px] text-ivory-300">{roleLabel}</div>
                </div>
                <StatusPlate
                  tone={seatCustody.team === "TEAM_A" ? "brass" : "copper"}
                >
                  {teamCustody.totalScore}/{targetScore}
                </StatusPlate>
              </div>

              <div className="flex items-center justify-between text-xs text-ivory-200 tabular-nums">
                <span>
                  En esta silla:{" "}
                  <strong className="text-ivory-100">
                    {seatCustody.count}{" "}
                    {isPiedrasSeat ? "piedras" : "amarracos"}
                  </strong>
                </span>
                {teamCustody.paraSalirse && (
                  <span className="font-semibold text-terracotta-400">
                    Para salirse
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <TactileButton
                  variant="brass"
                  className="flex-1 tabular-nums"
                  onClick={() => onAddPointsToSeat(seat, selectedAmount)}
                >
                  Dar +{selectedAmount}
                </TactileButton>
                <TactileButton
                  variant="wood"
                  className="tabular-nums"
                  onClick={() => onAddPointsToSeat(seat, -selectedAmount)}
                  aria-label={`Quitar ${selectedAmount} puntos a ${getSeatDisplayName(lobby, seat)}`}
                >
                  -{selectedAmount}
                </TactileButton>
              </div>
            </WoodInsetWell>
          );
        })}
      </div>
    </div>
  );
}
