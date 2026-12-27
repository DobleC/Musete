import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { HostServerInfo } from "../../adapters/index.js";
import { QrInviteCard } from "../QrInviteCard.js";
import { QrStampIcon } from "../icons/MusIcons.js";
import { TactileButton, WoodShellCard } from "../ui/SurfacePrimitives.js";

export interface TableQrInviteModalProps {
  readonly isOpen: boolean;
  readonly pin: string;
  readonly serverInfo: HostServerInfo | null;
  readonly selectedUrl: string | null;
  readonly onSelectUrl: (url: string) => void;
  readonly onOpenHotspotGuide: () => void;
  readonly onClose: () => void;
}

/**
 * Modal de invitación y reconexión accesible desde el menú de 3 puntos durante la
 * partida cuando participan 2 o más humanos, permitiendo escanear de nuevo el QR
 * o copiar el enlace de la mesa sin abandonar la mano en curso.
 */
export function TableQrInviteModal({
  isOpen,
  pin,
  serverInfo,
  selectedUrl,
  onSelectUrl,
  onOpenHotspotGuide,
  onClose,
}: TableQrInviteModalProps) {
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          data-testid="table-qr-invite-modal"
          className="safe-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-wood-950/90 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="table-qr-invite-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <WoodShellCard
              as="div"
              className="flex max-h-[90dvh] flex-col overflow-hidden shadow-[var(--shadow-card-lifted)]"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-wood-700/80 bg-wood-900 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <QrStampIcon size={20} className="shrink-0 text-brass-400" />
                  <div>
                    <h2
                      id="table-qr-invite-modal-title"
                      className="font-display text-[clamp(1.1rem,2.6vw,1.35rem)] font-bold leading-snug text-ivory-100"
                    >
                      Código QR de reconexión a la mesa
                    </h2>
                    <p className="text-xs text-ivory-300">
                      Si un jugador ha perdido la conexión, puede escanear el QR o entrar con el código
                    </p>
                  </div>
                </div>

                <TactileButton
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  aria-label="Cerrar pase QR"
                  className="shrink-0"
                >
                  ✕
                </TactileButton>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 sm:p-4">
                <QrInviteCard
                  pin={pin}
                  serverInfo={serverInfo}
                  selectedUrl={selectedUrl}
                  onSelectUrl={onSelectUrl}
                  onOpenHotspotGuide={onOpenHotspotGuide}
                />
              </div>

              <div className="flex shrink-0 justify-end border-t border-wood-700/80 bg-wood-900 px-5 py-3">
                <TactileButton
                  variant="brass"
                  size="lg"
                  onClick={onClose}
                  className="w-full sm:w-auto"
                >
                  Volver a la partida
                </TactileButton>
              </div>
            </WoodShellCard>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
