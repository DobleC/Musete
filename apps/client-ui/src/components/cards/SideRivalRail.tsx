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

export interface SideRivalRailProps {
  readonly side: "left" | "right";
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
 * Flanco lateral ultracompacto (76px-84px) para los rivales izquierdo y derecho
 * en orientación vertical móvil. Bocadillo posicionado en absolute para cero saltos.
 */
export function SideRivalRail({
  side,
  seat,
  occupant,
  isActiveTurn,
  manoSeat,
  seatStatus,
  displayCardCount,
  seatAmarracos,
  coinDensity = "rail",
  revealedCards,
  paresDeclared,
  juegoDeclared,
  speech,
  speechBubbleText,
}: SideRivalRailProps) {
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
    : "border-wood-700/80 bg-wood-900/90";

  const shortTags: string[] = [];
  if (seatStatus.pendingDiscardCount !== null) {
    shortTags.push(`D·${seatStatus.pendingDiscardCount}`);
  }
  if (paresDeclared !== null) {
    shortTags.push(`P·${paresDeclared ? "Sí" : "No"}`);
  }
  if (juegoDeclared !== null) {
    shortTags.push(`J·${juegoDeclared ? "Sí" : "No"}`);
  }

  const resolvedSpeech: SpeechDescriptor | null =
    speech ??
    (speechBubbleText
      ? { text: speechBubbleText, tone: "ivory", key: `${seat}-${speechBubbleText}` }
      : null);

  return (
    <div
      data-testid={`seat-slot-${side}`}
      className="relative flex min-w-0 w-full flex-col items-center justify-center gap-0.5"
    >
      <div
        data-testid={`table-seat-${seat}`}
        className={`relative flex min-w-0 w-full flex-col items-center rounded-[var(--radius-inset)] border px-1.5 text-center transition-colors duration-150 ${
          coinDensity === "landscape" ? "gap-0.5 py-1" : "gap-1 py-1.5"
        } ${borderClass}`}
      >
        <div className="flex w-full items-center justify-center gap-1">
          {isBot && (
            <AutomataSeatIcon size={11} className={`shrink-0 ${accentText}`} />
          )}
          <span className={`truncate text-[11px] font-bold leading-tight ${accentText}`}>
            {displayName}
          </span>
          {isDisconnected && (
            <WifiOff
              className="h-3 w-3 shrink-0 text-terracotta-400"
              aria-label="Desconectado"
            />
          )}
        </div>

        <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-ivory-300 tabular-nums">
          <span className={accentText}>#{seat + 1}</span>
          {isMano && (
            <span
              title="Mano"
              className="inline-flex items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-brass-300/65 bg-brass-500/20 px-1 py-0.5 text-[9px] font-bold leading-none text-ivory-100"
            >
              <ManoCrownIcon size={10} className="block text-brass-300" />
              <span className="translate-y-[0.5px] leading-none">M</span>
            </span>
          )}
          {isPostre && (
            <span
              title="Postre"
              className="inline-flex items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-wood-700 bg-wood-800 px-1 py-0.5 text-[9px] font-semibold leading-none text-ivory-200"
            >
              <PostreCupcakeIcon size={10} className="block text-ivory-300" />
              <span className="translate-y-[0.5px] leading-none">P</span>
            </span>
          )}
        </div>

        <div className="py-0.5">
          <RivalCardBackFan
            cardCount={displayCardCount ?? seatStatus.cardCount}
            revealedCards={revealedCards}
            seatIndex={seat}
            compact
          />
        </div>

        {shortTags.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-1 text-[9px] font-semibold leading-none text-ivory-200 tabular-nums">
            {shortTags.map((tag) => (
              <span key={tag} className="text-ivory-300">
                {tag}
              </span>
            ))}
          </div>
        )}

        <SeatVoiceBubble
          seat={seat}
          speech={resolvedSpeech}
          placement="above"
          compact
        />
      </div>

      {seatAmarracos && (
        <TableCoinCluster
          seatAmarracos={seatAmarracos}
          placement="below-seat"
          density={coinDensity}
          edgeOrigin={side}
        />
      )}
    </div>
  );
}
