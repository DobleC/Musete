import {
  detectCastizoHandBadge,
  evaluateHandPoints,
  evaluatePares,
  getEffectiveRank,
  getTeamOfSeat,
  SEATS,
  type PlayerHand,
  type RoomRulesConfig,
  type SeatIndex,
  type SeatMap,
} from "@musete/mus-engine";
import type { LobbyState } from "@musete/shared-protocol";
import { useUiPreferencesStore } from "../../store/use-ui-preferences-store.js";
import { ManoCrownIcon, PostreCupcakeIcon } from "../icons/MusIcons.js";
import { SpanishCard } from "./SpanishCard.js";
import { getPostreSeat, getSeatDisplayName } from "./table-helpers.js";

export interface ShowdownRevealedHandsGridProps {
  readonly revealedHands: SeatMap<PlayerHand>;
  readonly lobby: LobbyState | null;
  readonly manoSeat: SeatIndex;
  readonly config: RoomRulesConfig;
}

const PORTRAIT_PAIR_ORDER_CLASS: Readonly<Record<SeatIndex, string>> = {
  0: "order-1 sm:order-none",
  2: "order-2 sm:order-none",
  1: "order-3 sm:order-none",
  3: "order-4 sm:order-none",
};

export function buildHandBreakdownItems(
  hand: PlayerHand,
  config: RoomRulesConfig
): string[] {
  let reyes = 0;
  let pitos = 0;

  for (const card of hand) {
    const rank = getEffectiveRank(card, config.deckMode);
    if (rank === 12) reyes += 1;
    else if (rank === 1) pitos += 1;
  }

  const items: string[] = [];
  if (reyes > 0) {
    items.push(`Reyes: ${reyes}`);
  }
  if (pitos > 0) {
    items.push(`Pitos: ${pitos}`);
  }

  const paresEval = evaluatePares(hand, config.deckMode);
  if (paresEval.category === "PAR") {
    items.push("Pares: Par");
  } else if (paresEval.category === "MEDIAS") {
    items.push("Pares: Medias");
  } else if (paresEval.category === "DUPLES") {
    items.push("Pares: Duples");
  }

  const pointsEval = evaluateHandPoints(hand, config);
  if (pointsEval.hasJuego) {
    items.push(`Juego: ${pointsEval.sum}`);
  } else {
    items.push(`Punto: ${pointsEval.sum}`);
  }

  return items;
}

/**
 * Rejilla de las 4 manos descubiertas sobre el paño en el acta de recuento,
 * rotulando discretamente las jugadas clásicas con nombre propio (Tembleque)
 * y el conteo opcional de reyes, pitos, pares y juego/punto en la fila inferior.
 */
export function ShowdownRevealedHandsGrid({
  revealedHands,
  lobby,
  manoSeat,
  config,
}: ShowdownRevealedHandsGridProps) {
  const showHandPoints = useUiPreferencesStore((s) => s.showHandPoints);

  return (
    <section aria-label="Cartas descubiertas">
      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ivory-300 lg:mb-2 lg:text-sm">
        <span>Naipes descubiertos sobre el paño</span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-2.5 lg:gap-3.5">
        {SEATS.map((seat) => {
          const cards = revealedHands[seat];
          if (!cards) return null;
          const team = getTeamOfSeat(seat);
          const isMano = seat === manoSeat;
          const isPostre = getPostreSeat(manoSeat) === seat;
          const handBadge = detectCastizoHandBadge(cards, config);
          const breakdownItems = buildHandBreakdownItems(cards, config);
          const badgeToneClass =
            team === "TEAM_A"
              ? "border-brass-400/50 bg-wood-900 text-brass-300"
              : "border-silver-300/45 bg-wood-900 text-silver-300";

          return (
            <div
              key={seat}
              data-testid={`showdown-hand-seat-${seat}`}
              className={`flex min-w-0 flex-col justify-between gap-2 rounded-[var(--radius-inset)] border p-2.5 sm:p-2 lg:gap-2.5 lg:p-3.5 ${
                isMano
                  ? "border-brass-300/80 bg-wood-800 shadow-[var(--shadow-card)]"
                  : "border-wood-700/75 bg-wood-800/90"
              } ${PORTRAIT_PAIR_ORDER_CLASS[seat]}`}
            >
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex min-w-0 items-center justify-between gap-1 text-[11px] lg:text-sm">
                  <span
                    className={`truncate font-bold ${
                      team === "TEAM_A" ? "text-brass-300" : "text-silver-300"
                    }`}
                  >
                    {getSeatDisplayName(lobby, seat)} · #{seat + 1}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    {handBadge && (
                      <span
                        data-testid={`showdown-hand-badge-${seat}`}
                        title={handBadge.subtitle}
                        className={`max-w-[140px] truncate rounded-[var(--radius-tight)] border px-1.5 py-px text-[10px] font-bold leading-tight lg:max-w-[180px] lg:px-2 lg:py-0.5 lg:text-xs ${badgeToneClass}`}
                      >
                        {handBadge.label}
                      </span>
                    )}
                    {isMano && (
                      <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-brass-300/75 bg-brass-500/20 px-1 py-0.5 text-[9px] font-bold leading-none text-ivory-100 lg:px-1.5 lg:text-xs">
                        <ManoCrownIcon size={11} className="block text-brass-300" />
                        <span className="translate-y-[0.5px] leading-none">M</span>
                      </span>
                    )}
                    {isPostre && (
                      <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-wood-700 bg-wood-900 px-1 py-0.5 text-[9px] font-semibold leading-none text-ivory-200 lg:px-1.5 lg:text-xs">
                        <PostreCupcakeIcon size={11} className="block text-ivory-300" />
                        <span className="translate-y-[0.5px] leading-none">P</span>
                      </span>
                    )}
                  </div>
                </div>

                {showHandPoints && (
                  <div
                    data-testid={`showdown-hand-points-${seat}`}
                    className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] font-semibold leading-tight text-ivory-200 tabular-nums lg:text-xs"
                  >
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
                )}
              </div>

              <div className="flex items-center justify-center gap-1.5 py-0.5 lg:gap-2.5 lg:py-1">
                {cards.map((card, idx) => (
                  <SpanishCard
                    key={`${seat}-${card.id}-${idx}`}
                    cardId={card.id}
                    size="showdown"
                    disabled
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
