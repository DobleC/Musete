import { getTeamOfSeat, type SeatIndex } from "@musete/mus-engine";
import type { PublicSeatStatus, SeatOccupant } from "@musete/shared-protocol";
import { User, WifiOff } from "lucide-react";
import { AutomataSeatIcon, ManoCrownIcon, PostreCupcakeIcon } from "../icons/MusIcons.js";
import { SeatVoiceBubble } from "./SeatVoiceBubble.js";
import {
  formatBotProfileLabel,
  getPostreSeat,
  type SpeechDescriptor,
} from "./table-helpers.js";

export interface TableSeatAvatarProps {
  readonly seat: SeatIndex;
  readonly occupant: SeatOccupant | undefined;
  readonly isViewer: boolean;
  readonly isPartner?: boolean | undefined;
  readonly isActiveTurn: boolean;
  readonly manoSeat: SeatIndex | null;
  readonly seatStatus: PublicSeatStatus | null;
  readonly paresDeclared: boolean | null;
  readonly juegoDeclared: boolean | null;
  readonly speech?: SpeechDescriptor | null | undefined;
  readonly speechBubbleText?: string | null | undefined;
  readonly compact?: boolean;
}

export function TableSeatAvatar({
  seat,
  occupant,
  isViewer,
  isPartner = false,
  isActiveTurn,
  manoSeat,
  seatStatus,
  paresDeclared,
  juegoDeclared,
  speech,
  speechBubbleText,
  compact = false,
}: TableSeatAvatarProps) {
  const team = getTeamOfSeat(seat);
  const isMano = manoSeat === seat;
  const isPostre = manoSeat !== null && getPostreSeat(manoSeat) === seat;

  const displayName =
    occupant && occupant.kind !== "EMPTY"
      ? occupant.displayName
      : `Asiento ${seat + 1}`;
  const isBot = occupant?.kind === "BOT";
  const isDisconnected = occupant?.kind === "HUMAN" && !occupant.connected;

  const borderClass = isActiveTurn
    ? "border-brass-400 bg-wood-900 ring-2 ring-brass-400/65 shadow-[var(--shadow-frame)]"
    : team === "TEAM_A"
      ? "border-brass-400/35 bg-wood-900/95"
      : "border-silver-300/35 bg-wood-900/95";

  const teamAccent =
    team === "TEAM_A"
      ? "bg-wood-800 text-brass-300 border-brass-400/35"
      : "bg-wood-800 text-silver-300 border-silver-300/35";
  const nameColorClass = team === "TEAM_A" ? "text-brass-300" : "text-silver-300";

  const declarations: string[] = [];
  if (
    seatStatus?.pendingDiscardCount !== null &&
    seatStatus?.pendingDiscardCount !== undefined
  ) {
    declarations.push(`Descarta ${seatStatus.pendingDiscardCount}`);
  }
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
      data-testid={`table-seat-${seat}`}
      className={`relative flex flex-col items-center rounded-[var(--radius-surface)] border transition-colors duration-150 ${borderClass} ${
        compact ? "gap-0.5 px-2.5 py-1 text-xs" : "gap-1 px-3 py-1.5 text-sm"
      }`}
    >
      <SeatVoiceBubble seat={seat} speech={resolvedSpeech} placement="above" />

      <div className="flex items-center gap-2">
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${teamAccent}`}
        >
          {isBot ? <AutomataSeatIcon size={14} /> : <User className="h-3.5 w-3.5" />}
        </span>

        <div className="min-w-0 text-left">
          <div className="flex items-center gap-1.5">
            <span className={`max-w-32 truncate font-bold lg:text-[13px] ${nameColorClass}`}>
              {displayName}
            </span>
            {isViewer && (
              <span className="rounded-[var(--radius-tight)] border border-sage-300/35 bg-wood-800 px-1.5 py-px text-[11px] font-semibold text-sage-300">
                Tú
              </span>
            )}
            {isDisconnected && (
              <span
                title="Desconectado temporalmente"
                className="text-terracotta-400"
              >
                <WifiOff className="h-3.5 w-3.5" />
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ivory-300 tabular-nums">
            <span>
              {isPartner
                ? "Compañero"
                : isBot && occupant.botProfile
                  ? formatBotProfileLabel(occupant.botProfile)
                  : `Asiento ${seat + 1}`}
            </span>
            {isMano && (
              <span className="inline-flex items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-brass-300/65 bg-brass-500/20 px-1 py-0.5 font-bold leading-none text-ivory-100">
                <ManoCrownIcon size={11} className="block text-brass-300" />
                <span className="translate-y-[0.5px] leading-none">Mano</span>
              </span>
            )}
            {isPostre && (
              <span className="inline-flex items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-wood-700 bg-wood-800 px-1 py-0.5 font-semibold leading-none text-ivory-200">
                <PostreCupcakeIcon size={11} className="block text-ivory-300" />
                <span className="translate-y-[0.5px] leading-none">Postre</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {declarations.length > 0 && (
        <div
          data-testid={`seat-declarations-${seat}`}
          className="flex flex-wrap items-center justify-center gap-1.5 border-t border-wood-700/60 pt-1 text-[11px] font-semibold text-ivory-200 tabular-nums"
        >
          {declarations.map((text) => (
            <span
              key={text}
              className="rounded-[var(--radius-tight)] bg-wood-800 px-1.5 py-px"
            >
              {text}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
