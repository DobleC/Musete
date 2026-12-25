import { SEATS, type BotProfile, type SeatIndex } from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import { DragSeatGripIcon } from "./icons/LobbySeatIcons.js";
import { LobbySeatCard, type SeatCardMeta } from "./lobby/LobbySeatCard.js";
import { useSeatLongPressDrag } from "./lobby/useSeatLongPressDrag.js";
import { WoodSurfacePanel } from "./ui/SurfacePrimitives.js";

export interface PartnerSeatsGridProps {
  readonly lobby: LobbyState;
  readonly mySeat: SeatIndex | null;
  readonly isHost: boolean;
  readonly onlyCpuSeats?: boolean | undefined;
  readonly onSelectSeat: (seat: SeatIndex) => void;
  readonly onSwapSeats: (seatA: SeatIndex, seatB: SeatIndex) => void;
  readonly onKickPlayer: (seat: SeatIndex) => void;
  readonly onRenamePlayer: (seat: SeatIndex, displayName: string) => void;
  readonly onConfigureBot: (
    seat: SeatIndex,
    profile: BotProfile | null
  ) => void;
}

const SEAT_LABELS: Record<SeatIndex, SeatCardMeta> = {
  0: {
    title: "Silla 1 · Mano inicial",
    crossPosition: "Cabecera Norte",
    partnerNote: "En pareja con Silla 3",
  },
  1: {
    title: "Silla 2 · Costado derecho",
    crossPosition: "Costado Este",
    partnerNote: "En pareja con Silla 4",
  },
  2: {
    title: "Silla 3 · Frente a Mano",
    crossPosition: "Cabecera Sur",
    partnerNote: "En pareja con Silla 1",
  },
  3: {
    title: "Silla 4 · Costado izquierdo",
    crossPosition: "Costado Oeste",
    partnerNote: "En pareja con Silla 2",
  },
};

export function PartnerSeatsGrid({
  lobby,
  mySeat,
  isHost,
  onlyCpuSeats = false,
  onSelectSeat,
  onSwapSeats,
  onKickPlayer,
  onRenamePlayer,
  onConfigureBot,
}: PartnerSeatsGridProps) {
  const {
    pressingSeat,
    draggingSeat,
    dropTargetSeat,
    pointerPos,
    handleSeatPointerDown,
  } = useSeatLongPressDrag(isHost, onSwapSeats);

  const draggedOcc =
    draggingSeat !== null ? lobby.seats[draggingSeat] : null;

  return (
    <WoodSurfacePanel as="section" className="p-5">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {SEATS.map((seat) => {
          const occ = lobby.seats[seat];
          const isMe = mySeat !== null && mySeat === seat;

          return (
            <LobbySeatCard
              key={seat}
              seat={seat}
              meta={SEAT_LABELS[seat]}
              occ={occ}
              isMe={isMe}
              isHostViewer={isHost}
              onlyCpuSeats={onlyCpuSeats}
              hostSeat={lobby.hostSeat}
              isPressing={pressingSeat === seat}
              isDraggingSource={draggingSeat === seat}
              isDropTarget={dropTargetSeat === seat}
              isAnyDragging={draggingSeat !== null}
              onPointerDown={(ev) =>
                handleSeatPointerDown(seat, occ.kind !== "EMPTY", ev)
              }
              onSelectSeat={onSelectSeat}
              onConfigureBot={onConfigureBot}
              onKickPlayer={onKickPlayer}
              onRenamePlayer={onRenamePlayer}
            />
          );
        })}
      </div>

      {draggingSeat !== null &&
        draggedOcc &&
        draggedOcc.kind !== "EMPTY" &&
        pointerPos && (
          <div
            data-testid="lobby-seat-drag-ghost"
            style={{
              left: `${pointerPos.x}px`,
              top: `${pointerPos.y}px`,
            }}
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-surface)] border border-brass-400 bg-wood-900/95 px-3.5 py-2 text-sm font-bold text-ivory-100 shadow-[var(--shadow-card-lifted)]"
          >
            <div className="flex items-center gap-2">
              <DragSeatGripIcon size={15} className="text-brass-300" />
              <span>{draggedOcc.displayName}</span>
              {dropTargetSeat !== null && (
                <span className="text-xs font-semibold text-brass-300">
                  → Silla {dropTargetSeat + 1}
                </span>
              )}
            </div>
          </div>
        )}
    </WoodSurfacePanel>
  );
}
