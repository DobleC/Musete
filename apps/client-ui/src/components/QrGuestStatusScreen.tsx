import { useState } from "react";
import type React from "react";
import { HotspotWaveIcon } from "./icons/MusIcons.js";
import {
  StatusPlate,
  TactileButton,
  WoodShellCard,
} from "./ui/SurfacePrimitives.js";

export interface QrGuestStatusScreenProps {
  readonly pin: string | null;
  readonly roomName?: string | undefined;
  readonly isConnecting: boolean;
  readonly statusMessage: string | null;
  readonly onRetry: () => void;
  readonly onSubmitPin?: ((pin: string) => void) | undefined;
}

/**
 * Vista limpia de transición, entrada por código o cierre para invitados que
 * abren la URL del servidor LAN del anfitrión desde un navegador web.
 */
export function QrGuestStatusScreen({
  pin,
  roomName,
  isConnecting,
  statusMessage,
  onRetry,
  onSubmitPin,
}: QrGuestStatusScreenProps) {
  const [draftPin, setDraftPin] = useState(pin ?? "");
  const requiresPinInput = pin === null && !isConnecting;

  const handlePinSubmit = (ev: React.FormEvent): void => {
    ev.preventDefault();
    const cleaned = draftPin.trim();
    if (/^\d{4}$/.test(cleaned) && onSubmitPin) {
      onSubmitPin(cleaned);
    }
  };

  return (
    <main
      data-testid="qr-guest-status-screen"
      className="safe-menu-screen flex min-h-dvh items-center justify-center bg-wood-950"
    >
      <WoodShellCard
        as="section"
        className="w-full max-w-md space-y-4 p-6 text-ivory-100 tabular-nums"
      >
        <div className="flex items-center justify-between gap-3 border-b border-wood-700/75 pb-3">
          <div className="flex items-center gap-2.5">
            <HotspotWaveIcon
              size={20}
              className={
                isConnecting || requiresPinInput
                  ? "text-brass-400"
                  : "text-terracotta-400"
              }
            />
            <StatusPlate
              tone={
                isConnecting || requiresPinInput ? "brass" : "terracotta"
              }
            >
              {isConnecting
                ? "Conectando"
                : requiresPinInput
                  ? "Mesa local"
                  : "Sala cerrada"}
            </StatusPlate>
          </div>
          {pin && (
            <span className="font-mono text-xs font-semibold text-ivory-300">
              PIN: {pin}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold leading-tight text-ivory-100">
            {isConnecting
              ? "Entrando en la sala"
              : requiresPinInput
                ? roomName || "Unirse a la sala"
                : "Sala no disponible"}
          </h1>
          <p className="text-sm leading-relaxed text-ivory-200">
            {isConnecting
              ? "Ocupando asiento directamente en la mesa local..."
              : requiresPinInput
                ? statusMessage ??
                  "Introduce el código de 4 cifras que aparece en la pantalla del anfitrión."
                : statusMessage ??
                  "La sala ya no está activa o no se ha podido establecer conexión con el anfitrión."}
          </p>
        </div>

        {requiresPinInput && onSubmitPin ? (
          <form
            onSubmit={handlePinSubmit}
            className="space-y-3 border-t border-wood-700/70 pt-3.5"
          >
            <div>
              <label
                htmlFor="lan-browser-pin-input"
                className="block text-xs font-medium text-ivory-300"
              >
                Código de acceso de 4 cifras
              </label>
              <input
                id="lan-browser-pin-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={draftPin}
                onChange={(e) =>
                  setDraftPin(e.target.value.replace(/\D/g, ""))
                }
                placeholder="1234"
                className="mt-1.5 min-h-[44px] w-full rounded-[var(--radius-control)] border border-wood-700 bg-wood-800 px-3.5 py-2 font-mono text-base font-semibold tracking-[0.14em] text-brass-300 tabular-nums focus:border-brass-400"
              />
            </div>
            <TactileButton
              type="submit"
              variant="brass"
              size="lg"
              disabled={draftPin.trim().length !== 4}
              className="w-full"
            >
              Entrar en la sala
            </TactileButton>
          </form>
        ) : (
          !isConnecting && (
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
          )
        )}
      </WoodShellCard>
    </main>
  );
}
