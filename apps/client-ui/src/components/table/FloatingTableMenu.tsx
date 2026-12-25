import { useEffect, useRef, useState } from "react";
import type { TargetScore, TeamId, TeamMap } from "@musete/mus-engine";
import { LogOut, MoreVertical, Volume2, VolumeX } from "lucide-react";
import {
  formatAnimationSpeedLabel,
  getNextAnimationSpeed,
  useUiPreferencesStore,
} from "../../store/use-ui-preferences-store.js";
import { useSessionStore } from "../../store/use-session-store.js";
import { SpeedGaugeIcon } from "../icons/CoinIcons.js";
import {
  BarajaIcon,
  PiedraIcon,
  QrStampIcon,
  ReglamentoBookIcon,
} from "../icons/MusIcons.js";

export interface FloatingTableMenuProps {
  readonly gameNumber: number;
  readonly deckMode: "8_REYES" | "4_REYES";
  readonly targetScore: TargetScore;
  readonly gamesWon: TeamMap<number>;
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
  gamesWon,
  viewerTeam,
  canControlSpeed = true,
  muted,
  onToggleMute,
  onOpenRules,
  onOpenQrInvite,
  onLeave,
}: FloatingTableMenuProps) {
  const {
    animationSpeed,
    showHandPoints,
    toggleShowHandPoints,
  } = useUiPreferencesStore();
  const updateAnimationSpeed = useSessionStore((s) => s.updateAnimationSpeed);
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

  const deckModeLabel = deckMode === "8_REYES" ? "8 Reyes" : "4 Reyes";
  const rivalTeam: TeamId = viewerTeam === "TEAM_A" ? "TEAM_B" : "TEAM_A";
  const ourGames = gamesWon[viewerTeam];
  const rivalGames = gamesWon[rivalTeam];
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
          className="absolute top-12 right-0 z-40 w-56 rounded-[var(--radius-surface)] border border-wood-700 bg-wood-900 p-1.5 shadow-[var(--shadow-card-lifted)] tabular-nums"
        >
          <div className="space-y-1 border-b border-wood-700/70 px-2.5 py-1.5 text-[11px] font-semibold text-ivory-300">
            <div>
              Juego {gameNumber} · {deckModeLabel} · a {targetScore}
            </div>
            <div className="flex items-center gap-1.5 text-ivory-200">
              <BarajaIcon size={12} className="text-brass-400" />
              <span>
                Juegos: Nosotros{" "}
                <strong className={viewerTeam === "TEAM_A" ? "text-brass-300" : "text-silver-300"}>
                  {ourGames}
                </strong>{" "}
                –{" "}
                <strong className={rivalTeam === "TEAM_A" ? "text-brass-300" : "text-silver-300"}>
                  {rivalGames}
                </strong>{" "}
                Ellos
              </span>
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
