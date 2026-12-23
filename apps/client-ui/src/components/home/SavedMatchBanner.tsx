import type { HostMatchSnapshot } from "../../host/index.js";
import { formatPhaseTitle } from "../table/table-helpers.js";
import {
  StatusPlate,
  TactileButton,
  WoodSurfacePanel,
} from "../ui/SurfacePrimitives.js";

export interface SavedMatchBannerProps {
  readonly snapshot: HostMatchSnapshot;
  readonly onResume: () => void;
  readonly onDiscard: () => void;
}

export function SavedMatchBanner({
  snapshot,
  onResume,
  onDiscard,
}: SavedMatchBannerProps) {
  const phaseLabel = formatPhaseTitle(snapshot.matchState.phase);

  return (
    <WoodSurfacePanel
      as="section"
      aria-label="Partida guardada"
      className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPlate tone="brass">Partida en curso guardada</StatusPlate>
          <span className="font-[var(--font-mono)] text-xs font-semibold text-ivory-300 tabular-nums">
            Código {snapshot.lobby.pin}
          </span>
        </div>
        <p className="font-[var(--font-display)] text-base font-bold text-ivory-100">
          {snapshot.lobby.roomName} · {phaseLabel}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <TactileButton variant="brass" size="md" onClick={onResume}>
          Reanudar partida
        </TactileButton>
        <TactileButton
          variant="wood"
          size="md"
          onClick={onDiscard}
          className="text-terracotta-400 hover:text-ivory-100"
        >
          Descartar
        </TactileButton>
      </div>
    </WoodSurfacePanel>
  );
}
