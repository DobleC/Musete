import type React from "react";
import type { BotProfile, SeatIndex } from "@musete/mus-engine";
import type { SeatOccupant } from "@musete/shared-protocol";
import { TactileButton } from "../ui/SurfacePrimitives.js";

export interface LobbySeatRenameFormProps {
  readonly seat: SeatIndex;
  readonly draftName: string;
  readonly onChangeDraft: (val: string) => void;
  readonly onCancel: () => void;
  readonly onSubmit: (ev: React.FormEvent) => void;
}

export function LobbySeatRenameForm({
  seat,
  draftName,
  onChangeDraft,
  onCancel,
  onSubmit,
}: LobbySeatRenameFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-2 pt-1">
      <input
        data-testid={`rename-seat-input-${seat}`}
        type="text"
        maxLength={24}
        autoFocus
        aria-label={`Nuevo nombre para silla ${seat + 1}`}
        value={draftName}
        onChange={(e) => onChangeDraft(e.target.value)}
        className="min-h-[44px] w-full min-w-0 rounded-[var(--radius-control)] border border-brass-400/70 bg-wood-950 px-3 py-2 text-base font-semibold text-ivory-100 focus:border-brass-400"
      />
      <div className="grid grid-cols-2 gap-2">
        <TactileButton type="button" variant="wood" size="md" onClick={onCancel}>
          Cancelar
        </TactileButton>
        <TactileButton
          type="submit"
          variant="brass"
          size="md"
          data-testid={`rename-seat-save-${seat}`}
        >
          Guardar
        </TactileButton>
      </div>
    </form>
  );
}

export interface LobbySeatFooterControlsProps {
  readonly seat: SeatIndex;
  readonly occ: SeatOccupant;
  readonly canMoveHereAsGuest: boolean;
  readonly canHostConfigureBot: boolean;
  readonly onlyCpuSeats?: boolean | undefined;
  readonly onSelectSeat: (seat: SeatIndex) => void;
  readonly onConfigureBot: (seat: SeatIndex, profile: BotProfile | null) => void;
}

export function LobbySeatFooterControls({
  seat,
  occ,
  canMoveHereAsGuest,
  canHostConfigureBot,
  onlyCpuSeats = false,
  onSelectSeat,
  onConfigureBot,
}: LobbySeatFooterControlsProps) {
  if (!canMoveHereAsGuest && !canHostConfigureBot) {
    return null;
  }

  return (
    <div
      className="mt-auto pt-1"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {canMoveHereAsGuest && (
        <TactileButton
          variant="felt"
          size="md"
          onClick={() => onSelectSeat(seat)}
          className="w-full"
        >
          Cambiarme a esta silla
        </TactileButton>
      )}

      {canHostConfigureBot && (
        <div className="space-y-1">
          <label
            htmlFor={`bot-select-seat-${seat}`}
            className="block text-xs font-medium text-ivory-300"
          >
            Asignar silla {seat + 1}
          </label>
          <select
            id={`bot-select-seat-${seat}`}
            aria-label={`Configurar asiento ${seat + 1}`}
            value={occ.kind === "BOT" ? occ.botProfile : "NONE"}
            onChange={(e) => {
              const val = e.target.value;
              onConfigureBot(seat, val === "NONE" ? null : (val as BotProfile));
            }}
            className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-wood-700 bg-wood-900 px-3 py-2 text-base font-medium text-ivory-100"
          >
            {!onlyCpuSeats && (
              <option value="NONE">Silla abierta (Persona)</option>
            )}
            <option value="EXTREMA">CPU · Profesional</option>
            <option value="OPTIMA">CPU · Avanzada</option>
            <option value="ESTANDAR">CPU · Formal</option>
            <option value="PRUDENTE">CPU · Piedrera</option>
            <option value="FAROLERO">CPU · Bravucona</option>
          </select>
        </div>
      )}
    </div>
  );
}
