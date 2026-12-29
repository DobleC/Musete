import { useEffect, useState } from "react";
import {
  SEATS,
  type CardId,
  type GameAction,
  type MatchState,
  type SeatIndex,
} from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import { ManoCrownIcon, PostreCupcakeIcon } from "../components/icons/MusIcons.js";
import {
  formatPhaseTitle,
  getPostreSeat,
  getSeatDisplayName,
} from "../components/table/table-helpers.js";
import {
  StatusPlate,
  TactileButton,
  WoodInsetWell,
} from "../components/ui/SurfacePrimitives.js";
import { DebugActionsLancePanel } from "./DebugActionsLancePanel.js";

export interface DebugActionsTabProps {
  readonly matchState: MatchState;
  readonly lobby: LobbyState | null;
  readonly botsPaused: boolean;
  readonly feedback: string | null;
  readonly onToggleBotsPaused: () => void;
  readonly onForceAction: (action: GameAction) => void;
  readonly onSetManoSeat: (seat: SeatIndex) => void;
}

const PORTRAIT_PAIR_ORDER_CLASS: Readonly<Record<SeatIndex, string>> = {
  0: "order-1 sm:order-none",
  2: "order-2 sm:order-none",
  1: "order-3 sm:order-none",
  3: "order-4 sm:order-none",
};

export function DebugActionsTab({
  matchState,
  lobby,
  botsPaused,
  feedback,
  onToggleBotsPaused,
  onForceAction,
  onSetManoSeat,
}: DebugActionsTabProps) {
  const activeSeat = matchState.hand?.activeSeat ?? 0;
  const [selectedSeat, setSelectedSeat] = useState<SeatIndex>(activeSeat);
  const [discardIds, setDiscardIds] = useState<CardId[]>([]);

  useEffect(() => {
    if (matchState.hand?.activeSeat !== null && matchState.hand?.activeSeat !== undefined) {
      setSelectedSeat(matchState.hand.activeSeat);
    }
  }, [matchState.hand?.activeSeat, matchState.phase]);

  useEffect(() => {
    setDiscardIds([]);
  }, [selectedSeat, matchState.phase, matchState.hand?.discardRoundCount]);

  const hand = matchState.hand;
  const selectedSeatHand = hand ? hand.hands[selectedSeat] : null;
  const toggleDiscard = (cardId: CardId): void => {
    setDiscardIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  };

  return (
    <div className="space-y-3.5">
      <WoodInsetWell className="flex flex-wrap items-center justify-between gap-2 p-2.5">
        <div className="min-w-0">
          <div className="text-xs font-bold text-ivory-100">
            Control automático de CPUs
          </div>
          <div className="text-[11px] text-ivory-300">
            {botsPaused
              ? "CPUs apagadas: no hablan mus, no cortan ni envidan."
              : "CPUs activas: juegan sus turnos con normalidad."}
          </div>
        </div>
        <TactileButton
          variant={botsPaused ? "terracotta" : "wood"}
          onClick={onToggleBotsPaused}
          aria-pressed={botsPaused}
        >
          {botsPaused ? "CPUs apagadas" : "Apagar CPUs"}
        </TactileButton>
      </WoodInsetWell>

      <WoodInsetWell className="flex flex-wrap items-center justify-between gap-2 p-2.5">
        <div className="text-xs text-ivory-300">
          Fase actual:{" "}
          <span className="font-bold text-ivory-100">
            {formatPhaseTitle(matchState.phase)}
          </span>
        </div>
        <StatusPlate tone="brass">
          Turno:{" "}
          {hand?.activeSeat !== null && hand?.activeSeat !== undefined
            ? getSeatDisplayName(lobby, hand.activeSeat)
            : "Sin turno"}
        </StatusPlate>
      </WoodInsetWell>

      <div>
        <div className="mb-1.5 text-xs font-semibold text-ivory-300">
          Jugador al que forzar la acción
        </div>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-4">
          {SEATS.map((seat) => {
            const isSelected = selectedSeat === seat;
            const isTurn = hand?.activeSeat === seat;
            const isMano = hand?.manoSeat === seat;
            const isPostre = hand ? getPostreSeat(hand.manoSeat) === seat : false;
            return (
              <button
                key={seat}
                type="button"
                onClick={() => setSelectedSeat(seat)}
                className={`min-h-[44px] rounded-[var(--radius-control)] border px-2.5 py-1.5 text-left text-xs font-bold transition-colors cursor-pointer ${
                  isSelected
                    ? "border-terracotta-400 bg-terracotta-600/25 text-ivory-100"
                    : "border-wood-700 bg-wood-800 text-ivory-200 hover:border-brass-400/50"
                } ${PORTRAIT_PAIR_ORDER_CLASS[seat]}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{getSeatDisplayName(lobby, seat)}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    {isMano && (
                      <span className="inline-flex items-center gap-0.5 rounded-[var(--radius-tight)] border border-brass-300/75 bg-brass-500/20 px-1 py-0.5 text-[9px] font-bold leading-none text-ivory-100">
                        <ManoCrownIcon size={10} className="block text-brass-300" />
                        <span>M</span>
                      </span>
                    )}
                    {isPostre && (
                      <span className="inline-flex items-center gap-0.5 rounded-[var(--radius-tight)] border border-wood-700 bg-wood-900 px-1 py-0.5 text-[9px] font-semibold leading-none text-ivory-200">
                        <PostreCupcakeIcon size={10} className="block text-ivory-300" />
                        <span>P</span>
                      </span>
                    )}
                  </span>
                </div>
                <div className="text-[10px] font-medium text-ivory-300">
                  Asiento {seat + 1}
                  {isTurn ? " · Turno" : ""}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <TactileButton
        variant="brass"
        className="w-full"
        onClick={() => onSetManoSeat(selectedSeat)}
      >
        <ManoCrownIcon size={16} className="text-ink-950" />
        <span>Hacer mano a {getSeatDisplayName(lobby, selectedSeat)}</span>
      </TactileButton>

      <WoodInsetWell className="space-y-2.5 p-3">
        <div className="text-xs font-bold text-brass-300">Hablar Mus</div>
        <div className="grid grid-cols-2 gap-2">
          <TactileButton
            variant="felt"
            onClick={() =>
              onForceAction({
                type: "SPEAK_MUS",
                seat: selectedSeat,
                decision: "MUS",
              })
            }
          >
            Mus
          </TactileButton>
          <TactileButton
            variant="brass"
            onClick={() =>
              onForceAction({
                type: "SPEAK_MUS",
                seat: selectedSeat,
                decision: "CORTAR_MUS",
              })
            }
          >
            Cortar mus
          </TactileButton>
        </div>
      </WoodInsetWell>

      {selectedSeatHand && (
        <WoodInsetWell className="space-y-2.5 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-brass-300">Descarte</span>
            <span className="text-[11px] text-ivory-300 tabular-nums">
              {discardIds.length} seleccionadas
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {selectedSeatHand.map((card) => {
              const checked = discardIds.includes(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => toggleDiscard(card.id)}
                  className={`min-h-[40px] rounded-[var(--radius-tight)] border px-1.5 py-1 text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                    checked
                      ? "border-brass-400 bg-brass-500 text-ink-950"
                      : "border-wood-700 bg-wood-900 text-ivory-200"
                  }`}
                >
                  {card.faceValue} {card.suit.slice(0, 3)}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <TactileButton
              variant="wood"
              onClick={() =>
                onForceAction({
                  type: "SUBMIT_DISCARD",
                  seat: selectedSeat,
                  cardIds:
                    discardIds.length > 0 ? discardIds : [selectedSeatHand[0].id],
                })
              }
            >
              Descartar elegidas
            </TactileButton>
            <TactileButton
              variant="felt"
              onClick={() =>
                onForceAction({
                  type: "SUBMIT_DISCARD",
                  seat: selectedSeat,
                  cardIds: selectedSeatHand.map((c) => c.id),
                })
              }
            >
              Descartar las 4
            </TactileButton>
          </div>
        </WoodInsetWell>
      )}

      <DebugActionsLancePanel
        matchState={matchState}
        selectedSeat={selectedSeat}
        onForceAction={onForceAction}
      />

      {feedback && (
        <div
          role="status"
          className="rounded-[var(--radius-inset)] border border-terracotta-400/50 bg-terracotta-600/15 px-3 py-2 text-xs font-semibold text-terracotta-400"
        >
          {feedback}
        </div>
      )}
    </div>
  );
}
