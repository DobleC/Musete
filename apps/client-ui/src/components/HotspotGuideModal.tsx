import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HotspotWaveIcon, QrStampIcon } from "./icons/MusIcons.js";
import {
  TactileButton,
  WoodInsetWell,
  WoodShellCard,
} from "./ui/SurfacePrimitives.js";

export interface HotspotGuideModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const HOTSPOT_STEPS = [
  {
    step: "1",
    title: "El anfitrión enciende el Punto de Acceso Wi-Fi",
    body: "En los ajustes rápidos del móvil o portátil del Jugador 1, activa Compartir Internet / Punto de acceso personal. No hace falta cobertura móvil ni consume datos: el teléfono crea una red local directa entre vosotros.",
  },
  {
    step: "2",
    title: "Los otros 3 jugadores se conectan a esa red Wi-Fi",
    body: "Conectad los demás teléfonos, tabletas u ordenadores al Wi-Fi recién creado por el anfitrión. Funciona combinando Android, iPhone, iPad y PC sin instalar nada en los invitados.",
  },
  {
    step: "3",
    title: "Escanear el código QR o entrar con el código de 4 cifras",
    body: "El anfitrión pulsa Abrir mesa local y muestra en pantalla el sello QR. Los demás apuntan con su cámara (Safari o Chrome) o eligen la mesa detectada automáticamente.",
  },
] as const;

export function HotspotGuideModal({ isOpen, onClose }: HotspotGuideModalProps) {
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
          className="safe-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/80 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hotspot-guide-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <WoodShellCard
              as="div"
              className="flex max-h-[90dvh] flex-col overflow-hidden shadow-[var(--shadow-card-lifted)]"
            >
              <div className="flex shrink-0 items-start justify-between gap-3 border-b border-wood-700/80 bg-wood-900 px-5 py-4">
                <div className="flex items-start gap-2.5">
                  <HotspotWaveIcon
                    size={22}
                    className="mt-0.5 shrink-0 text-brass-400"
                  />
                  <div>
                    <h2
                      id="hotspot-guide-title"
                      className="font-display text-[clamp(1.15rem,2.8vw,1.4rem)] font-bold leading-snug text-ivory-100"
                    >
                      Cómo jugar sin router Wi-Fi (Punto de acceso local)
                    </h2>
                    <p className="mt-0.5 text-xs text-ivory-300">
                      Partida 100 % autónoma en terrazas, bares, trenes o casas rurales
                    </p>
                  </div>
                </div>

                <TactileButton
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  aria-label="Cerrar guía"
                  className="shrink-0"
                >
                  ✕
                </TactileButton>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                <ol className="divide-y divide-wood-700/70">
                  {HOTSPOT_STEPS.map((item) => (
                    <li
                      key={item.step}
                      className="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-tight)] border border-brass-400/50 bg-wood-800 font-mono text-xs font-semibold text-brass-300 tabular-nums">
                        {item.step}
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-ivory-100">
                          {item.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-ivory-200">
                          {item.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                <WoodInsetWell className="mt-4 flex items-start gap-2.5 border-brass-400/35 p-3.5 text-xs leading-relaxed text-ivory-200">
                  <QrStampIcon
                    size={18}
                    className="mt-0.5 shrink-0 text-brass-400"
                  />
                  <p>
                    <strong className="text-brass-300">
                      Recomendación práctica:
                    </strong>{" "}
                    Conviene que el mismo dispositivo que enciende el Punto de Acceso sea
                    quien pulse <em>Abrir mesa local</em>. Así evitas el bloqueo entre
                    invitados que aplican algunos teléfonos.
                  </p>
                </WoodInsetWell>
              </div>

              <div className="flex shrink-0 justify-end border-t border-wood-700/80 bg-wood-900 px-5 py-3.5">
                <TactileButton
                  variant="brass"
                  size="lg"
                  onClick={onClose}
                  className="w-full sm:w-auto"
                >
                  Entendido
                </TactileButton>
              </div>
            </WoodShellCard>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
