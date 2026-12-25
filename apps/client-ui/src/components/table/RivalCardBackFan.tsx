import type { Card } from "@musete/mus-engine";
import { SpanishCard } from "./SpanishCard.js";

export interface RivalCardBackFanProps {
  readonly cardCount: number;
  readonly revealedCards?: readonly Card[] | null;
  readonly seatIndex: number;
  readonly compact?: boolean;
}

const RIVAL_ROTATIONS = [-4, -1.3, 1.3, 4] as const;

export function RivalCardBackFan({
  cardCount,
  revealedCards = null,
  seatIndex,
  compact = false,
}: RivalCardBackFanProps) {
  const cardSize = compact ? "2xs" : "xs";
  const minHeightClass = compact
    ? "min-h-[34px]"
    : "min-h-[68px] sm:min-h-[84px] lg:min-h-[94px]";

  if (revealedCards && revealedCards.length > 0) {
    return (
      <div
        data-testid={`rival-hand-revealed-${seatIndex}`}
        className={`flex items-center justify-center ${minHeightClass} ${
          compact ? "-space-x-2" : "-space-x-2 sm:-space-x-2"
        }`}
      >
        {revealedCards.map((card, idx) => (
          <SpanishCard
            key={`rev-${seatIndex}-${card.id}-${idx}`}
            cardId={card.id}
            size={cardSize}
            disabled
            flipDelaySec={0.04 + idx * 0.045}
            rotationDeg={RIVAL_ROTATIONS[idx] ?? 0}
            testId={`rival-card-${seatIndex}-${idx}`}
          />
        ))}
      </div>
    );
  }

  const safeCount = Math.max(0, Math.min(4, cardCount));

  return (
    <div
      data-testid={`rival-hand-hidden-${seatIndex}`}
      className={`flex items-center justify-center ${minHeightClass} ${
        compact ? "-space-x-2.5" : "-space-x-3 lg:-space-x-3.5"
      }`}
    >
      {Array.from({ length: safeCount }).map((_, idx) => (
        <SpanishCard
          key={`back-${seatIndex}-${idx}`}
          cardId="reverso"
          size={cardSize}
          disabled
          rotationDeg={RIVAL_ROTATIONS[idx] ?? 0}
          testId={`rival-card-back-${seatIndex}-${idx}`}
        />
      ))}
    </div>
  );
}
