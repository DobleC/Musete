import { useState } from "react";
import type React from "react";
import { getTeamOfSeat, type BotProfile, type SeatIndex } from "@musete/mus-engine";
import type { SeatOccupant } from "@musete/shared-protocol";
import { DragSeatGripIcon, EditNameIcon, KickSeatIcon } from "../icons/LobbySeatIcons.js";
import { AutomataSeatIcon, ManoCrownIcon } from "../icons/MusIcons.js";
import { formatBotProfileLabel, formatBotStyleName } from "../table/table-helpers.js";
import { StatusPlate, TactileButton, WoodInsetWell } from "../ui/SurfacePrimitives.js";
import {
  LobbySeatFooterControls,
  LobbySeatRenameForm,
} from "./LobbySeatCardControls.js";

export interface SeatCardMeta {
  readonly title: string;
  readonly crossPosition: string;
  readonly partnerNote: string;
}

export interface LobbySeatCardProps {
  readonly seat: SeatIndex;
  readonly meta: SeatCardMeta;
  readonly occ: SeatOccupant;
  readonly isMe: boolean;
  readonly isHostViewer: boolean;
  readonly onlyCpuSeats?: boolean | undefined;
  readonly hostSeat: SeatIndex;
  readonly isPressing: boolean;
  readonly isDraggingSource: boolean;
  readonly isDropTarget: boolean;
  readonly isAnyDragging: boolean;
  readonly onPointerDown: (ev: React.PointerEvent<HTMLElement>) => void;
  readonly onSelectSeat: (seat: SeatIndex) => void;
  readonly onConfigureBot: (seat: SeatIndex, profile: BotProfile | null) => void;
  readonly onKickPlayer: (seat: SeatIndex) => void;
  readonly onRenamePlayer: (seat: SeatIndex, displayName: string) => void;
}

function renderOccupantStatus(occ: SeatOccupant, isDropTarget: boolean) {
  if (isDropTarget) return <StatusPlate tone="brass">Soltar aquí</StatusPlate>;
  if (occ.kind === "EMPTY") return <StatusPlate tone="neutral">Silla libre</StatusPlate>;
  if (occ.kind === "BOT") {
    return (
      <StatusPlate tone="brass">
        <AutomataSeatIcon size={14} />
        <span>{formatBotProfileLabel(occ.botProfile)}</span>
      </StatusPlate>
    );
  }
  return (
    <StatusPlate tone={occ.connected ? "sage" : "terracotta"}>
      <span
        className={`h-2 w-2 rounded-full ${
          occ.connected ? "bg-sage-300" : "bg-terracotta-400"
        }`}
      />
      <span>{occ.connected ? "Sentado" : "Reconectando"}</span>
    </StatusPlate>
  );
}

export function LobbySeatCard({
  seat,
  meta,
  occ,
  isMe,
  isHostViewer,
  onlyCpuSeats = false,
  hostSeat,
  isPressing,
  isDraggingSource,
  isDropTarget,
  isAnyDragging,
  onPointerDown,
  onSelectSeat,
  onConfigureBot,
  onKickPlayer,
  onRenamePlayer,
}: LobbySeatCardProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");

  const isTeamA = getTeamOfSeat(seat) === "TEAM_A";
  const isOccupied = occ.kind !== "EMPTY";
  const isSeatHost = seat === hostSeat || (occ.kind === "HUMAN" && occ.isHost);
  const canDragThisSeat = isHostViewer && isOccupied && !editingName;
  const canMoveHereAsGuest = occ.kind === "EMPTY" && !isHostViewer && !isMe;
  const canHostConfigureBot = isHostViewer && !isSeatHost && occ.kind !== "HUMAN";
  const canHostKickHuman = isHostViewer && occ.kind === "HUMAN" && !isSeatHost;
  const canRename = (isHostViewer || isMe) && isOccupied;

  const openRename = (): void => {
    if (occ.kind === "EMPTY") return;
    setDraftName(occ.baseName ?? occ.displayName);
    setEditingName(true);
  };

  const submitRename = (ev: React.FormEvent): void => {
    ev.preventDefault();
    const cleaned = draftName.trim();
    if (cleaned.length > 0) onRenamePlayer(seat, cleaned);
    setEditingName(false);
  };

  const borderStateClass = isDropTarget
    ? "border-brass-400 bg-felt-800/65 ring-2 ring-brass-400/70"
    : isDraggingSource
      ? "border-dashed border-brass-400/80 opacity-60"
      : isPressing
        ? "border-brass-300 bg-wood-800/95"
        : isAnyDragging
          ? "border-brass-400/50"
          : isMe
            ? "!bg-wood-700/75 border-brass-400 ring-1 ring-brass-400/60 shadow-[var(--shadow-card-lifted)]"
            : isTeamA
              ? "border-brass-500/35"
              : "border-silver-300/35";

  return (
    <WoodInsetWell
      data-testid={`lobby-seat-card-${seat}`}
      data-lobby-seat={seat}
      onPointerDown={onPointerDown}
      className={`flex flex-col gap-3 p-4 transition-colors duration-150 ${borderStateClass} ${
        canDragThisSeat ? "cursor-grab select-none active:cursor-grabbing" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className={`text-xs font-semibold ${isTeamA ? "text-brass-300" : "text-silver-300"}`}>
            {isTeamA ? "Pareja A" : "Pareja B"} · {meta.partnerNote}
          </div>
          <h3 className="mt-0.5 text-sm font-bold text-ivory-100">{meta.title}</h3>
        </div>
        {renderOccupantStatus(occ, isDropTarget)}
      </div>

      <div className="flex items-center gap-2.5 border-t border-wood-700/50 pt-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] border font-bold tabular-nums ${
            occ.kind === "EMPTY"
              ? "border-dashed border-wood-700 bg-wood-900/60 text-ivory-300"
              : isTeamA
                ? "border-brass-400/40 bg-wood-900 text-brass-300"
                : "border-silver-300/40 bg-wood-900 text-silver-300"
          }`}
        >
          {isSeatHost ? <ManoCrownIcon size={18} /> : occ.kind === "BOT" ? <AutomataSeatIcon size={18} /> : seat + 1}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {canDragThisSeat && <DragSeatGripIcon size={15} className="text-ivory-300/75" />}
            <span
              data-testid={`lobby-seat-name-${seat}`}
              className={`truncate text-base font-bold ${
                occ.kind === "EMPTY"
                  ? "text-ivory-100"
                  : isTeamA
                    ? "text-brass-300"
                    : "text-silver-300"
              }`}
            >
              {occ.kind === "EMPTY" ? "Esperando jugador..." : occ.displayName}
            </span>
            {isMe && <StatusPlate tone="brass">Tú</StatusPlate>}
          </div>
          <div className="text-xs text-ivory-300">
            {isSeatHost
              ? "Anfitrión de la mesa"
              : occ.kind === "BOT"
                ? `Asiento CPU · ${formatBotStyleName(occ.botProfile)}`
                : meta.crossPosition}
          </div>
        </div>

        {!editingName && (canRename || canHostKickHuman) && (
          <div className="flex shrink-0 items-center gap-1.5">
            {canRename && (
              <TactileButton
                variant="wood"
                size="icon"
                data-testid={`rename-seat-btn-${seat}`}
                aria-label={`Cambiar nombre en silla ${seat + 1}`}
                title="Cambiar nombre"
                onClick={openRename}
              >
                <EditNameIcon size={16} className="text-brass-300" />
              </TactileButton>
            )}
            {canHostKickHuman && (
              <TactileButton
                variant="terracotta"
                size="icon"
                data-testid={`kick-seat-btn-${seat}`}
                aria-label={`Echar de la mesa a ${occ.displayName}`}
                title="Echar jugador"
                onClick={() => onKickPlayer(seat)}
              >
                <KickSeatIcon size={16} />
              </TactileButton>
            )}
          </div>
        )}
      </div>

      {editingName && occ.kind !== "EMPTY" ? (
        <LobbySeatRenameForm
          seat={seat}
          draftName={draftName}
          onChangeDraft={setDraftName}
          onCancel={() => setEditingName(false)}
          onSubmit={submitRename}
        />
      ) : (
        <LobbySeatFooterControls
          seat={seat}
          occ={occ}
          canMoveHereAsGuest={canMoveHereAsGuest}
          canHostConfigureBot={canHostConfigureBot}
          onlyCpuSeats={onlyCpuSeats}
          onSelectSeat={onSelectSeat}
          onConfigureBot={onConfigureBot}
        />
      )}
    </WoodInsetWell>
  );
}
