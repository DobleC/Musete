import { HotspotWaveIcon } from "./icons/MusIcons.js";
import {
  StatusPlate,
  TactileButton,
  WoodShellCard,
} from "./ui/SurfacePrimitives.js";

export interface QrGuestStatusScreenProps {
  readonly pin: string;
  readonly isConnecting: boolean;
  readonly statusMessage: string | null;
  readonly onRetry: () => void;
}

/**
 * Vista limpia de transición o cierre para invitados que entran desde un código QR
 * en navegador web, evitando pasar por la pantalla inicial de Musete.
 */
export function QrGuestStatusScreen({
  pin,
  isConnecting,
  statusMessage,
  onRetry,
}: QrGuestStatusScreenProps) {
  return (
    <main
      data-testid="qr-guest-status-screen"
      className="flex min-h-dvh items-center justify-center bg-wood-950 px-4 py-8"
    >
      <WoodShellCard
        as="section"
        className="w-full max-w-md space-y-4 p-6 text-ivory-100 tabular-nums"
      >
        <div className="flex items-center justify-between gap-3 border-b border-wood-700/75 pb-3">
          <div className="flex items-center gap-2.5">
            <HotspotWaveIcon
              size={20}
              className={isConnecting ? "text-brass-400" : "text-terracotta-400"}
            />
            <StatusPlate tone={isConnecting ? "brass" : "terracotta"}>
              {isConnecting ? "Conectando" : "Sala cerrada"}
            </StatusPlate>
          </div>
          <span className="font-[var(--font-mono)] text-xs font-semibold text-ivory-300">
            PIN: {pin}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="font-[var(--font-display)] text-2xl font-bold leading-tight text-ivory-100">
            {isConnecting ? "Entrando en la sala" : "Sala no disponible"}
          </h1>
          <p className="text-sm leading-relaxed text-ivory-200">
            {isConnecting
              ? "Ocupando asiento directamente en la mesa local..."
              : statusMessage ??
                "La sala ya no está activa o no se ha podido establecer conexión con el anfitrión."}
          </p>
        </div>

        {!isConnecting && (
          <div className="space-y-3 border-t border-wood-700/70 pt-3.5">
            <p className="text-xs leading-relaxed text-ivory-300">
              Puedes cerrar esta pestaña del navegador o reintentar si el anfitrión sigue en la sala.
            </p>
            <TactileButton
              variant="brass"
              size="lg"
              onClick={onRetry}
              className="w-full"
            >
              Reintentar conexión
            </TactileButton>
          </div>
        )}
      </WoodShellCard>
    </main>
  );
}
