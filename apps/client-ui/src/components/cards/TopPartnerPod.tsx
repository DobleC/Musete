import {
  getTeamOfSeat,
  type Card,
  type PhysicalSeatAmarracos,
  type SeatIndex,
} from "@musete/mus-engine";
import type { PublicSeatStatus, SeatOccupant } from "@musete/shared-protocol";
import { WifiOff } from "lucide-react";
import { AutomataSeatIcon, ManoCrownIcon, PostreCupcakeIcon } from "../icons/MusIcons.js";
import { RivalCardBackFan } from "../table/RivalCardBackFan.js";
import {
  TableCoinCluster,
  type TableCoinDensity,
} from "../table/TableCoinCluster.js";
import { SeatVoiceBubble } from "../table/SeatVoiceBubble.js";
import {
  getPostreSeat,
  type SpeechDescriptor,
} from "../table/table-helpers.js";

export interface TopPartnerPodProps {
  readonly seat: SeatIndex;
  readonly occupant: SeatOccupant | undefined;
  readonly isActiveTurn: boolean;
  readonly manoSeat: SeatIndex | null;
  readonly seatStatus: PublicSeatStatus;
  readonly displayCardCount?: number | undefined;
  readonly seatAmarracos?: PhysicalSeatAmarracos | undefined;
  readonly coinDensity?: TableCoinDensity | undefined;
  readonly revealedCards: readonly Card[] | null;
  readonly paresDeclared: boolean | null;
  readonly juegoDeclared: boolean | null;
  readonly speech?: SpeechDescriptor | null | undefined;
  readonly speechBubbleText?: string | null | undefined;
}

/**
 * Asiento superior compacto del compañero (frente al jugador) en Portrait y
 * Landscape compacto. Su bocadillo de voz flota en absolute sin desplazar el paño.
 */
export function TopPartnerPod({
  seat,
  occupant,
  isActiveTurn,
  manoSeat,
  seatStatus,
  displayCardCount,
  seatAmarracos,
  coinDensity = "pod",
  revealedCards,
  paresDeclared,
  juegoDeclared,
  speech,
  speechBubbleText,
}: TopPartnerPodProps) {
  const team = getTeamOfSeat(seat);
  const isMano = manoSeat === seat;
  const isPostre = manoSeat !== null && getPostreSeat(manoSeat) === seat;
  const isBot = occupant?.kind === "BOT";
  const isDisconnected = occupant?.kind === "HUMAN" && !occupant.connected;

  const displayName =
    occupant && occupant.kind !== "EMPTY"
      ? occupant.displayName
      : `Asiento ${seat + 1}`;

  const accentText = team === "TEAM_A" ? "text-brass-300" : "text-silver-300";
  const borderClass = isActiveTurn
    ? "border-brass-400 bg-wood-900 ring-2 ring-brass-400/65"
    : "border-wood-700/80 bg-wood-900/92";

  const declarations: string[] = [];
  if (paresDeclared !== null) {
    declarations.push(`Pares: ${paresDeclared ? "Sí" : "No"}`);
  }
  if (juegoDeclared !== null) {
    declarations.push(`Juego: ${juegoDeclared ? "Sí" : "No"}`);
  }

  const resolvedSpeech: SpeechDescriptor | null =
    speech ??
    (speechBubbleText
      ? { text: speechBubbleText, tone: "ivory", key: `${seat}-${speechBubbleText}` }
      : null);

  return (
    <div
      data-testid="seat-slot-top"
      className="relative z-20 flex shrink-0 flex-col items-center gap-0.5"
    >
      <div
        data-testid={`table-seat-${seat}`}
        className={`relative flex max-w-full items-center gap-2 rounded-[var(--radius-surface)] border px-2.5 transition-colors duration-150 ${
          coinDensity === "landscape" ? "py-1" : "py-1.5"
        } ${borderClass}`}
      >
        <div className="min-w-0 text-left">
          <div className="flex items-center gap-1.5">
            {isBot && (
              <AutomataSeatIcon size={13} className={`shrink-0 ${accentText}`} />
            )}
            <span className={`max-w-36 truncate text-xs font-bold leading-tight ${accentText}`}>
              {displayName}
            </span>
            {isDisconnected && (
              <WifiOff
                className="h-3.5 w-3.5 shrink-0 text-terracotta-400"
                aria-label="Desconectado"
              />
            )}
          </div>

          <div className="mt-0.5 flex max-w-full items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold leading-tight text-ivory-300 tabular-nums">
            <span className={`shrink-0 ${accentText}`}>Compañero</span>
            {isMano && (
              <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-brass-300/65 bg-brass-500/20 px-1 py-0.5 font-bold leading-none text-ivory-100">
                <ManoCrownIcon size={10} className="block text-brass-300" />
                <span className="translate-y-[0.5px] leading-none">Mano</span>
              </span>
            )}
            {isPostre && (
              <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-wood-700 bg-wood-800 px-1 py-0.5 leading-none text-ivory-200">
                <PostreCupcakeIcon size={10} className="block text-ivory-300" />
                <span className="translate-y-[0.5px] leading-none">Postre</span>
              </span>
            )}
            {seatStatus.pendingDiscardCount !== null && (
              <span className="shrink-0 text-ivory-200">
                · D·{seatStatus.pendingDiscardCount}
              </span>
            )}
          </div>

          {declarations.length > 0 && (
            <div
              data-testid={`seat-declarations-${seat}`}
              className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold leading-tight text-ivory-200 tabular-nums"
            >
              {declarations.map((text) => (
                <span key={text} className="shrink-0">
                  {text}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="shrink-0">
          <RivalCardBackFan
            cardCount={displayCardCount ?? seatStatus.cardCount}
            revealedCards={revealedCards}
            seatIndex={seat}
            compact
          />
        </div>

        <SeatVoiceBubble
          seat={seat}
          speech={resolvedSpeech}
          placement="below-right"
          compact
        />
      </div>

      {seatAmarracos && (
        <TableCoinCluster
          seatAmarracos={seatAmarracos}
          placement="below-seat"
          density={coinDensity}
          edgeOrigin="top"
        />
      )}
    </div>
  );
}
