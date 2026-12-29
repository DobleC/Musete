import { useState } from "react";
import {
  MUS_FACE_VALUES,
  SEATS,
  SUITS,
  detectCastizoHandBadge,
  getTeamOfSeat,
  type CardId,
  type MatchState,
  type MusFaceValue,
  type SeatIndex,
  type Suit,
} from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import { ManoCrownIcon, PostreCupcakeIcon } from "../components/icons/MusIcons.js";
import { buildHandBreakdownItems } from "../components/table/ShowdownRevealedHandsGrid.js";
import { getPostreSeat, getSeatDisplayName } from "../components/table/table-helpers.js";
import { StatusPlate, WoodInsetWell } from "../components/ui/SurfacePrimitives.js";
import type { CardSlotIndex } from "./debug-state-mutations.js";

const SUIT_LABELS: Record<Suit, string> = {
  oros: "Oros",
  copas: "Copas",
  espadas: "Espadas",
  bastos: "Bastos",
};

const PORTRAIT_PAIR_ORDER_CLASS: Readonly<Record<SeatIndex, string>> = {
  0: "order-1 sm:order-none",
  2: "order-2 sm:order-none",
  1: "order-3 sm:order-none",
  3: "order-4 sm:order-none",
};

function formatFaceLabel(val: MusFaceValue): string {
  if (val === 1) return "Pito";
  if (val === 10) return "Sota";
  if (val === 11) return "Caballo";
  if (val === 12) return "Rey";
  return String(val);
}

function getCardImageUrl(cardId: CardId): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}cards/${cardId}.svg`;
}

export interface DebugCardsTabProps {
  readonly matchState: MatchState;
  readonly lobby: LobbyState | null;
  readonly onReplaceCard: (
    seat: SeatIndex,
    slot: CardSlotIndex,
    cardId: CardId
  ) => void;
}

export function DebugCardsTab({
  matchState,
  lobby,
  onReplaceCard,
}: DebugCardsTabProps) {
  const [selectedSlot, setSelectedSlot] = useState<{
    readonly seat: SeatIndex;
    readonly slot: CardSlotIndex;
  }>({ seat: 0, slot: 0 });
  const [pickerSuit, setPickerSuit] = useState<Suit>("oros");

  const hand = matchState.hand;
  if (!hand) {
    return (
      <p className="text-sm text-ivory-300">
        No hay mano activa para editar cartas.
      </p>
    );
  }

  const dealtOwnerByCard = new Map<CardId, SeatIndex>();
  for (const seat of SEATS) {
    for (const card of hand.hands[seat]) {
      dealtOwnerByCard.set(card.id, seat);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {SEATS.map((seat) => {
          const seatHand = hand.hands[seat];
          const team = getTeamOfSeat(seat);
          const isMano = seat === hand.manoSeat;
          const isPostre = getPostreSeat(hand.manoSeat) === seat;
          const handBadge = detectCastizoHandBadge(seatHand, matchState.config);
          const breakdownItems = buildHandBreakdownItems(seatHand, matchState.config);
          const badgeToneClass =
            team === "TEAM_A"
              ? "border-brass-400/50 bg-wood-900 text-brass-300"
              : "border-silver-300/45 bg-wood-900 text-silver-300";

          return (
            <WoodInsetWell
              key={seat}
              className={`p-2.5 ${isMano ? "border-brass-300/80" : ""} ${PORTRAIT_PAIR_ORDER_CLASS[seat]}`}
            >
              <div className="mb-2 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`truncate text-sm font-bold ${
                      team === "TEAM_A" ? "text-brass-300" : "text-silver-300"
                    }`}
                  >
                    {getSeatDisplayName(lobby, seat)} · #{seat + 1}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    {handBadge && (
                      <span
                        title={handBadge.subtitle}
                        className={`max-w-[140px] truncate rounded-[var(--radius-tight)] border px-1.5 py-px text-[10px] font-bold leading-tight ${badgeToneClass}`}
                      >
                        {handBadge.label}
                      </span>
                    )}
                    {isMano && (
                      <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-brass-300/75 bg-brass-500/20 px-1 py-0.5 text-[9px] font-bold leading-none text-ivory-100">
                        <ManoCrownIcon size={11} className="block text-brass-300" />
                        <span className="translate-y-[0.5px] leading-none">M</span>
                      </span>
                    )}
                    {isPostre && (
                      <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-wood-700 bg-wood-900 px-1 py-0.5 text-[9px] font-semibold leading-none text-ivory-200">
                        <PostreCupcakeIcon size={11} className="block text-ivory-300" />
                        <span className="translate-y-[0.5px] leading-none">P</span>
                      </span>
                    )}
                    <StatusPlate tone={team === "TEAM_A" ? "brass" : "copper"}>
                      {team === "TEAM_A" ? "Pareja A" : "Pareja B"}
                    </StatusPlate>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-semibold leading-tight text-ivory-200 tabular-nums">
                  {breakdownItems.map((item, idx) => (
                    <span key={item} className="inline-flex items-center gap-1.5">
                      {idx > 0 && (
                        <span aria-hidden="true" className="text-ivory-300/60">
                          ·
                        </span>
                      )}
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {seatHand.map((card, idx) => {
                  const slot = idx as CardSlotIndex;
                  const isSelected =
                    selectedSlot.seat === seat && selectedSlot.slot === slot;
                  return (
                    <button
                      key={`${seat}-${slot}-${card.id}`}
                      type="button"
                      onClick={() => setSelectedSlot({ seat, slot })}
                      className={`group relative overflow-hidden rounded-[var(--radius-tight)] border p-0.5 transition-colors cursor-pointer ${
                        isSelected
                          ? "border-terracotta-400 bg-terracotta-600/25 ring-2 ring-terracotta-400/70"
                          : "border-wood-700 bg-wood-900 hover:border-brass-400/60"
                      }`}
                    >
                      <img
                        src={getCardImageUrl(card.id)}
                        alt={`${formatFaceLabel(card.faceValue)} de ${SUIT_LABELS[card.suit]}`}
                        className="aspect-[207/318] w-full rounded-[3px] object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            </WoodInsetWell>
          );
        })}
      </div>

      <WoodInsetWell className="p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-ivory-100">
            Reemplazar carta {selectedSlot.slot + 1} de{" "}
            <span className="text-brass-300">
              {getSeatDisplayName(lobby, selectedSlot.seat)}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {SUITS.map((suit) => (
              <button
                key={suit}
                type="button"
                onClick={() => setPickerSuit(suit)}
                className={`min-h-[34px] rounded-[var(--radius-tight)] border px-2.5 text-xs font-bold transition-colors cursor-pointer ${
                  pickerSuit === suit
                    ? "border-brass-400 bg-brass-500 text-ink-950"
                    : "border-wood-700 bg-wood-900 text-ivory-200 hover:border-wood-700/90"
                }`}
              >
                {SUIT_LABELS[suit]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
          {MUS_FACE_VALUES.map((faceValue) => {
            const cardId: CardId = `${pickerSuit}_${faceValue}`;
            const ownerSeat = dealtOwnerByCard.get(cardId);
            const isCurrentSlot =
              hand.hands[selectedSlot.seat][selectedSlot.slot].id === cardId;

            return (
              <button
                key={cardId}
                type="button"
                onClick={() =>
                  onReplaceCard(selectedSlot.seat, selectedSlot.slot, cardId)
                }
                title={
                  ownerSeat !== undefined
                    ? `En mano de ${getSeatDisplayName(lobby, ownerSeat)} (se intercambiará)`
                    : "En el mazo / descartes"
                }
                className={`relative flex flex-col items-center rounded-[var(--radius-tight)] border p-1 transition-colors cursor-pointer ${
                  isCurrentSlot
                    ? "border-terracotta-400 bg-terracotta-600/25"
                    : ownerSeat !== undefined
                      ? "border-brass-400/45 bg-wood-900/90 hover:border-brass-400"
                      : "border-wood-700 bg-wood-900 hover:border-ivory-300/60"
                }`}
              >
                <img
                  src={getCardImageUrl(cardId)}
                  alt={`${formatFaceLabel(faceValue)} de ${SUIT_LABELS[pickerSuit]}`}
                  className="aspect-[207/318] w-full rounded-[2px] object-contain"
                />
                <span className="mt-0.5 text-[10px] font-semibold text-ivory-200 tabular-nums">
                  {faceValue}
                </span>
                {ownerSeat !== undefined && (
                  <span className="absolute top-0.5 right-0.5 rounded-[3px] bg-wood-950/90 px-1 text-[9px] font-bold text-brass-300 tabular-nums">
                    J{ownerSeat + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </WoodInsetWell>
    </div>
  );
}
