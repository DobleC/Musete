import { useEffect, useState } from "react";
import {
  DEFAULT_ROOM_RULES,
  getValidSignalsForHand,
  type EngineDomainEvent,
  type PlayerHand,
  type RoomRulesConfig,
  type SeatIndex,
  type SignalCode,
  type SignalsMode,
} from "@musete/mus-engine";
import type { LobbyState, ProjectedSignalView } from "@musete/shared-protocol";
import { Eye, X } from "lucide-react";
import { TactileButton } from "../ui/SurfacePrimitives.js";
import {
  SIGNAL_CATALOG,
  formatSignalLabel,
  getSeatDisplayName,
} from "./table-helpers.js";

export const SIGNAL_BANNER_AUTO_DISMISS_MS = 3800;

export interface FloatingSignalsTriggerProps {
  readonly signalsMode: SignalsMode;
  readonly signalsProhibited?: boolean | undefined;
  readonly isOpen: boolean;
  readonly onOpen: () => void;
}

/**
 * Disparador flotante compacto (>= 44x44px) en la esquina superior izquierda del tapete,
 * simétrico al menú flotante de 3 puntos sin desplazar ni montar elementos.
 */
export function FloatingSignalsTrigger({
  signalsMode,
  signalsProhibited = false,
  isOpen,
  onOpen,
}: FloatingSignalsTriggerProps) {
  if (signalsMode !== "DIGITAL_TACTIL" || signalsProhibited) {
    return null;
  }

  return (
    <button
      type="button"
      aria-label="Pasar seña al compañero"
      aria-expanded={isOpen}
      onClick={onOpen}
      className="absolute top-2 left-2 z-30 inline-flex h-11 min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-brass-400/50 bg-wood-900/92 px-2.5 text-xs font-bold text-brass-300 shadow-[var(--shadow-card)] transition-colors duration-150 hover:bg-wood-800 sm:px-3 lg:top-3 lg:left-3 lg:text-sm cursor-pointer"
    >
      <Eye className="h-4 w-4 shrink-0 text-brass-400" />
      <span className="hidden sm:inline">Señas</span>
    </button>
  );
}

export interface TactileSignalsDrawerProps {
  readonly signalsMode: SignalsMode;
  readonly signalsProhibited?: boolean | undefined;
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly viewerSeat: SeatIndex;
  readonly myHand?: PlayerHand | undefined;
  readonly config?: RoomRulesConfig | undefined;
  readonly cardsRevealed?: boolean | undefined;
  readonly visibleSignal: ProjectedSignalView | null;
  readonly recentEvents?: readonly EngineDomainEvent[] | undefined;
  readonly lobby: LobbyState | null;
  readonly onEmitSignal: (signal: SignalCode) => void;
  readonly onInterceptSignal: () => void;
}

/**
 * Superposición de alerta de seña en vuelo («Cazar seña») con auto-ocultación
 * tras `SIGNAL_BANNER_AUTO_DISMISS_MS` y cajón inferior (Bottom Sheet) para emitir señas.
 */
export function TactileSignalsDrawer({
  signalsMode,
  signalsProhibited = false,
  isOpen,
  onClose,
  viewerSeat,
  myHand,
  config = DEFAULT_ROOM_RULES,
  cardsRevealed = true,
  visibleSignal,
  recentEvents = [],
  lobby,
  onEmitSignal,
  onInterceptSignal,
}: TactileSignalsDrawerProps) {
  const [bannerEpoch, setBannerEpoch] = useState(0);
  const [dismissedKey, setDismissedKey] = useState<string>("");

  const hasFreshSignalEvent = recentEvents.some(
    (ev) => ev.type === "SIGNAL_EMITTED" || ev.type === "SIGNAL_INTERCEPTED"
  );

  useEffect(() => {
    if (hasFreshSignalEvent) {
      setBannerEpoch((prev) => prev + 1);
      setDismissedKey("");
    }
  }, [recentEvents, hasFreshSignalEvent]);

  const signalIdentityKey = visibleSignal
    ? `${bannerEpoch}-${visibleSignal.fromSeat}-${visibleSignal.signal ?? "hidden"}-${visibleSignal.interceptedBySeat ?? "none"}-${visibleSignal.canIntercept ? "1" : "0"}`
    : "";

  const isBannerVisible =
    visibleSignal !== null &&
    signalIdentityKey !== "" &&
    dismissedKey !== signalIdentityKey;

  useEffect(() => {
    if (!isBannerVisible || !signalIdentityKey) return undefined;
    const timer = setTimeout(() => {
      setDismissedKey(signalIdentityKey);
    }, SIGNAL_BANNER_AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [isBannerVisible, signalIdentityKey]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (ev: KeyboardEvent): void => {
      if (ev.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (signalsMode !== "DIGITAL_TACTIL") {
    return null;
  }

  const allowedSignals =
    myHand !== undefined
      ? new Set<SignalCode>(
          cardsRevealed ? getValidSignalsForHand(myHand, config) : []
        )
      : null;

  return (
    <div data-testid="tactile-signals-panel" className="contents">
      {isBannerVisible && visibleSignal && (
        <div
          data-testid="active-signal-banner"
          role="status"
          aria-live="polite"
          className="fixed top-2 right-14 left-14 z-40 mx-auto flex max-w-md flex-wrap items-center justify-between gap-2 rounded-[var(--radius-surface)] border border-brass-400/65 bg-wood-900/98 px-3 py-1.5 text-xs shadow-[var(--shadow-card-lifted)]"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Eye className="h-4 w-4 shrink-0 text-brass-400" />
            {visibleSignal.signal ? (
              <span className="font-bold text-ivory-100">
                {visibleSignal.fromSeat === viewerSeat
                  ? `Seña enviada: ${formatSignalLabel(visibleSignal.signal)}`
                  : `${getSeatDisplayName(lobby, visibleSignal.fromSeat)} marca: ${formatSignalLabel(visibleSignal.signal)}`}
              </span>
            ) : (
              <span className="font-bold text-brass-300">
                {getSeatDisplayName(lobby, visibleSignal.fromSeat)} ha pasado una
                seña a su pareja
              </span>
            )}
          </div>

          {visibleSignal.interceptedBySeat !== null && (
            <span className="rounded-[var(--radius-tight)] border border-terracotta-400/45 bg-terracotta-600/20 px-2 py-0.5 text-[11px] font-bold text-terracotta-400">
              Cazada por {getSeatDisplayName(lobby, visibleSignal.interceptedBySeat)}
            </span>
          )}

          {visibleSignal.canIntercept && (
            <TactileButton
              variant="terracotta"
              size="md"
              onClick={onInterceptSignal}
              className="px-3 text-xs"
            >
              Cazar seña
            </TactileButton>
          )}
        </div>
      )}

      {isOpen && !signalsProhibited && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pasar seña al compañero"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-wood-950/80 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[var(--radius-shell)] border-t border-wood-700 bg-wood-panel text-ivory-100 shadow-[var(--shadow-card-lifted)] sm:rounded-[var(--radius-shell)] sm:border"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-wood-700/80 px-4 py-3">
              <div>
                <h3 className="font-display text-base font-bold text-ivory-100">
                  Pasar seña al compañero
                </h3>
                <p className="text-xs text-ivory-300">
                  {allowedSignals !== null && cardsRevealed && allowedSignals.size === 0
                    ? "Tu mano actual no permite marcar ninguna seña verdadera."
                    : "Solo están activas las señas verdaderas que corresponden a tus cartas."}
                </p>
              </div>
              <TactileButton
                variant="ghost"
                size="icon"
                aria-label="Cerrar panel de señas"
                onClick={onClose}
              >
                <X className="h-4 w-4" />
              </TactileButton>
            </div>

            <div className="safe-bottom-sheet grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto p-4 sm:grid-cols-3">
              {SIGNAL_CATALOG.map((item) => {
                const isAllowed =
                  allowedSignals === null || allowedSignals.has(item.code);
                return (
                  <button
                    key={item.code}
                    type="button"
                    disabled={!isAllowed}
                    aria-disabled={!isAllowed}
                    data-testid={`emit-signal-${item.code}`}
                    onClick={() => {
                      if (!isAllowed) return;
                      onEmitSignal(item.code);
                      onClose();
                    }}
                    className={`flex min-h-[52px] flex-col items-start justify-center rounded-[var(--radius-inset)] border px-3 py-2 text-left transition-colors duration-150 ${
                      isAllowed
                        ? "border-brass-400/55 bg-wood-800 hover:border-brass-400 hover:bg-wood-700/80 cursor-pointer"
                        : "border-wood-700/45 bg-wood-950/55 opacity-45 cursor-not-allowed"
                    }`}
                  >
                    <span
                      className={`text-xs font-bold ${
                        isAllowed ? "text-brass-300" : "text-ivory-300/70"
                      }`}
                    >
                      {item.label}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] leading-snug ${
                        isAllowed ? "text-ivory-200" : "text-ivory-300/60"
                      }`}
                    >
                      {item.gestureHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
