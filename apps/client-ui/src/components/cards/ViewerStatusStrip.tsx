import { getTeamOfSeat, type SeatIndex } from "@musete/mus-engine";
import { ManoCrownIcon, PostreCupcakeIcon } from "../icons/MusIcons.js";
import { SeatVoiceBubble } from "../table/SeatVoiceBubble.js";
import type { SpeechDescriptor } from "../table/table-helpers.js";

export interface ViewerStatusStripProps {
  readonly viewerSeat: SeatIndex;
  readonly displayName: string;
  readonly isMano: boolean;
  readonly isPostre: boolean;
  readonly musCorridoActive?: boolean | undefined;
  readonly paresDeclared?: boolean | null;
  readonly juegoDeclared?: boolean | null;
  readonly speech?: SpeechDescriptor | null | undefined;
  readonly speechBubbleText?: string | null | undefined;
  readonly compact?: boolean;
}

/**
 * Tira compacta de estado propio en Portrait y Landscape, con las declaraciones
 * de Pares y Juego colocadas debajo del nombre y bocadillo flotante en absolute.
 */
export function ViewerStatusStrip({
  viewerSeat,
  displayName,
  isMano,
  isPostre,
  musCorridoActive = false,
  paresDeclared = null,
  juegoDeclared = null,
  speech,
  speechBubbleText,
  compact = false,
}: ViewerStatusStripProps) {
  const team = getTeamOfSeat(viewerSeat);
  const nameColorClass = team === "TEAM_A" ? "text-brass-300" : "text-silver-300";
  const resolvedSpeech: SpeechDescriptor | null =
    speech ??
    (speechBubbleText
      ? {
          text: speechBubbleText,
          tone: "ivory",
          key: `${viewerSeat}-${speechBubbleText}`,
        }
      : null);

  const declarations: string[] = [];
  if (paresDeclared !== null) {
    declarations.push(`Pares: ${paresDeclared ? "Sí" : "No"}`);
  }
  if (juegoDeclared !== null) {
    declarations.push(`Juego: ${juegoDeclared ? "Sí" : "No"}`);
  }

  return (
    <div
      data-testid={`table-seat-${viewerSeat}`}
      className={`relative flex min-w-0 max-w-full shrink-0 flex-col items-center justify-center rounded-[var(--radius-tight)] border border-wood-700/80 bg-wood-900/90 font-semibold text-ivory-200 tabular-nums ${
        compact
          ? "min-h-[20px] px-2 py-0.5 text-[10px]"
          : "min-h-[22px] px-2.5 py-0.5 text-[11px]"
      }`}
    >
      <SeatVoiceBubble
        seat={viewerSeat}
        speech={resolvedSpeech}
        placement="above"
        compact
      />

      <div className="flex min-w-0 max-w-full items-center gap-1.5 overflow-hidden whitespace-nowrap leading-tight">
        <span className={`max-w-28 truncate font-bold ${nameColorClass}`}>
          {displayName}
        </span>
        {!musCorridoActive && isMano && (
          <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-brass-300/65 bg-brass-500/20 px-1 py-0.5 font-bold leading-none text-ivory-100">
            <ManoCrownIcon size={compact ? 10 : 11} className="block text-brass-300" />
            <span className="translate-y-[0.5px] leading-none">Mano</span>
          </span>
        )}
        {!musCorridoActive && isPostre && (
          <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[var(--radius-tight)] border border-wood-700 bg-wood-800 px-1 py-0.5 font-semibold leading-none text-ivory-200">
            <PostreCupcakeIcon size={compact ? 10 : 11} className="block text-ivory-300" />
            <span className="translate-y-[0.5px] leading-none">Postre</span>
          </span>
        )}
      </div>

      {declarations.length > 0 && (
        <div
          data-testid={`seat-declarations-${viewerSeat}`}
          className={`mt-0.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-semibold leading-none text-ivory-200 ${
            compact ? "text-[9px]" : "text-[10px]"
          }`}
        >
          {declarations.map((text) => (
            <span key={text} className="shrink-0">
              {text}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
