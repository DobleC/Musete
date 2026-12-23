import type { Card, CardId } from "@musete/mus-engine";
import { SpanishCard, type SpanishCardSize } from "./SpanishCard.js";

export type HandDensity = "portrait" | "landscape" | "desktop";

export interface PlayerHandFanProps {
  readonly cards: readonly Card[];
  readonly handNumber: number;
  readonly canSelectDiscards: boolean;
  readonly allowZeroDiscard?: boolean | undefined;
  readonly selectedCardIds: readonly CardId[];
  readonly pendingSubmittedCardIds: readonly CardId[] | null;
  readonly concealedSlots?: readonly boolean[] | undefined;
  readonly faceDownSlots?: readonly boolean[] | undefined;
  readonly isDiscardPhase?: boolean | undefined;
  readonly onToggleCard: (cardId: CardId) => void;
  readonly density?: HandDensity;
}

const FAN_ROTATIONS = [-3.5, -1.2, 1.2, 3.5] as const;

export function PlayerHandFan({
  cards,
  handNumber,
  canSelectDiscards,
  allowZeroDiscard = false,
  selectedCardIds,
  pendingSubmittedCardIds,
  concealedSlots,
  faceDownSlots,
  isDiscardPhase = false,
  onToggleCard,
  density = "desktop",
}: PlayerHandFanProps) {
  const activeSelection = pendingSubmittedCardIds ?? selectedCardIds;

  const cardSize: SpanishCardSize =
    density === "portrait"
      ? "hand-mobile"
      : density === "landscape"
        ? "hand-landscape"
        : "lg";

  const rowSpacingClass =
    density === "portrait"
      ? "-space-x-1.5 pt-3"
      : density === "landscape"
        ? "gap-1.5 pt-2"
        : "gap-3 pt-3.5";

  let helperMessage = "";
  let helperColor = "text-ivory-300";

  if (canSelectDiscards) {
    helperMessage = `Toca de ${allowZeroDiscard ? 0 : 1} a 4 cartas para descartar (${selectedCardIds.length} elegidas)`;
    helperColor = "text-brass-300";
  } else if (pendingSubmittedCardIds !== null) {
    helperMessage = `Descarte listo (${pendingSubmittedCardIds.length}) · esperando al resto`;
    helperColor = "text-sage-300";
  }

  return (
    <div
      data-testid="player-hand-fan"
      className="flex flex-col items-center"
    >
      <div className={`flex items-center justify-center ${rowSpacingClass}`}>
        {cards.map((card, index) => {
          const discardedNow =
            isDiscardPhase && Boolean(pendingSubmittedCardIds?.includes(card.id));
          const isConcealed = Boolean(concealedSlots?.[index]) || discardedNow;
          const isFaceDown = !isConcealed && Boolean(faceDownSlots?.[index]);
          const isSelected = !isConcealed && !isFaceDown && activeSelection.includes(card.id);
          const rotationDeg =
            density === "landscape" ? 0 : (FAN_ROTATIONS[index] ?? 0);

          return (
            <SpanishCard
              key={`${handNumber}-${index}-${card.id}`}
              cardId={card.id}
              size={cardSize}
              selected={isSelected}
              concealed={isConcealed}
              faceDown={isFaceDown}
              flipDelaySec={index * 0.04}
              disabled={!canSelectDiscards || isConcealed || isFaceDown}
              rotationDeg={rotationDeg}
              testId={`my-hand-card-${card.id}`}
              onSelect={() => {
                if (canSelectDiscards && !isConcealed && !isFaceDown) {
                  onToggleCard(card.id);
                }
              }}
            />
          );
        })}
      </div>

      {density !== "landscape" && (
        <div
          aria-live="polite"
          className={`mt-1 flex h-4 items-center justify-center text-center font-semibold leading-none tabular-nums ${
            density === "desktop" ? "text-xs" : "text-[11px]"
          } ${helperColor}`}
        >
          {helperMessage}
        </div>
      )}
    </div>
  );
}
