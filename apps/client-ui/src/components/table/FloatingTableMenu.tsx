import { useEffect, useRef, useState } from "react";
import { SEATS, type SeatIndex, type TargetScore, type TeamId, type TeamMap } from "@musete/mus-engine";
import { LogOut, MoreVertical, Volume2, VolumeX } from "lucide-react";
import {
  formatAnimationSpeedLabel,
  getNextAnimationSpeed,
  useUiPreferencesStore,
} from "../../store/use-ui-preferences-store.js";
import { useSessionStore } from "../../store/use-session-store.js";
import { SpeedGaugeIcon } from "../icons/CoinIcons.js";
import { KickSeatIcon } from "../icons/LobbySeatIcons.js";
import {
  BarajaIcon,
  PiedraIcon,
  QrStampIcon,
  ReglamentoBookIcon,
  VacaMarkIcon,
} from "../icons/MusIcons.js";

export interface FloatingTableMenuProps {
  readonly gameNumber: number;
  readonly deckMode: "8_REYES" | "4_REYES";
  readonly targetScore: TargetScore;
  readonly scores?: TeamMap<number> | undefined;
  readonly gamesWon: TeamMap<number>;
  readonly vacasWon?: TeamMap<number> | undefined;
  readonly viewerTeam: TeamId;
  readonly canControlSpeed?: boolean | undefined;
  readonly muted: boolean;
  readonly onToggleMute: () => void;
  readonly onOpenRules: () => void;
  readonly onOpenQrInvite?: (() => void) | undefined;
  readonly onLeave?: (() => void) | undefined;
}

const MENU_ITEM_CLASS =
  "flex min-h-[44px] w-full items-center gap-2 rounded-[var(--radius-control)] px-2.5 py-2 text-left text-xs font-semibold text-ivory-100 transition-colors duration-150 hover:bg-wood-800 cursor-pointer";

/**
 * Botón táctil flotante de 3 puntos (44x44px) posado directamente sobre la esquina
 * superior derecha del tapete, sustituyendo la antigua barra superior redundante.
 */
export function FloatingTableMenu({
  gameNumber,
  deckMode,
  targetScore,
  scores,
  gamesWon,
  vacasWon,
  canControlSpeed = true,
  muted,
  onToggleMute,
  onOpenRules,
  onOpenQrInvite,
  onLeave,
}: FloatingTableMenuProps) {
  const animationSpeed = useUiPreferencesStore((s) => s.animationSpeed);
  const showHandPoints = useUiPreferencesStore((s) => s.showHandPoints);
  const toggleShowHandPoints = useUiPreferencesStore((s) => s.toggleShowHandPoints);
  const lobby = useSessionStore((s) => s.lobby);
  const assignedSeat = useSessionStore((s) => s.assignedSeat);
  const updateAnimationSpeed = useSessionStore((s) => s.updateAnimationSpeed);
  const kickPlayer = useSessionStore((s) => s.kickPlayer);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnOutside = (ev: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(ev.target as Node)) {
        setMenuOpen(false);
      }
    };
    const closeOnEsc = (ev: KeyboardEvent): void => {
      if (ev.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEsc);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEsc);
    };
  }, [menuOpen]);

  const kickableSeats: SeatIndex[] =
    lobby && assignedSeat !== null && assignedSeat === lobby.hostSeat
      ? SEATS.filter(
          (s) => s !== lobby.hostSeat && lobby.seats[s].kind === "HUMAN"
        )
      : [];

  const deckModeLabel = deckMode === "8_REYES" ? "8 Reyes" : "4 Reyes";
  const resolvedScores: TeamMap<number> = scores ?? { TEAM_A: 0, TEAM_B: 0 };
  const resolvedVacas: TeamMap<number> = vacasWon ?? { TEAM_A: 0, TEAM_B: 0 };
  const speedLabel = formatAnimationSpeedLabel(animationSpeed);
  const soundIcon = muted ? (
    <VolumeX className="h-4 w-4 text-terracotta-400" />
  ) : (
    <Volume2 className="h-4 w-4 text-brass-400" />
  );

  return (
    <div
      ref={menuRef}
      className="absolute top-2 right-2 z-30 lg:top-3 lg:right-3"
    >
      <button
        type="button"
        data-testid="table-options-menu-button"
        aria-label="Opciones de mesa"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((prev) => !prev)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-wood-700/90 bg-wood-900/92 text-ivory-200 shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-brass-400/55 hover:bg-wood-800 hover:text-ivory-100 cursor-pointer"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute top-12 right-0 z-40 w-56 rounded-[var(--radius-surface)] border border-wood-700 bg-wood-900 p-1.5 shadow-[var(--shadow-card-lifted)] tabular-nums [@media(max-height:500px)]:top-0 [@media(max-height:500px)]:right-12"
        >
          <div className="space-y-1.5 border-b border-wood-700/70 px-2 py-1.5 text-[11px] font-semibold text-ivory-300">
            <div className="px-0.5">
              Juego {gameNumber} · {deckModeLabel} · a {targetScore}
            </div>
            <div
              data-testid="table-menu-scoreboard"
              className="grid grid-cols-2 gap-2 rounded-[var(--radius-inset)] border border-wood-700/75 bg-wood-800 px-2.5 py-1.5 text-[11px]"
            >
              <div>
                <div className="font-bold leading-tight text-brass-300">Pareja A</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-semibold text-ivory-100">
                  <span className="inline-flex items-center gap-0.5" title="Piedras en el juego">
                    <span>{resolvedScores.TEAM_A}</span>
                    <PiedraIcon size={11} className="text-brass-300" />
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-brass-300" title="Juegos ganados">
                    <span>{gamesWon.TEAM_A}</span>
                    <BarajaIcon size={11} />
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-brass-300" title="Vacas ganadas">
                    <span>{resolvedVacas.TEAM_A}</span>
                    <VacaMarkIcon size={11} />
                  </span>
                </div>
              </div>
              <div className="border-l border-wood-700/70 pl-2">
                <div className="font-bold leading-tight text-silver-300">Pareja B</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-semibold text-ivory-100">
                  <span className="inline-flex items-center gap-0.5" title="Piedras en el juego">
                    <span>{resolvedScores.TEAM_B}</span>
                    <PiedraIcon size={11} className="text-silver-300" />
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-silver-300" title="Juegos ganados">
                    <span>{gamesWon.TEAM_B}</span>
                    <BarajaIcon size={11} />
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-silver-300" title="Vacas ganadas">
                    <span>{resolvedVacas.TEAM_B}</span>
                    <VacaMarkIcon size={11} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onOpenRules();
            }}
            className={`mt-1 ${MENU_ITEM_CLASS}`}
          >
            <ReglamentoBookIcon size={16} className="text-brass-400" />
            <span>Reglamento del Mus</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleMute();
              setMenuOpen(false);
            }}
            className={MENU_ITEM_CLASS}
          >
            {soundIcon}
            <span>{muted ? "Activar sonido" : "Silenciar sonido"}</span>
          </button>

          {canControlSpeed && (
            <button
              type="button"
              role="menuitem"
              data-testid="animation-speed-toggle"
              onClick={() => {
                const nextSpeed = getNextAnimationSpeed(animationSpeed);
                void updateAnimationSpeed(nextSpeed);
              }}
              aria-label={`Velocidad de animaciones: ${speedLabel}`}
              className={MENU_ITEM_CLASS}
            >
              <SpeedGaugeIcon size={16} className="text-brass-400" />
              <span>Velocidad: {speedLabel}</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            data-testid="hand-points-toggle"
            onClick={() => toggleShowHandPoints()}
            aria-label={`Puntuaciones de jugadas: ${showHandPoints ? "Activadas" : "Desactivadas"}`}
            className={MENU_ITEM_CLASS}
          >
            <PiedraIcon
              size={16}
              className={showHandPoints ? "text-brass-400" : "text-ivory-300"}
            />
            <span>
              Puntuaciones: {showHandPoints ? "Activadas" : "Desactivadas"}
            </span>
          </button>

          {onOpenQrInvite && (
            <button
              type="button"
              role="menuitem"
              data-testid="open-table-qr-invite-button"
              onClick={() => {
                setMenuOpen(false);
                onOpenQrInvite();
              }}
              className={MENU_ITEM_CLASS}
            >
              <QrStampIcon size={16} className="text-brass-400" />
              <span>Código QR de la sala</span>
            </button>
          )}

          {lobby &&
            kickableSeats.map((seat) => {
              const occ = lobby.seats[seat];
              if (occ.kind !== "HUMAN") return null;
              return (
                <button
                  key={seat}
                  type="button"
                  role="menuitem"
                  data-testid={`table-kick-seat-${seat}`}
                  onClick={() => {
                    setMenuOpen(false);
                    void kickPlayer(seat);
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2 rounded-[var(--radius-control)] px-2.5 py-2 text-left text-xs font-semibold text-terracotta-400 transition-colors duration-150 hover:bg-wood-800 cursor-pointer"
                >
                  <KickSeatIcon size={16} className="shrink-0" />
                  <span className="truncate">Echar a {occ.displayName}</span>
                </button>
              );
            })}

          {onLeave && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onLeave();
              }}
              className="flex min-h-[44px] w-full items-center gap-2 rounded-[var(--radius-control)] px-2.5 py-2 text-left text-xs font-semibold text-terracotta-400 transition-colors duration-150 hover:bg-wood-800 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Salir de la mesa</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
